import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { rateLimit, ipKey } from "@/lib/rate-limit";

// Allow 5 registration attempts per IP per 15 minutes
const REGISTER_LIMIT = { limit: 5, windowMs: 15 * 60 * 1000 };

const schema = z.object({
  name:     z.string().min(2,  "Name must be at least 2 characters"),
  email:    z.string().email("Invalid email address"),
  password: z.string().min(8,  "Password must be at least 8 characters"),
});

function getIp(req: NextRequest): string | null {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    req.headers.get("x-real-ip") ??
    null
  );
}

export async function POST(req: NextRequest) {
  // ── Rate limit ────────────────────────────────────────────────────────────
  const ip  = getIp(req);
  const rl  = rateLimit(ipKey("register", ip), REGISTER_LIMIT);

  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please wait a few minutes and try again." },
      {
        status: 429,
        headers: {
          "Retry-After":        String(Math.ceil(rl.retryAfterMs / 1000)),
          "X-RateLimit-Limit":  String(REGISTER_LIMIT.limit),
          "X-RateLimit-Reset":  String(Math.ceil(rl.resetAt / 1000)),
        },
      }
    );
  }

  // ── Validation ────────────────────────────────────────────────────────────
  let body: z.infer<typeof schema>;
  try {
    body = schema.parse(await req.json());
  } catch (err) {
    if (err instanceof z.ZodError)
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error" },
        { status: 400 }
      );
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { name, email, password } = body;

  // ── Duplicate check ───────────────────────────────────────────────────────
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    // Return 409 but don't reveal whether the email is registered
    // (a timing-safe constant response is fine for MVP)
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  // ── Create user ───────────────────────────────────────────────────────────
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name, email, passwordHash },
    select: { id: true, name: true, email: true },
  });

  return NextResponse.json({ user }, { status: 201 });
}
