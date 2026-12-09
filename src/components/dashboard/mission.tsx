"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { useCountUp, useInView } from "@/components/motion";
import { JURISDICTION_LABELS, STATUS_LABELS, type ChecklistStatus } from "@/lib/constants";
import { daysUntil, formatDate } from "@/lib/dates";
import { formatUsd } from "@/lib/format";
import { scoreFor } from "@/lib/score";
import type { ChecklistItemDTO } from "@/lib/types";

/* ─── Confetti (no dependencies) ──────────────────────────────────────────── */

export function burstConfetti(originX = 0.5, originY = 0.35) {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const canvas = document.createElement("canvas");
  canvas.className = "confetti";
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);
  const colors = ["#ff6a2b", "#3df5a7", "#ffc23d", "#f3f0e9", "#ff4762"];
  const parts = Array.from({ length: 140 }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = 6 + Math.random() * 9;
    return {
      x: window.innerWidth * originX,
      y: window.innerHeight * originY,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 6,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.4,
      w: 5 + Math.random() * 6,
      h: 3 + Math.random() * 4,
      c: colors[Math.floor(Math.random() * colors.length)],
    };
  });
  const start = performance.now();
  const tick = (now: number) => {
    const t = now - start;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const p of parts) {
      p.vy += 0.32;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t / 1900);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (t < 1900) requestAnimationFrame(tick);
    else canvas.remove();
  };
  requestAnimationFrame(tick);
}

/* ─── Score orb ───────────────────────────────────────────────────────────── */

export interface Tier {
  name: string;
  min: number;
  tone: "bad" | "warn" | "sig" | "ok";
}
export const TIERS: Tier[] = [
  { name: "Exposed", min: 0, tone: "bad" },
  { name: "Patchy", min: 40, tone: "warn" },
  { name: "Covered", min: 70, tone: "sig" },
  { name: "Bulletproof", min: 90, tone: "ok" },
];

export function tierFor(score: number): Tier {
  return [...TIERS].reverse().find((t) => score >= t.min) ?? TIERS[0];
}

/** How many highest-impact fixes it takes to reach the next tier. */
function stepsToNextTier(items: ChecklistItemDTO[], score: number): { tier: Tier; steps: number } | null {
  const current = tierFor(score);
  const next = TIERS[TIERS.indexOf(current) + 1];
  if (!next) return null;
  const statuses = items.map((i) => i.status);
  const order = items
    .map((i, idx) => ({ idx, gain: i.status === "MISSING" || i.status === "EXPIRED" ? 2 : i.status === "EXPIRING_SOON" || i.status === "PENDING" ? 1 : 0 }))
    .filter((x) => x.gain > 0)
    .sort((a, b) => b.gain - a.gain);
  let steps = 0;
  for (const o of order) {
    statuses[o.idx] = "COMPLIANT";
    steps++;
    if (scoreFor(statuses) >= next.min) return { tier: next, steps };
  }
  return { tier: next, steps: Math.max(1, steps) };
}

export function ScoreOrb({ score, items }: { score: number; items: ChecklistItemDTO[] }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const value = useCountUp(score, { active: inView, duration: 1500 });
  const tier = tierFor(score);
  const next = useMemo(() => stepsToNextTier(items, score), [items, score]);
  const r = 46;
  const c = 2 * Math.PI * r;

  return (
    <div ref={ref} className={`orb orb--${tier.tone}`}>
      <div className="orb__ring">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <defs>
            <linearGradient id="orb-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--orb-a)" />
              <stop offset="1" stopColor="var(--orb-b)" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="56" className="orb__ticks" />
          <circle cx="60" cy="60" r={r} className="orb__track" />
          <circle
            cx="60"
            cy="60"
            r={r}
            className="orb__arc"
            strokeDasharray={c}
            strokeDashoffset={c - (c * Math.min(100, value)) / 100}
            transform="rotate(-90 60 60)"
          />
        </svg>
        <div className="orb__core">
          <span className="orb__value">{Math.round(value)}</span>
          <span className="orb__label mono">/ 100</span>
        </div>
        <span className="orb__glow" aria-hidden="true" />
      </div>
      <div className="orb__meta">
        <span className="eyebrow eyebrow--plain">Protection level</span>
        <strong className="orb__tier">{tier.name}</strong>
        <div className="orb__tiers" aria-hidden="true">
          {TIERS.map((t) => (
            <span key={t.name} className={score >= t.min ? "is-on" : ""} data-tone={t.tone} />
          ))}
        </div>
        <p className="orb__next">
          {next ? (
            <>
              <b>{next.steps}</b> {next.steps === 1 ? "fix" : "fixes"} away from <b>{next.tier.name}</b>
            </>
          ) : (
            <>Top tier. Keep the vault current to stay here.</>
          )}
        </p>
      </div>
    </div>
  );
}

