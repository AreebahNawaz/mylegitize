import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { BusinessType, LegalStructure } from "@prisma/client";

type Ctx = { params: Promise<{ id: string }> };

// ── Ownership helper ──────────────────────────────────────────────────────────
async function ownedProfile(id: string, userId: string) {
  return prisma.businessProfile.findFirst({
    where: { id, userId, isActive: true },
  });
}

// ── GET /api/business-profiles/[id] ──────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const profile = await ownedProfile(id, session.user.id);
  if (!profile)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  return NextResponse.json({ profile });
}

// ── PATCH /api/business-profiles/[id] — rename / update fields ───────────────
const patchSchema = z.object({
  name:           z.string().min(1).max(120).optional(),
  businessType:   z.nativeEnum(BusinessType).optional(),
  legalStructure: z.nativeEnum(LegalStructure).optional(),
  city:           z.string().min(1).optional(),
  county:         z.string().optional().nullable(),
  employeeCount:  z.number().int().positive().optional(),
  activities:     z.array(z.string()).optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const profile = await ownedProfile(id, session.user.id);
  if (!profile)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: z.infer<typeof patchSchema>;
  try {
    body = patchSchema.parse(await req.json());
  } catch (err) {
    if (err instanceof z.ZodError)
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error" },
        { status: 400 }
      );
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (Object.keys(body).length === 0)
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });

  const updated = await prisma.businessProfile.update({
    where: { id },
    data: body,
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "PROFILE_UPDATE",
      entity: "BusinessProfile",
      entityId: id,
      meta: body,
    },
  });

  return NextResponse.json({ profile: updated });
}

// ── DELETE /api/business-profiles/[id] — soft-delete (isActive=false) ────────
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const profile = await ownedProfile(id, session.user.id);
  if (!profile)
    return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.businessProfile.update({
    where: { id },
    data: { isActive: false },
  });

  await prisma.auditLog.create({
    data: {
      userId: session.user.id,
      action: "PROFILE_DELETE",
      entity: "BusinessProfile",
      entityId: id,
      meta: { name: profile.name },
    },
  });

  return NextResponse.json({ success: true });
}
