/**
 * Small, dependency-free date helpers shared by server and client.
 *
 * Expiry dates are calendar dates. To keep them stable across time zones,
 * date-only input ("2027-03-14") is stored as 12:00 UTC on that day — that
 * instant falls on the same calendar day everywhere from UTC-11 to UTC+11.
 */

const DAY_MS = 86_400_000;

export type DateInput = Date | string | number;

export function toDate(d: DateInput): Date {
  return d instanceof Date ? d : new Date(d);
}

/** Parses "YYYY-MM-DD" (or any ISO string) into a Date. Returns null when invalid/empty. */
export function parseDateInput(raw: string | null | undefined): Date | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00.000Z`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Whole calendar days from `from` until `to` (negative when `to` is in the past). */
export function daysBetween(from: DateInput, to: DateInput): number {
  const a = toDate(from);
  const b = toDate(to);
  const startA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const startB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((startB - startA) / DAY_MS);
}

/** Calendar days from now until `date`. */
export function daysUntil(date: DateInput, now: DateInput = new Date()): number {
  return daysBetween(now, date);
}

export function addDays(date: DateInput, days: number): Date {
  return new Date(toDate(date).getTime() + days * DAY_MS);
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatter(opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify(opts);
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", opts);
    formatters.set(key, f);
  }
  return f;
}

/** "Mar 14, 2027" */
export function formatDate(d: DateInput): string {
  return formatter({ month: "short", day: "numeric", year: "numeric" }).format(toDate(d));
}

/** "March 2027" */
export function formatMonthYear(d: DateInput): string {
  return formatter({ month: "long", year: "numeric" }).format(toDate(d));
}

/** "MAR" */
export function formatMonthShort(d: DateInput): string {
  return formatter({ month: "short" }).format(toDate(d)).toUpperCase();
}

/** "14" */
export function formatDay(d: DateInput): string {
  return String(toDate(d).getDate());
}

/** Value for <input type="date"> */
export function toDateInputValue(d: DateInput): string {
  const date = toDate(d);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** "in 22 days" / "9 days ago" / "today" / "tomorrow" */
export function relativeDays(days: number): string {
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days === -1) return "yesterday";
  return days > 0 ? `in ${days} days` : `${Math.abs(days)} days ago`;
}

/** "2 min ago", "3 h ago", "Mar 4" */
export function timeAgo(d: DateInput, now: DateInput = new Date()): string {
  const diff = toDate(now).getTime() - toDate(d).getTime();
  const min = Math.round(diff / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} d ago`;
  return formatter({ month: "short", day: "numeric" }).format(toDate(d));
}
