import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendReminderEmail } from "@/lib/email";
import { differenceInDays } from "date-fns";

/**
 * GET /api/cron/reminders
 *
 * Finds all PENDING reminders whose scheduledAt is now or in the past,
 * sends the email, and marks them SENT (or FAILED).
 *
 * Triggered by Vercel Cron (see vercel.json) or any external scheduler.
 * Protected by CRON_SECRET so only your scheduler can call it.
 */
export async function GET(req: NextRequest) {
  // Guard — only allow calls with the correct secret header or query param
  const secret = process.env.CRON_SECRET;
  const authHeader = req.headers.get("authorization");
  const querySecret = req.nextUrl.searchParams.get("secret");

  if (secret) {
    const provided = authHeader?.replace("Bearer ", "") ?? querySecret;
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const now = new Date();

  const dueReminders = await prisma.reminder.findMany({
    where: {
      status:      "PENDING",
      scheduledAt: { lte: now },
    },
    include: {
      checklistItem: {
        include: {
          businessProfile: {
            include: { user: { select: { email: true, name: true } } },
          },
          rule: {
            select: {
              name: true,
              issuingAuthority: true,
              officialPortal: true,
            },
          },
          documents: {
            orderBy: { expiryDate: "desc" },
            take: 1,
            select: { expiryDate: true },
          },
        },
      },
    },
  });

  if (dueReminders.length === 0) {
    return NextResponse.json({ sent: 0, message: "No reminders due." });
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const reminder of dueReminders) {
    const { checklistItem } = reminder;
    const { businessProfile, rule, documents } = checklistItem;
    const { user } = businessProfile;

    if (!user.email) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: "SKIPPED" },
      });
      continue;
    }

    const expiryDate = documents[0]?.expiryDate;
    if (!expiryDate) {
      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: "SKIPPED" },
      });
      continue;
    }

    const daysUntilExpiry = differenceInDays(expiryDate, now);

    try {
      await sendReminderEmail({
        to:               user.email,
        businessName:     businessProfile.name,
        licenseName:      rule.name,
        daysUntilExpiry,
        expiryDate,
        officialPortal:   rule.officialPortal,
        issuingAuthority: rule.issuingAuthority,
      });

      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: "SENT", sentAt: new Date() },
      });
      sent++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Unknown error";
      errors.push(`Reminder ${reminder.id}: ${msg}`);

      await prisma.reminder.update({
        where: { id: reminder.id },
        data: { status: "FAILED" },
      });
      failed++;
    }
  }

  return NextResponse.json({ sent, failed, errors });
}
