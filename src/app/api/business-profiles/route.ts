import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { generateChecklist, getProfileStats, refreshChecklistStatuses } from "@/lib/compliance";
import { BUSINESS_TYPES, LEGAL_STRUCTURES, US_STATE_CODES } from "@/lib/constants";
import { getUserId, jsonError, readJson, toProfileDTO } from "@/lib/api";
import type { ProfileWithStatsDTO } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

const schema = z.object({
  name: z.string().trim().min(1, "Business name is required").max(120, "Business name is too long"),
  businessType: z.enum(BUSINESS_TYPES, "Choose a business type"),
  legalStructure: z.enum(LEGAL_STRUCTURES, "Choose a legal structure").default("LLC"),
  city: z.string().trim().min(1, "City is required").max(80),
  state: z
    .string()
    .trim()
    .toUpperCase()
    .refine((s) => US_STATE_CODES.includes(s), "Choose a valid US state"),
  county: z.string().trim().max(80).optional(),
  employeeCount: z.number().int().positive().max(1_000_000).default(1),
  activities: z.array(z.string().max(40)).max(30).default([]),
});

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const body = parsed.data;

  try {
    const profile = await prisma.businessProfile.create({
      data: { ...body, county: body.county || null, userId, country: "US" },
    });
    const ruleCount = await generateChecklist(profile.id);

    await prisma.auditLog.create({
      data: {
        userId,
        action: "PROFILE_CREATE",
        entity: "BusinessProfile",
        entityId: profile.id,
        meta: { name: profile.name, businessType: profile.businessType, state: profile.state },
      },
    });

    return NextResponse.json({ profile: toProfileDTO(profile), ruleCount }, { status: 201 });
  } catch (err) {
    console.error("[business-profiles:POST]", err);
    return jsonError("Could not create the business profile. Please try again.", 500);
  }
}

/** GET /api/business-profiles[?stats=1] */
export async function GET(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);

  const withStats = req.nextUrl.searchParams.get("stats") === "1";
  const rows = await prisma.businessProfile.findMany({
    where: { userId, isActive: true },
    orderBy: { createdAt: "desc" },
  });

  const profiles: ProfileWithStatsDTO[] = [];
  for (const row of rows as any[]) {
    const dto: ProfileWithStatsDTO = toProfileDTO(row);
    if (withStats) {
      await refreshChecklistStatuses(row.id);
      dto.stats = await getProfileStats(row.id);
    }
    profiles.push(dto);
  }

  return NextResponse.json({ profiles });
}
