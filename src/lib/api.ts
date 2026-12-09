import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma, isSampleStoragePath } from "@/lib/prisma";
import type { DocumentSummaryDTO, ProfileDTO } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function jsonError(message: string, status: number, headers?: Record<string, string>) {
  return NextResponse.json({ error: message }, { status, headers });
}

/** Returns the signed-in user's id, or null. */
export async function getUserId(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  return session?.user?.id ?? null;
}

/** Finds an active profile owned by the user. */
export async function findOwnedProfile(profileId: string, userId: string) {
  return prisma.businessProfile.findFirst({ where: { id: profileId, userId, isActive: true } });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return undefined;
  }
}

const iso = (d: unknown): string | null => (d ? new Date(d as string).toISOString() : null);

export function toProfileDTO(p: any): ProfileDTO {
  return {
    id: p.id,
    name: p.name,
    businessType: p.businessType,
    legalStructure: p.legalStructure,
    city: p.city,
    state: p.state,
    county: p.county ?? null,
    employeeCount: p.employeeCount ?? 1,
    activities: p.activities ?? [],
    createdAt: iso(p.createdAt) ?? new Date().toISOString(),
  };
}

/** Public document metadata — never includes storagePath or encryptedKey. */
export function toDocumentDTO(d: any): DocumentSummaryDTO {
  return {
    id: d.id,
    name: d.name,
    originalFileName: d.originalFileName,
    mimeType: d.mimeType,
    sizeBytes: d.sizeBytes ?? 0,
    expiryDate: iso(d.expiryDate),
    issuedDate: iso(d.issuedDate),
    issuingAuthority: d.issuingAuthority ?? null,
    documentNumber: d.documentNumber ?? null,
    tags: d.tags ?? [],
    uploadedAt: iso(d.uploadedAt) ?? new Date().toISOString(),
    checklistItemId: d.checklistItemId ?? null,
    isSample: isSampleStoragePath(d.storagePath),
  };
}

export function getClientIp(req: Request): string | null {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || null;
}
