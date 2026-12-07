import { prisma } from "@/lib/prisma";
import { ChecklistStatus } from "@prisma/client";
import { differenceInDays } from "date-fns";

// Urgency order used for checklist sorting (lower index = shown first)
const STATUS_ORDER: Record<ChecklistStatus, number> = {
  EXPIRED:       0,
  MISSING:       1,
  EXPIRING_SOON: 2,
  PENDING:       3,
  COMPLIANT:     4,
  NOT_REQUIRED:  5,
};

/**
 * Generates (or refreshes) a compliance checklist for a US business profile.
 *
 * Matching logic:
 *  1. Rule applicableTo must include the profile's businessType (or be empty = universal)
 *  2. Rule applicableStates must include the profile's state (or be empty = federal / all states)
 *  3. Rule requiredForActivities must overlap with profile activities (or be empty = always required)
 *  4. Rule requiredForStructures must include the profile's legalStructure (or be empty = all structures)
 */
export async function generateChecklist(businessProfileId: string) {
  const profile = await prisma.businessProfile.findUniqueOrThrow({
    where: { id: businessProfileId },
  });

  const rules = await prisma.complianceRule.findMany({
    where: {
      isActive: true,
      OR: [
        { applicableTo: { has: profile.businessType } },
        { applicableTo: { isEmpty: true } },
      ],
    },
  });

  const applicable = rules.filter((rule) => {
    // State filter: empty array = federal / applies to all states
    const stateOk =
      rule.applicableStates.length === 0 ||
      rule.applicableStates
        .map((s) => s.toUpperCase())
        .includes(profile.state.toUpperCase());

    // Activity filter: empty array = always required regardless of activities
    const activityOk =
      rule.requiredForActivities.length === 0 ||
      rule.requiredForActivities.some((a) => profile.activities.includes(a));

    // Legal structure filter: empty array = applies to all structures
    const structureOk =
      rule.requiredForStructures.length === 0 ||
      rule.requiredForStructures.includes(profile.legalStructure);

    return stateOk && activityOk && structureOk;
  });

  for (const rule of applicable) {
    // Check whether this item already exists — never overwrite a user-set status
    const existing = await prisma.checklistItem.findFirst({
      where: { businessProfileId, ruleId: rule.id },
      select: { id: true },
    });

    if (!existing) {
      await prisma.checklistItem.create({
        data: {
          businessProfileId,
          ruleId: rule.id,
          status: ChecklistStatus.MISSING,
        },
      });
    }
    // If it already exists, leave it alone — user may have set COMPLIANT / PENDING / NOT_REQUIRED
  }

  return applicable.length;
}

/**
 * Recomputes status for every checklist item based on attached document expiry dates.
 * NOT_REQUIRED items are skipped.
 * Items that were manually set to PENDING are only upgraded to COMPLIANT when a valid
 * non-expired document is attached.
 */
export async function refreshChecklistStatuses(businessProfileId: string) {
  const items = await prisma.checklistItem.findMany({
    where: { businessProfileId },
    include: { documents: { orderBy: { expiryDate: "desc" } } },
  });

  const updates: Array<{ id: string; status: ChecklistStatus }> = [];

  for (const item of items) {
    if (item.status === ChecklistStatus.NOT_REQUIRED) continue;

    const latestDoc = item.documents[0];
    let status: ChecklistStatus;

    if (!latestDoc) {
      // No document at all — keep PENDING if manually set, otherwise MISSING
      status =
        item.status === ChecklistStatus.PENDING
          ? ChecklistStatus.PENDING
          : ChecklistStatus.MISSING;
    } else if (!latestDoc.expiryDate) {
      // Document uploaded with no expiry = one-time license → compliant
      status = ChecklistStatus.COMPLIANT;
    } else {
      const days = differenceInDays(latestDoc.expiryDate, new Date());
      if (days < 0)        status = ChecklistStatus.EXPIRED;
      else if (days <= 30) status = ChecklistStatus.EXPIRING_SOON;
      else                 status = ChecklistStatus.COMPLIANT;
    }

    if (status !== item.status) {
      updates.push({ id: item.id, status });
    }
  }

  // Batch the writes
  await Promise.all(
    updates.map((u) =>
      prisma.checklistItem.update({ where: { id: u.id }, data: { status: u.status } })
    )
  );
}

/**
 * Compliance health score (0–100).
 * NOT_REQUIRED items are excluded from the denominator.
 * COMPLIANT = 2 pts, EXPIRING_SOON = 1 pt, all others = 0 pts.
 */
export async function getHealthScore(businessProfileId: string): Promise<number> {
  const items = await prisma.checklistItem.findMany({
    where: {
      businessProfileId,
      status: { not: ChecklistStatus.NOT_REQUIRED },
    },
    select: { status: true },
  });

  if (items.length === 0) return 100;

  let score = 0;
  for (const item of items) {
    if (item.status === ChecklistStatus.COMPLIANT)      score += 2;
    else if (item.status === ChecklistStatus.EXPIRING_SOON) score += 1;
  }

  return Math.round((score / (items.length * 2)) * 100);
}

/**
 * Returns total fine exposure (USD) for all MISSING or EXPIRED items,
 * plus the full item list sorted by penalty descending.
 */
export async function getFineRisk(businessProfileId: string) {
  const items = await prisma.checklistItem.findMany({
    where: {
      businessProfileId,
      status: { in: [ChecklistStatus.MISSING, ChecklistStatus.EXPIRED] },
    },
    include: { rule: true },
    orderBy: { rule: { penaltyAmount: "desc" } },
  });

  const total = items.reduce(
    (sum, item) => sum + (item.rule.penaltyAmount ?? 0),
    0
  );

  return { total, items };
}

/**
 * Returns checklist items sorted by urgency:
 * EXPIRED → MISSING → EXPIRING_SOON → PENDING → COMPLIANT → NOT_REQUIRED
 */
export function sortByUrgency<T extends { status: ChecklistStatus }>(items: T[]): T[] {
  return [...items].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]
  );
}
