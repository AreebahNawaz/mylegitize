import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { addDays } from "date-fns";
import { ReminderChannel } from "@prisma/client";

const MAX_BYTES = 20 * 1024 * 1024; // 20 MB

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/tiff",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

// Reminder thresholds in days before expiry
const REMINDER_DAYS = [60, 30, 7];

// POST — upload an encrypted document
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: businessProfileId } = await params;

  // Ownership check
  const profile = await prisma.businessProfile.findFirst({
    where: { id: businessProfileId, userId: session.user.id },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file            = formData.get("file") as File | null;
  const encryptedKey    = formData.get("encryptedKey") as string | null;
  const name            = (formData.get("name") as string | null)?.trim();
  const checklistItemId = formData.get("checklistItemId") as string | null;
  const expiryDateRaw   = formData.get("expiryDate") as string | null;
  const issuedDateRaw   = formData.get("issuedDate") as string | null;
  const issuingAuthority = formData.get("issuingAuthority") as string | null;
  const documentNumber  = formData.get("documentNumber") as string | null;

  let tags: string[] = [];
  try {
    tags = JSON.parse((formData.get("tags") as string) ?? "[]");
    if (!Array.isArray(tags)) tags = [];
  } catch {
    tags = [];
  }

  // ── Validation ───────────────────────────────────────────────────────────

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }
  if (!encryptedKey) {
    return NextResponse.json({ error: "Missing encryption key" }, { status: 400 });
  }
  if (!name) {
    return NextResponse.json({ error: "Document name is required" }, { status: 400 });
  }

  // Size guard
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `File too large. Maximum size is 20 MB (received ${(file.size / 1024 / 1024).toFixed(1)} MB)` },
      { status: 413 }
    );
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "File is empty" }, { status: 400 });
  }

  // MIME type guard
  const mimeType = file.type || "application/octet-stream";
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: `File type not allowed. Accepted types: PDF, JPEG, PNG, WEBP, TIFF, DOC, DOCX` },
      { status: 415 }
    );
  }

  // Date parsing
  const expiryDate = expiryDateRaw ? new Date(expiryDateRaw) : null;
  const issuedDate = issuedDateRaw ? new Date(issuedDateRaw) : null;

  if (expiryDate && isNaN(expiryDate.getTime())) {
    return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 });
  }
  if (issuedDate && isNaN(issuedDate.getTime())) {
    return NextResponse.json({ error: "Invalid issued date" }, { status: 400 });
  }

  // Checklist item cross-reference check
  if (checklistItemId) {
    const item = await prisma.checklistItem.findFirst({
      where: { id: checklistItemId, businessProfileId },
      select: { id: true },
    });
    if (!item) {
      return NextResponse.json(
        { error: "Checklist item not found or does not belong to this business" },
        { status: 400 }
      );
    }
  }

  // ── Persist to disk ───────────────────────────────────────────────────────

  const uploadDir = join(process.cwd(), "uploads", businessProfileId);
  await mkdir(uploadDir, { recursive: true });
  const fileName = `${randomUUID()}.enc`;
  const storagePath = join(uploadDir, fileName);
  await writeFile(storagePath, Buffer.from(await file.arrayBuffer()));

  // ── Database writes ───────────────────────────────────────────────────────

  const doc = await prisma.document.create({
    data: {
      businessProfileId,
      checklistItemId: checklistItemId || null,
      name,
      originalFileName: file.name,
      storagePath: `uploads/${businessProfileId}/${fileName}`,
      encryptedKey,
      mimeType,
      sizeBytes: file.size,
      expiryDate,
      issuedDate,
      issuingAuthority: issuingAuthority || null,
      documentNumber: documentNumber || null,
      tags,
    },
  });

  // Access log
  await prisma.documentAccessLog.create({
    data: {
      documentId: doc.id,
      userId: session.user.id,
      action: "upload",
    },
  });

  // Audit log
  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "DOCUMENT_UPLOAD",
      entity: "Document",
      entityId: doc.id,
      meta: {
        name,
        mimeType,
        sizeBytes: file.size,
        checklistItemId: checklistItemId || null,
        hasExpiry: !!expiryDate,
      },
    },
  });

  // ── Reminders ─────────────────────────────────────────────────────────────
  // Create reminder records at 60d, 30d, 7d before expiry if:
  //  - the document has an expiry date
  //  - the reminder date is still in the future
  //  - it is linked to a checklist item (so we know what to remind about)

  if (expiryDate && checklistItemId) {
    const now = new Date();
    const reminderRecords = REMINDER_DAYS
      .map((days) => ({
        checklistItemId,
        channel: ReminderChannel.EMAIL,
        daysBeforeExpiry: days,
        scheduledAt: addDays(expiryDate, -days),
      }))
      .filter((r) => r.scheduledAt > now); // only create future reminders

    if (reminderRecords.length > 0) {
      // Remove any existing reminders for this checklist item first
      // so re-uploading a document resets the schedule correctly
      await prisma.reminder.deleteMany({
        where: {
          checklistItemId,
          status: "PENDING",
        },
      });

      await prisma.reminder.createMany({ data: reminderRecords });
    }
  }

  return NextResponse.json({ document: doc }, { status: 201 });
}

// GET — list documents for a business profile
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: businessProfileId } = await params;

  // Ownership check
  const profile = await prisma.businessProfile.findFirst({
    where: { id: businessProfileId, userId: session.user.id },
    select: { id: true },
  });
  if (!profile) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const documents = await prisma.document.findMany({
    where: { businessProfileId },
    orderBy: { uploadedAt: "desc" },
    select: {
      id: true,
      name: true,
      originalFileName: true,
      mimeType: true,
      sizeBytes: true,
      expiryDate: true,
      issuedDate: true,
      issuingAuthority: true,
      documentNumber: true,
      tags: true,
      uploadedAt: true,
      checklistItemId: true,
      // storagePath and encryptedKey intentionally excluded from list response
    },
  });

  return NextResponse.json({ documents });
}
