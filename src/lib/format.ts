/** "$27,000" — or "$27K" when compact. */
export function formatUsd(n: number, compact = false): string {
  const v = Math.max(0, Math.round(n));
  if (compact && v >= 1000) {
    const k = v / 1000;
    return `$${k >= 100 || Number.isInteger(k) ? Math.round(k) : k.toFixed(1)}K`;
  }
  return `$${v.toLocaleString("en-US")}`;
}

/** "1.2 MB" */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "—";
  const units = ["B", "KB", "MB", "GB"];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v >= 10 || i === 0 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}
