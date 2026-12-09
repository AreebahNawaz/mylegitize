import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { BUSINESS_TYPES, LEGAL_STRUCTURES } from "@/lib/constants";
import { findOwnedProfile, getUserId, jsonError, readJson, toProfileDTO } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);
  return NextResponse.json({ profile: toProfileDTO(profile) });
}

const patchSchema = z
  .object({
    name: z.string().trim().min(1, "Name cannot be empty").max(120).optional(),
    businessType: z.enum(BUSINESS_TYPES).optional(),
    legalStructure: z.enum(LEGAL_STRUCTURES).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    county: z.string().trim().max(80).nullable().optional(),
    employeeCount: z.number().int().positive().optional(),
    activities: z.array(z.string().max(40)).max(30).optional(),
  })
  .strict();

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);

  const parsed = patchSchema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const body = parsed.data;
  if (Object.keys(body).length === 0) return jsonError("Nothing to update", 400);

  const updated = await prisma.businessProfile.update({ where: { id }, data: body });
  await prisma.auditLog.create({
    data: { userId, action: "PROFILE_UPDATE", entity: "BusinessProfile", entityId: id, meta: body },
  });

  return NextResponse.json({ profile: toProfileDTO(updated) });
}

/** Soft delete (isActive = false). */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);

  await prisma.businessProfile.update({ where: { id }, data: { isActive: false } });
  await prisma.auditLog.create({
    data: { userId, action: "PROFILE_DELETE", entity: "BusinessProfile", entityId: id, meta: { name: profile.name } },
  });

  return NextResponse.json({ success: true });
}
