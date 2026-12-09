import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { refreshChecklistStatuses } from "@/lib/compliance";
import { findOwnedProfile, getClientIp, getUserId, jsonError } from "@/lib/api";
import { ensureSampleSealed, readCiphertext, removeCiphertext } from "@/lib/sample-vault";

type Ctx = { params: Promise<{ id: string; docId: string }> };

async function loadDocument(profileId: string, docId: string, userId: string) {
  const profile = await findOwnedProfile(profileId, userId);
  if (!profile) return null;
  return prisma.document.findFirst({ where: { id: docId, businessProfileId: profileId } });
}

/**
 * GET — returns the ciphertext (application/octet-stream) with the wrapped key
 * in the X-Encrypted-Key header. Decryption happens in the browser.
 * GET ?part=key — returns only { encryptedKey } (used to verify a passphrase).
 */
export async function GET(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id, docId } = await params;

  const doc = await loadDocument(id, docId, userId);
  if (!doc) return jsonError("Document not found", 404);

  await ensureSampleSealed(doc);
  const fresh = await prisma.document.findFirst({ where: { id: docId } });
  if (!fresh) return jsonError("Document not found", 404);

  if (req.nextUrl.searchParams.get("part") === "key") {
    return NextResponse.json({ encryptedKey: fresh.encryptedKey }, { headers: { "Cache-Control": "no-store" } });
  }

  const ciphertext = await readCiphertext(fresh);
  if (!ciphertext) return jsonError("The encrypted file is missing from storage", 410);

  await prisma.documentAccessLog.create({
    data: {
      documentId: docId,
      userId,
      action: "download",
      ip: getClientIp(req),
      userAgent: req.headers.get("user-agent")?.slice(0, 255) ?? null,
    },
  });

  return new NextResponse(new Uint8Array(ciphertext), {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(ciphertext.byteLength),
      "Cache-Control": "no-store",
      "X-Encrypted-Key": fresh.encryptedKey,
      "X-Original-Name": encodeURIComponent(fresh.originalFileName),
      "X-Mime-Type": fresh.mimeType,
    },
  });
}

/** DELETE — removes the document record and its ciphertext. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id, docId } = await params;

  const doc = await loadDocument(id, docId, userId);
  if (!doc) return jsonError("Document not found", 404);

  await prisma.documentAccessLog.deleteMany({ where: { documentId: docId } });
  await prisma.document.delete({ where: { id: docId } });
  await removeCiphertext(doc);
  await prisma.auditLog.create({
    data: { userId, action: "DOCUMENT_DELETE", entity: "Document", entityId: docId, meta: { name: doc.name } },
  });
  // If that was the item's last document, its date-derived status no longer has evidence behind it.
  if (doc.checklistItemId) {
    const remaining = await prisma.document.count({ where: { checklistItemId: doc.checklistItemId } });
    if (remaining === 0) {
      await prisma.checklistItem.updateMany({
        where: { id: doc.checklistItemId, status: { in: ["COMPLIANT", "EXPIRING_SOON", "EXPIRED"] } },
        data: { status: "MISSING" },
      });
      await prisma.reminder.deleteMany({ where: { checklistItemId: doc.checklistItemId, status: "PENDING" } });
    }
  }
  await refreshChecklistStatuses(id);

  return NextResponse.json({ success: true });
}
