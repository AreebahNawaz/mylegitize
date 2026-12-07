/**
 * In-process sliding window rate limiter.
 *
 * Uses a Map stored in the Node.js module singleton (survives hot-reload in dev,
 * resets on cold start in production — which is acceptable for auth protection).
 *
 * For multi-instance production deployments, swap the Map for a Redis INCR+EXPIRE
 * call. The interface stays identical.
 *
 * Usage:
 *   const result = rateLimit(key, { limit: 5, windowMs: 60_000 });
 *   if (!result.allowed) return 429;
 */

interface Window {
  count: number;
  resetAt: number; // epoch ms
}

// Module-level store — persists across requests in the same Node.js process
const store = new Map<string, Window>();

// Prune stale entries every 5 minutes to prevent unbounded memory growth
setInterval(() => {
  const now = Date.now();
  for (const [key, win] of store) {
    if (win.resetAt <= now) store.delete(key);
  }
}, 5 * 60 * 1000);

export interface RateLimitOptions {
  /** Maximum number of requests allowed within windowMs */
  limit: number;
  /** Window size in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  allowed:   boolean;
  remaining: number;
  resetAt:   number; // epoch ms when the window resets
  retryAfterMs: number;
}

export function rateLimit(key: string, opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();

  let win = store.get(key);

  // Start a fresh window if none exists or the previous one has expired
  if (!win || win.resetAt <= now) {
    win = { count: 0, resetAt: now + opts.windowMs };
    store.set(key, win);
  }

  win.count += 1;

  const allowed   = win.count <= opts.limit;
  const remaining = Math.max(0, opts.limit - win.count);
  const retryAfterMs = allowed ? 0 : win.resetAt - now;

  return { allowed, remaining, resetAt: win.resetAt, retryAfterMs };
}

/**
 * Derive a rate-limit key from an IP address.
 * Falls back to "unknown" if no IP is available (e.g. local dev).
 */
export function ipKey(prefix: string, ip: string | null): string {
  return `${prefix}:${ip ?? "unknown"}`;
}
