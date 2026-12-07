import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/**
 * GET /api/alerts
 * Returns all unread (and recent read) RuleChangeAlerts across the
 * authenticated user's business profiles.
 */
export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Fetch all active profiles for this user
  const profileIds = await prisma.businessProfile
    .findMany({
      where: { userId: session.user.id, isActive: true },
      select: { id: true },
    })
    .then((ps) => ps.map((p) => p.id));

  if (profileIds.length === 0)
    return NextResponse.json({ alerts: [], unreadCount: 0 });

  const alerts = await prisma.ruleChangeAlert.findMany({
    where: { businessProfileId: { in: profileIds } },
    orderBy: { publishedAt: "desc" },
    take: 50,
    include: {
      businessProfile: { select: { name: true } },
    },
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  return NextResponse.json({ alerts, unreadCount });
}

/**
 * PATCH /api/alerts
 * Mark one or all alerts as read.
 * Body: { alertId: string } | { markAllRead: true }
 */
const patchSchema = z.union([
  z.object({ alertId: z.string().min(1) }),
  z.object({ markAllRead: z.literal(true) }),
]);

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Collect this user's profile IDs for ownership verification
  const profileIds = await prisma.businessProfile
    .findMany({
      where: { userId: session.user.id, isActive: true },
      select: { id: true },
    })
    .then((ps) => ps.map((p) => p.id));

  if ("markAllRead" in body) {
    await prisma.ruleChangeAlert.updateMany({
      where: { businessProfileId: { in: profileIds }, isRead: false },
      data: { isRead: true },
    });
    return NextResponse.json({ success: true });
  }

  // Single alert — verify ownership before marking read
  const alert = await prisma.ruleChangeAlert.findFirst({
    where: { id: body.alertId, businessProfileId: { in: profileIds } },
    select: { id: true },
  });
  if (!alert)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.ruleChangeAlert.update({
    where: { id: body.alertId },
    data: { isRead: true },
  });

  return NextResponse.json({ success: true });
}
