import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  refreshChecklistStatuses,
  getHealthScore,
  getFineRisk,
  sortByUrgency,
} from "@/lib/compliance";
import { ChecklistStatus } from "@prisma/client";
import { z } from "zod";

// GET /api/business-profiles/[id]/checklist
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Ownership check — profile must belong to the authenticated user
  const profile = await prisma.businessProfile.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await refreshChecklistStatuses(id);

  const rawItems = await prisma.checklistItem.findMany({
    where: { businessProfileId: id },
    include: {
      rule: true,
      documents: {
        orderBy: { expiryDate: "desc" },
        take: 1,
      },
    },
  });

  // Sort by urgency in application code (EXPIRED → MISSING → EXPIRING_SOON → ...)
  const items = sortByUrgency(rawItems);

  const healthScore = await getHealthScore(id);
  const { total: fineRisk, items: riskItems } = await getFineRisk(id);

  return NextResponse.json({ items, healthScore, fineRisk, riskItems });
}

// PATCH /api/business-profiles/[id]/checklist  — update a single item's status
const patchSchema = z.object({
  itemId: z.string().min(1),
  status: z.nativeEnum(ChecklistStatus),
  notes: z.string().max(1000).optional(),
});

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  // Ownership check — verify the business profile belongs to this user
  const profile = await prisma.businessProfile.findFirst({
    where: { id, userId: session.user.id },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error" },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Verify the checklist item belongs to this profile (prevents cross-profile writes)
  const item = await prisma.checklistItem.findFirst({
    where: { id: body.itemId, businessProfileId: id },
    select: { id: true },
  });
  if (!item) {
    return NextResponse.json({ error: "Item not found" }, { status: 404 });
  }

  const updated = await prisma.checklistItem.update({
    where: { id: body.itemId },
    data: { status: body.status, notes: body.notes ?? null },
  });

  // Audit log
  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "STATUS_CHANGE",
      entity: "ChecklistItem",
      entityId: body.itemId,
      meta: { from: item, to: body.status },
    },
  });

  return NextResponse.json({ item: updated });
}
