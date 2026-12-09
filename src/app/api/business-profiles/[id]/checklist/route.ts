import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getFineRisk, getHealthScore, refreshChecklistStatuses, sortByUrgency } from "@/lib/compliance";
import { CHECKLIST_STATUSES } from "@/lib/constants";
import { findOwnedProfile, getUserId, jsonError, readJson, toDocumentDTO, toProfileDTO } from "@/lib/api";
import type { ChecklistItemDTO, ChecklistResponse } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Ctx = { params: Promise<{ id: string }> };

function toItemDTO(item: any): ChecklistItemDTO {
  const r = item.rule;
  return {
    id: item.id,
    status: item.status,
    notes: item.notes ?? null,
    updatedAt: new Date(item.updatedAt ?? Date.now()).toISOString(),
    rule: {
      id: r.id,
      name: r.name,
      shortName: r.shortName,
      description: r.description,
      whyNeeded: r.whyNeeded,
      penalty: r.penalty,
      penaltyAmount: r.penaltyAmount ?? null,
      estimatedCost: r.estimatedCost ?? null,
      officialPortal: r.officialPortal ?? null,
      issuingAuthority: r.issuingAuthority ?? null,
      jurisdictionLevel: r.jurisdictionLevel,
      renewalPeriodDays: r.renewalPeriodDays ?? null,
      lastVerified: new Date(r.lastVerified ?? Date.now()).toISOString(),
    },
    documents: (item.documents ?? []).map(toDocumentDTO),
  };
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);

  await refreshChecklistStatuses(id);

  const rows = await prisma.checklistItem.findMany({
    where: { businessProfileId: id },
    include: { rule: true, documents: { orderBy: { uploadedAt: "desc" } } },
  });

  const items = sortByUrgency((rows as any[]).filter((r) => r.rule).map(toItemDTO));
  const healthScore = await getHealthScore(id);
  const { total: fineRisk } = await getFineRisk(id);

  const body: ChecklistResponse = { profile: toProfileDTO(profile), items, healthScore, fineRisk };
  return NextResponse.json(body);
}

const patchSchema = z.object({
  itemId: z.string().min(1),
  status: z.enum(CHECKLIST_STATUSES),
  notes: z.string().max(1000).nullable().optional(),
});

/** Update a single checklist item's status (and optionally its notes). */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);

  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const body = parsed.data;

  const item = await prisma.checklistItem.findFirst({
    where: { id: body.itemId, businessProfileId: id },
    select: { id: true, status: true },
  });
  if (!item) return jsonError("Checklist item not found", 404);

  const data: Record<string, unknown> = { status: body.status };
  if (body.notes !== undefined) data.notes = body.notes;
  const updated = await prisma.checklistItem.update({ where: { id: body.itemId }, data });

  await prisma.auditLog.create({
    data: {
      userId,
      action: "STATUS_CHANGE",
      entity: "ChecklistItem",
      entityId: body.itemId,
      meta: { from: item.status, to: body.status },
    },
  });

  return NextResponse.json({ item: { id: updated.id, status: updated.status, notes: updated.notes ?? null } });
}
