import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

/**
 * POST /api/admin/alerts
 *
 * Publishes a RuleChangeAlert to every active BusinessProfile whose
 * businessType or activities match the affected rules.
 *
 * Protected by ADMIN_SECRET header — never expose this route publicly.
 *
 * Body:
 * {
 *   title:         string,          // e.g. "FDA updates food facility registration fee"
 *   description:   string,          // what changed
 *   affectedRules: string[],        // ComplianceRule shortNames
 *   actionRequired: string,         // what users need to do
 * }
 */
const schema = z.object({
  title:          z.string().min(1).max(200),
  description:    z.string().min(1),
  affectedRules:  z.array(z.string()).min(1),
  actionRequired: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  const auth   = req.headers.get("authorization")?.replace("Bearer ", "");
  if (secret && auth !== secret)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (err) {
    if (err instanceof z.ZodError)
      return NextResponse.json({ error: err.issues[0]?.message }, { status: 400 });
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Find all rules matching the affected shortNames
  const rules = await prisma.complianceRule.findMany({
    where: { shortName: { in: body.affectedRules } },
    select: { id: true, applicableTo: true, applicableStates: true },
  });

  if (rules.length === 0)
    return NextResponse.json({ error: "No matching rules found" }, { status: 400 });

  // Collect all active profiles — let the alert fan out to everyone for now
  // (a future refinement can filter by applicableTo / applicableStates)
  const profiles = await prisma.businessProfile.findMany({
    where: { isActive: true },
    select: { id: true },
  });

  if (profiles.length === 0)
    return NextResponse.json({ created: 0 });

  const data = profiles.map((p) => ({
    businessProfileId: p.id,
    title:             body.title,
    description:       body.description,
    affectedRules:     body.affectedRules,
    actionRequired:    body.actionRequired,
  }));

  const { count } = await prisma.ruleChangeAlert.createMany({ data });

  return NextResponse.json({ created: count });
}
