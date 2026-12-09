"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Logo } from "@/components/brand";
import { Icon, type IconName } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { prefersReducedMotion } from "@/components/motion";

const FEED: { icon: IconName; tone: "bad" | "warn" | "ok" | "sig"; title: string; meta: string }[] = [
  { icon: "alert", tone: "bad", title: "TABC permit expired", meta: "Austin Eats LLC · 9 days ago" },
  { icon: "clock", tone: "warn", title: "Franchise tax report due", meta: "Austin Eats LLC · in 22 days" },
  { icon: "lock", tone: "sig", title: "Food permit sealed in vault", meta: "AES-256-GCM · 1.2 MB" },
  { icon: "circle-check", tone: "ok", title: "Sales tax permit verified", meta: "Texas Comptroller" },
  { icon: "bell", tone: "sig", title: "Rule change: TABC fees", meta: "Action needed before year-end" },
  { icon: "file-check", tone: "ok", title: "EIN letter on file", meta: "Internal Revenue Service" },
];

function Feed() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t = setInterval(() => setTick((n) => n + 1), 2600);
    return () => clearInterval(t);
  }, []);

  const visible = Array.from({ length: 4 }, (_, i) => FEED[(tick + i) % FEED.length]);
  return (
    <div className="auth-feed" aria-hidden="true">
      {visible.map((f, i) => (
        <div key={`${tick + i}`} className="auth-feed__item" style={{ "--d": i } as CSSProperties}>
          <span className={`auth-feed__icon auth-feed__icon--${f.tone}`}>
            <Icon name={f.icon} size={15} />
          </span>
          <div>
            <strong>{f.title}</strong>
            <span>{f.meta}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuthShell({
  title,
  subtitle,
  children,
  aside,
}: {
  title: ReactNode;
  subtitle: ReactNode;
  children: ReactNode;
  aside: { heading: ReactNode; points: string[] };
}) {
  return (
    <div className="auth">
      <main id="main" className="auth__main">
        <div className="auth__top">
          <Logo />
        </div>
        <div className="auth__form-wrap">
          <div className="auth__form enter">
            <h1 className="auth__title display">{title}</h1>
            <p className="auth__subtitle">{subtitle}</p>
            {children}
          </div>
        </div>
        <div className="auth__bottom">
          <Icon name="shield-check" size={14} /> Encrypted · Never sold · Not legal advice
        </div>
      </main>
      <aside className="auth__aside">
        <div className="auth__ros" aria-hidden="true">
          <Rosette seed="auth-aside" size={760} rings={5} strokeWidth={0.45} />
        </div>
        <div className="auth__aside-inner">
          <h2 className="display">{aside.heading}</h2>
          <ul className="auth__points">
            {aside.points.map((p) => (
              <li key={p}>
                <Icon name="check" size={14} /> {p}
              </li>
            ))}
          </ul>
          <Feed />
        </div>
      </aside>
    </div>
  );
}

/** Password strength 0–4 with label. */
export function passwordStrength(pw: string): { score: number; label: string } {
  if (!pw) return { score: 0, label: "" };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  else if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 0.5;
  const s = Math.min(4, Math.floor(score));
  return { score: pw.length < 8 ? 1 : Math.max(1, s), label: ["", "Too weak", "Fair", "Good", "Strong"][pw.length < 8 ? 1 : Math.max(1, s)] };
}
