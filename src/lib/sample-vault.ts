/**
 * Server-side storage helpers for the document vault.
 *
 * - Uploaded ciphertext is written to ./uploads/<profileId>/<uuid>.enc
 * - Seeded demo documents (storagePath "sample://…") have no file on disk.
 *   The first time one is requested we generate a certificate PDF, encrypt it
 *   with the same client-side scheme and the demo passphrase, and cache the
 *   ciphertext in memory. This lets the demo vault be unlocked and previewed.
 */

import { readFile, unlink } from "fs/promises";
import { join, resolve, sep } from "path";
import { prisma, isSampleStoragePath } from "@/lib/prisma";
import { encryptFile, generateFileKey, wrapKey } from "@/lib/crypto";
import { makeCertificatePdf } from "@/lib/sample-pdf";

export const SAMPLE_VAULT_PASSPHRASE = "demo1234";

const UPLOAD_ROOT = resolve(process.cwd(), "uploads");

/* eslint-disable @typescript-eslint/no-explicit-any */
type DocRow = Record<string, any>;

interface Cache {
  blobs: Map<string, Uint8Array>;
  pending: Map<string, Promise<Uint8Array>>;
}
const KEY = "__legitize_sample_vault__";
const g = globalThis as unknown as Record<string, Cache | undefined>;
if (!g[KEY]) g[KEY] = { blobs: new Map(), pending: new Map() };
const cache = g[KEY]!;

export function uploadDirFor(profileId: string): string {
  return join(UPLOAD_ROOT, profileId);
}

/** Resolves a stored relative path ("uploads/…") safely inside the uploads root. */
export function resolveStoragePath(storagePath: string): string | null {
  const abs = resolve(process.cwd(), storagePath);
  if (abs !== UPLOAD_ROOT && !abs.startsWith(UPLOAD_ROOT + sep)) return null;
  return abs;
}

async function sealSample(doc: DocRow): Promise<Uint8Array> {
  const profile = await prisma.businessProfile.findUnique({
    where: { id: doc.businessProfileId },
    select: { name: true },
  });
  const pdf = makeCertificatePdf({
    title: doc.name,
    business: profile?.name ?? "Your business",
    documentNumber: doc.documentNumber ?? null,
    authority: doc.issuingAuthority ?? null,
    issued: doc.issuedDate ? new Date(doc.issuedDate) : null,
    expires: doc.expiryDate ? new Date(doc.expiryDate) : null,
    seed: doc.id,
  });
  const fileKey = await generateFileKey();
  const ciphertext = await encryptFile(pdf, fileKey);
  const encryptedKey = await wrapKey(fileKey, SAMPLE_VAULT_PASSPHRASE);
  await prisma.document.update({
    where: { id: doc.id },
    data: { encryptedKey, sizeBytes: pdf.byteLength },
  });
  cache.blobs.set(doc.id, ciphertext);
  return ciphertext;
}

/** Makes sure a sample document has ciphertext + a real wrapped key. */
export async function ensureSampleSealed(doc: DocRow): Promise<void> {
  if (!isSampleStoragePath(doc.storagePath) || cache.blobs.has(doc.id)) return;
  let p = cache.pending.get(doc.id);
  if (!p) {
    p = sealSample(doc).finally(() => cache.pending.delete(doc.id));
    cache.pending.set(doc.id, p);
  }
  await p;
}

/** Returns the stored ciphertext for a document, or null when the file is gone. */
export async function readCiphertext(doc: DocRow): Promise<Uint8Array | null> {
  if (isSampleStoragePath(doc.storagePath)) {
    await ensureSampleSealed(doc);
    return cache.blobs.get(doc.id) ?? null;
  }
  const abs = resolveStoragePath(String(doc.storagePath ?? ""));
  if (!abs) return null;
  try {
    return new Uint8Array(await readFile(abs));
  } catch {
    return null;
  }
}

/** Removes a document's ciphertext from disk / memory. Never throws. */
export async function removeCiphertext(doc: DocRow): Promise<void> {
  if (isSampleStoragePath(doc.storagePath)) {
    cache.blobs.delete(doc.id);
    return;
  }
  const abs = resolveStoragePath(String(doc.storagePath ?? ""));
  if (!abs) return;
  try {
    await unlink(abs);
  } catch {
    /* already gone */
  }
}
