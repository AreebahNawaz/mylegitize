import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId, jsonError, readJson, toDocumentDTO } from "@/lib/api";
import { removeCiphertext } from "@/lib/sample-vault";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * GET /api/account — downloads everything Legitize holds about you as JSON.
 * Documents are listed by metadata only; their ciphertext stays encrypted and
 * can be downloaded from the vault (only your passphrase can open it).
 */
export async function GET() {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });
  if (!user) return jsonError("Account not found", 404);

  const profiles = await prisma.businessProfile.findMany({ where: { userId } });
  const out: any[] = [];
  for (const p of profiles as any[]) {
    const items = await prisma.checklistItem.findMany({
      where: { businessProfileId: p.id },
      include: { rule: { select: { shortName: true, name: true, officialPortal: true } } },
    });
    const docs = await prisma.document.findMany({ where: { businessProfileId: p.id } });
    const alerts = await prisma.ruleChangeAlert.findMany({ where: { businessProfileId: p.id } });
    const docIds = (docs as any[]).map((d) => d.id);
    const access = await prisma.documentAccessLog.findMany({ where: { documentId: { in: docIds } } });
    out.push({
      profile: {
        id: p.id,
        name: p.name,
        businessType: p.businessType,
        legalStructure: p.legalStructure,
        city: p.city,
        state: p.state,
        county: p.county,
        employeeCount: p.employeeCount,
        activities: p.activities,
        isActive: p.isActive,
        createdAt: p.createdAt,
      },
      checklist: (items as any[]).map((i) => ({ requirement: i.rule?.name, code: i.rule?.shortName, status: i.status, notes: i.notes, officialPortal: i.rule?.officialPortal })),
      documents: (docs as any[]).map(toDocumentDTO),
      alerts: (alerts as any[]).map((a) => ({ title: a.title, publishedAt: a.publishedAt, isRead: a.isRead })),
      accessLog: (access as any[]).map((l) => ({ documentId: l.documentId, action: l.action, at: l.at })),
    });
  }
  const audit = await prisma.auditLog.findMany({ where: { userId }, orderBy: { at: "desc" } });

  const body = {
    exportedAt: new Date().toISOString(),
    notice: "This is every record Legitize holds about your account. Document contents are not included because they are encrypted with a passphrase only you know.",
    account: user,
    businesses: out,
    activity: (audit as any[]).map((a) => ({ action: a.action, entity: a.entity, at: a.at })),
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="legitize-export-${new Date().toISOString().slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}

/** DELETE /api/account — body { confirm: "DELETE" }. Permanently erases the account and everything in it. */
export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const body = (await readJson(req)) as { confirm?: string } | undefined;
  if (body?.confirm !== "DELETE") return jsonError('Type DELETE to confirm', 400);

  const profiles = (await prisma.businessProfile.findMany({ where: { userId }, select: { id: true } })) as any[];
  const profileIds = profiles.map((p) => p.id as string);
  const docs = (await prisma.document.findMany({ where: { businessProfileId: { in: profileIds } } })) as any[];
  const items = (await prisma.checklistItem.findMany({ where: { businessProfileId: { in: profileIds } }, select: { id: true } })) as any[];
  const itemIds = items.map((i) => i.id as string);

  for (const d of docs) await removeCiphertext(d);
  await prisma.documentAccessLog.deleteMany({ where: { documentId: { in: docs.map((d) => d.id) } } });
  await prisma.document.deleteMany({ where: { businessProfileId: { in: profileIds } } });
  await prisma.reminder.deleteMany({ where: { checklistItemId: { in: itemIds } } });
  await prisma.checklistItem.deleteMany({ where: { businessProfileId: { in: profileIds } } });
  await prisma.ruleChangeAlert.deleteMany({ where: { businessProfileId: { in: profileIds } } });
  await prisma.businessProfile.deleteMany({ where: { userId } });
  await prisma.auditLog.deleteMany({ where: { userId } });
  await prisma.documentAccessLog.deleteMany({ where: { userId } });
  await prisma.account.deleteMany({ where: { userId } });
  await prisma.session.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });

  return NextResponse.json({ deleted: true, documents: docs.length, businesses: profileIds.length });
}
