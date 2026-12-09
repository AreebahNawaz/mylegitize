import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { jsonError, readJson } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * POST /api/admin/alerts — publish a regulation-change alert to every active
 * business profile whose checklist contains one of the affected rules.
 *
 * Requires `Authorization: Bearer <ADMIN_SECRET>`. Disabled when ADMIN_SECRET is unset.
 */
const schema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(4000),
  affectedRules: z.array(z.string().min(1)).min(1),
  actionRequired: z.string().trim().min(1).max(1000),
});

export async function POST(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return jsonError("Admin API is disabled. Set ADMIN_SECRET to enable it.", 503);
  const provided = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (provided !== secret) return jsonError("Unauthorized", 401);

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const body = parsed.data;

  const rules = await prisma.complianceRule.findMany({
    where: { shortName: { in: body.affectedRules } },
    select: { id: true },
  });
  if (rules.length === 0) return jsonError("No matching rules found", 400);
  const ruleIds = rules.map((r: any) => r.id as string);

  const items = await prisma.checklistItem.findMany({
    where: { ruleId: { in: ruleIds }, businessProfile: { isActive: true } },
    select: { businessProfileId: true },
  });
  const profileIds = [...new Set(items.map((i: any) => i.businessProfileId as string))];
  if (profileIds.length === 0) return NextResponse.json({ created: 0 });

  const { count } = await prisma.ruleChangeAlert.createMany({
    data: profileIds.map((businessProfileId) => ({ businessProfileId, ...body })),
  });

  return NextResponse.json({ created: count });
}