/* ─── Next best action ────────────────────────────────────────────────────── */

export function hostOf(url: string | null | undefined): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

export function pickNextAction(items: ChecklistItemDTO[]): ChecklistItemDTO | null {
  const gaps = items
    .filter((i) => i.status === "EXPIRED" || i.status === "MISSING")
    .sort((a, b) => (b.rule.penaltyAmount ?? 0) - (a.rule.penaltyAmount ?? 0) || (a.status === "EXPIRED" ? -1 : 1));
  if (gaps[0]) return gaps[0];
  const soon = items
    .filter((i) => i.status === "EXPIRING_SOON" && i.documents[0]?.expiryDate)
    .sort((a, b) => daysUntil(a.documents[0].expiryDate!) - daysUntil(b.documents[0].expiryDate!));
  if (soon[0]) return soon[0];
  return items.find((i) => i.status === "PENDING") ?? null;
}

export function NextAction({
  item,
  onMarkApplied,
  onUpload,
  busy,
}: {
  item: ChecklistItemDTO | null;
  onMarkApplied: (item: ChecklistItemDTO) => void;
  onUpload: (itemId: string) => void;
  busy: boolean;
}) {
  if (!item) {
    return (
      <div className="nba nba--clear">
        <span className="nba__icon">
          <Icon name="trophy" size={22} />
        </span>
        <div>
          <span className="eyebrow eyebrow--plain">Next best action</span>
          <h3>Nothing urgent. You&apos;re clear.</h3>
          <p>Every requirement is covered or in progress. We&apos;ll ping you before anything lapses.</p>
        </div>
      </div>
    );
  }
  const doc = item.documents[0];
  const days = doc?.expiryDate ? daysUntil(doc.expiryDate) : null;
  const host = hostOf(item.rule.officialPortal);
  const verb = item.status === "EXPIRED" || item.status === "EXPIRING_SOON" ? "Renew" : item.status === "PENDING" ? "Finish" : "Apply for";

  return (
    <div className={`nba nba--${item.status === "PENDING" ? "sig" : item.status === "EXPIRING_SOON" ? "warn" : "bad"}`}>
      <div className="nba__pulse" aria-hidden="true" />
      <div className="nba__head">
        <span className="eyebrow eyebrow--plain">Next best action</span>
        <span className="pill pill--outline">
          {JURISDICTION_LABELS[item.rule.jurisdictionLevel]} · {STATUS_LABELS[item.status]}
        </span>
      </div>
      <h3 className="nba__title">
        {verb} <em>{item.rule.name}</em>
      </h3>
      <p className="nba__why">{item.rule.whyNeeded}</p>
      <div className="nba__facts">
        {item.rule.penaltyAmount ? (
          <span>
            <Icon name="scale" size={14} /> Risk <b className="is-bad">up to {formatUsd(item.rule.penaltyAmount)}</b>
          </span>
        ) : null}
        {item.rule.estimatedCost && (
          <span>
            <Icon name="dollar" size={14} /> Cost <b>{item.rule.estimatedCost}</b>
          </span>
        )}
        {days !== null && (
          <span>
            <Icon name="clock" size={14} /> {days < 0 ? <b className="is-bad">{Math.abs(days)} days overdue</b> : <b>due {formatDate(doc!.expiryDate!)}</b>}
          </span>
        )}
      </div>
      <div className="nba__actions">
        {item.rule.officialPortal && (
          <a href={item.rule.officialPortal} target="_blank" rel="noopener noreferrer" className="btn btn--sig btn--lg nba__go">
            Go to {host || "official site"} <Icon name="arrow-up-right" size={16} className="icon--lift" />
          </a>
        )}
        {item.status !== "PENDING" && (
          <button className="btn btn--line btn--lg" onClick={() => onMarkApplied(item)} disabled={busy}>
            {busy ? <Icon name="loader" size={15} className="spin" /> : <Icon name="check" size={15} />} I&apos;ve applied
          </button>
        )}
        <button className="btn btn--ghost btn--lg" onClick={() => onUpload(item.id)}>
          <Icon name="upload" size={15} /> Upload proof
        </button>
      </div>
      {host && (
        <p className="nba__gov">
          <Icon name="shield-check" size={13} /> Opens the official agency site in a new tab. Legitize never files on your behalf.
        </p>
      )}
    </div>
  );
}

