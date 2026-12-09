import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { findOwnedProfile, getUserId, jsonError } from "@/lib/api";

/* eslint-disable @typescript-eslint/no-explicit-any */

type Ctx = { params: Promise<{ id: string }> };

/** Coarsens an IP so the ledger is useful without storing precise locations in the UI. */
function maskIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  if (ip.includes(".")) {
    const p = ip.split(".");
    return `${p[0]}.${p[1] ?? "x"}.x.x`;
  }
  return `${ip.split(":").slice(0, 2).join(":")}:…`;
}

function device(ua: string | null | undefined): string {
  if (!ua) return "Unknown device";
  const browser = /edg\//i.test(ua) ? "Edge" : /chrome\//i.test(ua) ? "Chrome" : /firefox\//i.test(ua) ? "Firefox" : /safari\//i.test(ua) ? "Safari" : "Browser";
  const os = /windows/i.test(ua) ? "Windows" : /mac os/i.test(ua) ? "macOS" : /android/i.test(ua) ? "Android" : /iphone|ipad/i.test(ua) ? "iOS" : /linux/i.test(ua) ? "Linux" : "";
  return os ? `${browser} on ${os}` : browser;
}

/** GET — every vault access event for this business, newest first. */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const userId = await getUserId();
  if (!userId) return jsonError("Unauthorized", 401);
  const { id } = await params;
  const profile = await findOwnedProfile(id, userId);
  if (!profile) return jsonError("Not found", 404);

  const docs = await prisma.document.findMany({ where: { businessProfileId: id }, select: { id: true, name: true } });
  const names = new Map((docs as any[]).map((d) => [d.id as string, d.name as string]));
  const logs = await prisma.documentAccessLog.findMany({
    where: { documentId: { in: [...names.keys()] } },
    orderBy: { at: "desc" },
    take: 100,
  });

  const events = (logs as any[]).map((l) => ({
    id: l.id,
    at: new Date(l.at).toISOString(),
    action: l.action,
    documentId: l.documentId,
    documentName: names.get(l.documentId) ?? "Deleted document",
    you: l.userId === userId,
    ip: maskIp(l.ip),
    device: device(l.userAgent),
  }));

  return NextResponse.json({ events }, { headers: { "Cache-Control": "no-store" } });
}
