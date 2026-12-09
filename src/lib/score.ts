import type { ChecklistStatus } from "@/lib/constants";

/**
 * Compliance health score (0–100), shared by server and client.
 * NOT_REQUIRED items are excluded. COMPLIANT = 2 pts, EXPIRING_SOON / PENDING = 1 pt.
 */
export function scoreFor(statuses: ChecklistStatus[]): number {
  const counted = statuses.filter((s) => s !== "NOT_REQUIRED");
  if (counted.length === 0) return 100;
  const points = counted.reduce(
    (sum, s) => sum + (s === "COMPLIANT" ? 2 : s === "EXPIRING_SOON" || s === "PENDING" ? 1 : 0),
    0,
  );
  return Math.round((points / (counted.length * 2)) * 100);
}
