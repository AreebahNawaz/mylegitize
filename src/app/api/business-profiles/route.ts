import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateChecklist } from "@/lib/compliance";
import { z } from "zod";
import { BusinessType, LegalStructure } from "@prisma/client";

const US_STATE_ABBRS = [
  "AL","AK","AZ","AR","CA","CO","CT","DE","FL","GA",
  "HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ",
  "NM","NY","NC","ND","OH","OK","OR","PA","RI","SC",
  "SD","TN","TX","UT","VT","VA","WA","WV","WI","WY","DC",
];

const schema = z.object({
  name:           z.string().min(1, "Business name is required"),
  businessType:   z.nativeEnum(BusinessType),
  legalStructure: z.nativeEnum(LegalStructure).default("LLC"),
  city:           z.string().min(1, "City is required"),
  state:          z.string().toUpperCase().refine(
    (s) => US_STATE_ABBRS.includes(s),
    { message: "Invalid US state abbreviation" }
  ),
  county:         z.string().optional(),
  employeeCount:  z.number().int().positive().default(1),
  activities:     z.array(z.string()).default([]),
});

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = schema.parse(await req.json());
    const profile = await prisma.businessProfile.create({
      data: { ...body, userId: session.user.id, country: "US" },
    });
    await generateChecklist(profile.id);

    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "PROFILE_CREATE",
        entity: "BusinessProfile",
        entityId: profile.id,
        meta: {
          name: profile.name,
          businessType: profile.businessType,
          state: profile.state,
        },
      },
    });

    return NextResponse.json({ profile }, { status: 201 });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error" },
        { status: 400 }
      );
    }
    console.error(err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profiles = await prisma.businessProfile.findMany({
    where: { userId: session.user.id, isActive: true },
    select: {
      id: true, name: true, businessType: true,
      legalStructure: true, city: true, state: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ profiles });
}