/* ─── Achievements ────────────────────────────────────────────────────────── */

interface Badge {
  key: string;
  icon: IconName;
  label: string;
  hint: string;
  earned: boolean;
}

export function Achievements({ items, docCount, score }: { items: ChecklistItemDTO[]; docCount: number; score: number }) {
  const statuses = items.map((i) => i.status);
  const ok = (s: ChecklistStatus) => s === "COMPLIANT" || s === "NOT_REQUIRED";
  const badges: Badge[] = [
    { key: "open", icon: "folder", label: "File opened", hint: "Created your business file", earned: true },
    { key: "seal", icon: "lock", label: "First seal", hint: "Deposit a document in the vault", earned: docCount > 0 },
    {
      key: "federal",
      icon: "landmark",
      label: "Federal clean",
      hint: "Every federal item covered",
      earned: items.filter((i) => i.rule.jurisdictionLevel === "FEDERAL").every((i) => ok(i.status)),
    },
    { key: "noexp", icon: "flame", label: "Nothing expired", hint: "No expired permits", earned: !statuses.includes("EXPIRED") },
    {
      key: "zero",
      icon: "scale",
      label: "Zero exposure",
      hint: "No missing or expired penalties",
      earned: !statuses.some((s) => s === "MISSING" || s === "EXPIRED"),
    },
    { key: "bullet", icon: "trophy", label: "Bulletproof", hint: "Score of 90 or more", earned: score >= 90 },
  ];
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className="badges">
      <div className="badges__head">
        <span className="eyebrow eyebrow--plain">Milestones</span>
        <span className="mono badges__count">
          {earned}/{badges.length}
        </span>
      </div>
      <div className="badges__row">
        {badges.map((b, i) => (
          <div key={b.key} className={`badge-tile${b.earned ? " is-earned" : ""}`} style={{ "--i": i } as CSSProperties} title={b.hint}>
            <span className="badge-tile__icon">
              <Icon name={b.icon} size={18} />
            </span>
            <span className="badge-tile__label">{b.label}</span>
            <span className="badge-tile__hint">{b.hint}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Live countdown ──────────────────────────────────────────────────────── */

/** Re-renders every second after mount; returns null on the server. */
export function useNow(intervalMs = 1000): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** Expiry dates are stored at 12:00 UTC; count down to the end of that calendar day locally. */
export function endOfDay(iso: string): number {
  const d = new Date(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).getTime();
}

export function splitDuration(ms: number) {
  const v = Math.abs(ms);
  return {
    d: Math.floor(v / 86_400_000),
    h: Math.floor((v % 86_400_000) / 3_600_000),
    m: Math.floor((v % 3_600_000) / 60_000),
    s: Math.floor((v % 60_000) / 1000),
    past: ms < 0,
  };
}
