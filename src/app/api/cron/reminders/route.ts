import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendReminderEmail } from "@/lib/email";
import { daysUntil } from "@/lib/dates";
import { jsonError } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * GET /api/cron/reminders — sends due reminder e-mails (Vercel Cron, see vercel.json).
 * Protected by CRON_SECRET (Authorization: Bearer <secret>) when it is set.
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const provided = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? req.nextUrl.searchParams.get("secret");
    if (provided !== secret) return jsonError("Unauthorized", 401);
  }

  const now = new Date();
  const due = await prisma.reminder.findMany({
    where: { status: "PENDING", scheduledAt: { lte: now } },
    include: {
      checklistItem: {
        include: {
          businessProfile: { include: { user: { select: { email: true, name: true } } } },
          rule: { select: { name: true, issuingAuthority: true, officialPortal: true } },
          documents: { orderBy: { uploadedAt: "desc" }, take: 1, select: { expiryDate: true } },
        },
      },
    },
  });

  if (due.length === 0) return NextResponse.json({ sent: 0, failed: 0, skipped: 0, message: "No reminders due." });

  let sent = 0;
  let failed = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const reminder of due as any[]) {
    const item = reminder.checklistItem;
    const email: string | undefined = item?.businessProfile?.user?.email;
    const expiry = item?.documents?.[0]?.expiryDate;

    if (!item || !email || !expiry || !item.rule) {
      await prisma.reminder.update({ where: { id: reminder.id }, data: { status: "SKIPPED" } });
      skipped++;
      continue;
    }

    try {
      await sendReminderEmail({
        to: email,
        businessName: item.businessProfile.name,
        licenseName: item.rule.name,
        daysUntilExpiry: daysUntil(expiry, now),
        expiryDate: new Date(expiry),
        officialPortal: item.rule.officialPortal ?? null,
        issuingAuthority: item.rule.issuingAuthority ?? null,
      });
      await prisma.reminder.update({ where: { id: reminder.id }, data: { status: "SENT", sentAt: new Date() } });
      sent++;
    } catch (err) {
      errors.push(`Reminder ${reminder.id}: ${err instanceof Error ? err.message : "Unknown error"}`);
      await prisma.reminder.update({ where: { id: reminder.id }, data: { status: "FAILED" } });
      failed++;
    }
  }

  return NextResponse.json({ sent, failed, skipped, errors });
}
