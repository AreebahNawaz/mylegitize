import { NextResponse, type NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { rateLimit, ipKey } from "@/lib/rate-limit";
import { getClientIp, jsonError, readJson } from "@/lib/api";

// 5 registration attempts per IP per 15 minutes
const REGISTER_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };

const schema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80, "Name is too long"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters").max(200, "Password is too long"),
});

export async function POST(req: NextRequest) {
  const rl = rateLimit(ipKey("register", getClientIp(req)), REGISTER_LIMIT);
  if (!rl.allowed) {
    return jsonError("Too many registration attempts. Please wait a few minutes and try again.", 429, {
      "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)),
    });
  }

  const parsed = schema.safeParse(await readJson(req));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Invalid request", 400);
  const { name, email, password } = parsed.data;

  const existing = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (existing) return jsonError("An account with this email already exists. Try signing in.", 409);

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
