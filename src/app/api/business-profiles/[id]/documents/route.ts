import { NextResponse, type NextRequest } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/prisma";
import { refreshChecklistStatuses } from "@/lib/compliance";
import { REMINDER_DAYS, VAULT_ALLOWED_MIME_TYPES, VAULT_MAX_BYTES } from "@/lib/constants";
import { addDays, parseDateInput } from "@/lib/dates";
import { findOwnedProfile, getUserId, jsonError, toDocumentDTO } from "@/lib/api";
import { uploadDirFor } from "@/lib/sample-vault";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Ctx = { params: Promise<{ id: string }> };

// AES-GCM adds a 12-byte IV and a 16-byte auth tag to the plaintext.
const MAX_CIPHERTEXT_BYTES = VAULT_MAX_BYTES + 12 + 16;
const ALLOWED = new Set<string>(VAULT_ALLOWED_MIME_TYPES);

function field(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  return typeof v === "string" ? v.trim() || null : null;
}

/** POST — store an encrypted document (client-side encrypted ciphertext + wrapped key). */
export async function POST(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id: businessProfileId } = await params;
  const profile = await findOwnedProfile(businessProfileId, userId);
  if (!profile) return jsonError("Not found", 404);

  let fd: FormData;
  try {
    fd = await req.formData();
  } catch {
    return jsonError("Invalid form data", 400);
  }

  const file = fd.get("file");
  const encryptedKey = field(fd, "encryptedKey");
  const name = field(fd, "name");
  // The uploaded blob is ciphertext, so the original type/name travel as fields.
  const mimeType = (field(fd, "mimeType") ?? "").toLowerCase().replace("image/jpg", "image/jpeg");
  const originalFileName = field(fd, "originalFileName");
  const checklistItemId = field(fd, "checklistItemId");
  const issuingAuthority = field(fd, "issuingAuthority");
  const documentNumber = field(fd, "documentNumber");
  const expiryRaw = field(fd, "expiryDate");
  const issuedRaw = field(fd, "issuedDate");

  let tags: string[] = [];
  try {
    const parsed = JSON.parse(field(fd, "tags") ?? "[]");
    if (Array.isArray(parsed)) tags = parsed.filter((t) => typeof t === "string").slice(0, 12);
  } catch {
    tags = [];
  }

  if (!(file instanceof Blob)) return jsonError("No file provided", 400);
  if (!encryptedKey) return jsonError("Missing encryption key", 400);
  if (!name) return jsonError("Document name is required", 400);
  if (name.length > 160) return jsonError("Document name is too long", 400);
  if (!originalFileName) return jsonError("Missing original file name", 400);
  if (file.size === 0) return jsonError("File is empty", 400);
  if (file.size > MAX_CIPHERTEXT_BYTES) return jsonError("File too large. Maximum size is 20 MB.", 413);
  if (!ALLOWED.has(mimeType)) {
    return jsonError("File type not allowed. Accepted: PDF, JPEG, PNG, WEBP, TIFF, DOC, DOCX.", 415);
  }

  const expiryDate = parseDateInput(expiryRaw);
  const issuedDate = parseDateInput(issuedRaw);
  if (expiryRaw && !expiryDate) return jsonError("Invalid expiry date", 400);
  if (issuedRaw && !issuedDate) return jsonError("Invalid issue date", 400);
  if (expiryDate && issuedDate && expiryDate < issuedDate) {
    return jsonError("Expiry date cannot be before the issue date", 400);
  }

  if (checklistItemId) {
    const item = await prisma.checklistItem.findFirst({
      where: { id: checklistItemId, businessProfileId },
      select: { id: true },
    });
    if (!item) return jsonError("That checklist item does not belong to this business", 400);
  }

  // Persist ciphertext
  const dir = uploadDirFor(businessProfileId);
  const fileName = `${randomUUID()}.enc`;
  try {
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, fileName), new Uint8Array(await file.arrayBuffer()));
  } catch (err) {
    console.error("[documents:POST] write failed", err);
    return jsonError("Could not store the file on the server", 500);
  }

  const doc = await prisma.document.create({
    data: {
      businessProfileId,
      checklistItemId,
      name,
      originalFileName: originalFileName.slice(0, 255),
      storagePath: `uploads/${businessProfileId}/${fileName}`,
      encryptedKey,
      mimeType,
      sizeBytes: Math.max(0, file.size - 28),
      expiryDate,
      issuedDate,
      issuingAuthority,
      documentNumber,
      tags,
    },
  });

  await prisma.documentAccessLog.create({
    data: {
      documentId: doc.id,
      userId,
      action: "upload",
      ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null,
      userAgent: req.headers.get("user-agent")?.slice(0, 255) ?? null,
    },
  });
  await prisma.auditLog.create({
    data: {
      userId,
      action: "DOCUMENT_UPLOAD",
      entity: "Document",
      entityId: doc.id,
      meta: { name, mimeType, sizeBytes: doc.sizeBytes, checklistItemId, hasExpiry: !!expiryDate },
    },
  });

  // Reminders at 60 / 30 / 7 days before expiry (future dates only).
  if (expiryDate && checklistItemId) {
    const now = new Date();
    const reminders = REMINDER_DAYS.map((days) => ({
      checklistItemId,
      channel: "EMAIL",
      daysBeforeExpiry: days,
      scheduledAt: addDays(expiryDate, -days),
    })).filter((r) => r.scheduledAt > now);

    await prisma.reminder.deleteMany({ where: { checklistItemId, status: "PENDING" } });
    if (reminders.length > 0) await prisma.reminder.createMany({ data: reminders });
  }

  await refreshChecklistStatuses(businessProfileId);

  return NextResponse.json({ document: toDocumentDTO(doc) }, { status: 201 });
}

/** GET — list document metadata for a profile (no keys, no paths). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id: businessProfileId } = await params;
  const profile = await findOwnedProfile(businessProfileId, userId);
  if (!profile) return jsonError("Not found", 404);

  const documents = await prisma.document.findMany({
    where: { businessProfileId },
    orderBy: { uploadedAt: "desc" },
  });

  return NextResponse.json({ documents: (documents as any[]).map(toDocumentDTO) });
}
