import { prisma } from "@/lib/prisma";
import { EXPIRING_SOON_DAYS, type ChecklistStatus } from "@/lib/constants";
import { daysUntil } from "@/lib/dates";
import type { ProfileStatsDTO } from "@/lib/types";
import { scoreFor } from "@/lib/score";

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Urgency order used for checklist sorting (lower = shown first). */
const STATUS_ORDER: Record<ChecklistStatus, number> = {
  EXPIRED: 0,
  MISSING: 1,
  EXPIRING_SOON: 2,
  PENDING: 3,
  COMPLIANT: 4,
  NOT_REQUIRED: 5,
};

const normalize = (s: string) => s.trim().toLowerCase();

/**
 * Generates (or tops up) the compliance checklist for a business profile.
 *
 * A rule applies when every non-empty filter matches:
 *  - applicableTo           includes the business type
 *  - applicableStates       includes the state
 *  - applicableCities       includes the city (demo-only refinement)
 *  - requiredForActivities  overlaps the profile's activities
 *  - requiredForStructures  includes the legal structure
 *
 * Existing items are never overwritten, so user-set statuses survive.
 */
export async function generateChecklist(businessProfileId: string): Promise<number> {
  const profile = await prisma.businessProfile.findUniqueOrThrow({ where: { id: businessProfileId } });
  const rules = await prisma.complianceRule.findMany({ where: { isActive: true } });

  const applicable = rules.filter((rule: any) => {
    const typeOk = rule.applicableTo.length === 0 || rule.applicableTo.includes(profile.businessType);
    const stateOk =
      rule.applicableStates.length === 0 ||
      rule.applicableStates.map((s: string) => s.toUpperCase()).includes(String(profile.state).toUpperCase());
    const cities: string[] = rule.applicableCities ?? [];
    const cityOk = cities.length === 0 || cities.map(normalize).includes(normalize(String(profile.city)));
    const activityOk =
      rule.requiredForActivities.length === 0 ||
      rule.requiredForActivities.some((a: string) => (profile.activities as string[]).includes(a));
    const structureOk =
      rule.requiredForStructures.length === 0 || rule.requiredForStructures.includes(profile.legalStructure);
    return typeOk && stateOk && cityOk && activityOk && structureOk;
  });

  for (const rule of applicable) {
    const existing = await prisma.checklistItem.findFirst({
      where: { businessProfileId, ruleId: rule.id },
      select: { id: true },
    });
    if (!existing) {
      await prisma.checklistItem.create({
        data: { businessProfileId, ruleId: rule.id, status: "MISSING" },
      });
    }
  }

  return applicable.length;
}

/** Status implied by a license document's expiry date. */
export function statusFromExpiry(expiryDate: Date | string | null | undefined, now = new Date()): ChecklistStatus {
  if (!expiryDate) return "COMPLIANT"; // one-time registration with no expiry
  const days = daysUntil(expiryDate, now);
  if (days < 0) return "EXPIRED";
  if (days <= EXPIRING_SOON_DAYS) return "EXPIRING_SOON";
  return "COMPLIANT";
}

/**
 * Recomputes statuses from the most recently uploaded document of each item.
 *
 * - NOT_REQUIRED items are left alone.
 * - Items with a document follow that document's expiry date.
 * - Items without a document keep a user-chosen status (MISSING, PENDING or a
 *   manual COMPLIANT); a stale date-derived status (EXPIRED / EXPIRING_SOON
 *   whose document was deleted) falls back to MISSING.
 */
export async function refreshChecklistStatuses(businessProfileId: string): Promise<void> {
  const items = await prisma.checklistItem.findMany({
    where: { businessProfileId },
    include: { documents: { orderBy: { uploadedAt: "desc" }, take: 1 } },
  });

  const now = new Date();
  for (const item of items) {
    if (item.status === "NOT_REQUIRED") continue;
    const latest = item.documents[0];
    let next: ChecklistStatus = item.status;

    if (latest) {
      const fromDoc = statusFromExpiry(latest.expiryDate, now);
      // A renewal the user marked "applied" stays in progress until a valid document arrives.
      next = item.status === "PENDING" && fromDoc !== "COMPLIANT" ? "PENDING" : fromDoc;
    } else if (item.status === "EXPIRED" || item.status === "EXPIRING_SOON") next = "MISSING";

    if (next !== item.status) {
      await prisma.checklistItem.update({ where: { id: item.id }, data: { status: next } });
    }
  }
}

/**
 * Compliance health score (0–100). NOT_REQUIRED items are excluded.
 * COMPLIANT = 2 pts, EXPIRING_SOON or PENDING = 1 pt, otherwise 0.
 */
export const scoreFromStatuses = scoreFor;

export async function getHealthScore(businessProfileId: string): Promise<number> {
  const items = await prisma.checklistItem.findMany({
    where: { businessProfileId },
    select: { status: true },
  });
  return scoreFromStatuses(items.map((i: any) => i.status));
}

/** Total fine exposure (USD) of MISSING and EXPIRED items, highest penalty first. */
export async function getFineRisk(businessProfileId: string) {
  const items = await prisma.checklistItem.findMany({
    where: { businessProfileId, status: { in: ["MISSING", "EXPIRED"] } },
    include: { rule: true },
    orderBy: { rule: { penaltyAmount: "desc" } },
  });
  const total = items.reduce((sum: number, item: any) => sum + (item.rule?.penaltyAmount ?? 0), 0);
  return { total, items };
}

export function sortByUrgency<T extends { status: ChecklistStatus }>(items: T[]): T[] {
  return [...items].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

/** Summary numbers for a profile card on the dashboard. */
export async function getProfileStats(businessProfileId: string): Promise<ProfileStatsDTO> {
  const items = await prisma.checklistItem.findMany({
    where: { businessProfileId },
    include: {
      rule: { select: { name: true, penaltyAmount: true } },
      documents: { orderBy: { uploadedAt: "desc" }, take: 1, select: { expiryDate: true } },
    },
  });
  const documents = await prisma.document.count({ where: { businessProfileId } });

  const statuses: ChecklistStatus[] = items.map((i: any) => i.status);
  let fineRisk = 0;
  let nextExpiry: ProfileStatsDTO["nextExpiry"] = null;
  const now = new Date();

  for (const item of items) {
    if (item.status === "MISSING" || item.status === "EXPIRED") fineRisk += item.rule?.penaltyAmount ?? 0;
    const exp = item.documents[0]?.expiryDate;
    if (exp && item.status !== "NOT_REQUIRED" && daysUntil(exp, now) >= 0) {
      if (!nextExpiry || new Date(exp).getTime() < new Date(nextExpiry.date).getTime()) {
        nextExpiry = { name: item.rule?.name ?? "License", date: new Date(exp).toISOString() };
      }
    }
  }

  return {
    total: statuses.filter((s) => s !== "NOT_REQUIRED").length,
    compliant: statuses.filter((s) => s === "COMPLIANT").length,
    expiring: statuses.filter((s) => s === "EXPIRING_SOON").length,
    attention: statuses.filter((s) => s === "MISSING" || s === "EXPIRED").length,
    healthScore: scoreFromStatuses(statuses),
    fineRisk,
    nextExpiry,
    documents,
  };
}
