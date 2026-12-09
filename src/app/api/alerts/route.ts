import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getUserId, jsonError, readJson } from "@/lib/api";
import type { AlertDTO } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

async function profileIdsFor(userId: string): Promise<string[]> {
  const rows = await prisma.businessProfile.findMany({ where: { userId, isActive: true }, select: { id: true } });
  return rows.map((p: any) => p.id as string);
}

/** GET /api/alerts[?profileId=…] — regulation alerts across the user's businesses. */
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  let profileIds = await profileIdsFor(userId);
  const only = req.nextUrl.searchParams.get("profileId");
  if (only) profileIds = profileIds.filter((id) => id === only);
  if (profileIds.length === 0) return NextResponse.json({ alerts: [], unreadCount: 0 });

  const rows = await prisma.ruleChangeAlert.findMany({
    where: { businessProfileId: { in: profileIds } },
    orderBy: { publishedAt: "desc" },
    take: 50,
    include: { businessProfile: { select: { name: true } } },
  });

  const alerts: AlertDTO[] = (rows as any[]).map((a) => ({
    id: a.id,
    businessProfileId: a.businessProfileId,
    title: a.title,
    description: a.description,
    affectedRules: a.affectedRules ?? [],
    actionRequired: a.actionRequired,
    isRead: !!a.isRead,
    publishedAt: new Date(a.publishedAt).toISOString(),
    businessProfile: a.businessProfile ?? null,
  }));

  return NextResponse.json({ alerts, unreadCount: alerts.filter((a) => !a.isRead).length });
}

const patchSchema = z.union([
  z.object({ alertId: z.string().min(1) }),
  z.object({ markAllRead: z.literal(true) }),
]);

/** PATCH /api/alerts — body { alertId } or { markAllRead: true } */
export async function PATCH(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError("Invalid request", 400);
  const body = parsed.data;
  const profileIds = await profileIdsFor(userId);

  if ("markAllRead" in body) {
    const { count } = await prisma.ruleChangeAlert.updateMany({
      where: { businessProfileId: { in: profileIds }, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ success: true, count });
  }

  const alert = await prisma.ruleChangeAlert.findFirst({
    where: { id: body.alertId, businessProfileId: { in: profileIds } },
    select: { id: true },
  });
  if (!alert) return jsonError("Not found", 404);

  await prisma.ruleChangeAlert.update({ where: { id: body.alertId }, data: { isRead: true } });
  return NextResponse.json({ success: true });
}
