"use client";

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { useCountUp, useInView } from "@/components/motion";
import { Icon, type IconName } from "@/components/icons";

function scoreTone(score: number): "ok" | "warn" | "bad" {
  return score >= 80 ? "ok" : score >= 50 ? "warn" : "bad";
}

/** Circular "notary seal" gauge for the compliance score. */
export function SealGauge({ score, size = 168, label = true }: { score: number; size?: number; label?: boolean }) {
  const [ref, inView] = useInView<HTMLDivElement>();
  const value = useCountUp(score, { active: inView, duration: 1300 });
  const tone = scoreTone(score);

  const r = 40;
  const c = 2 * Math.PI * r;
  const ticks = useMemo(
    () =>
      Array.from({ length: 60 }, (_, i) => {
        const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
        const inner = i % 5 === 0 ? 45.5 : 46.6;
        return {
          x1: 50 + Math.cos(a) * inner,
          y1: 50 + Math.sin(a) * inner,
          x2: 50 + Math.cos(a) * 48.4,
          y2: 50 + Math.sin(a) * 48.4,
          major: i % 5 === 0,
        };
      }),
    [],
  );

  return (
    <div ref={ref} className={`seal seal--${tone}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
        <g className="seal__ticks">
          {ticks.map((t, i) => (
            <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} strokeWidth={t.major ? 0.9 : 0.5} />
          ))}
        </g>
        <circle className="seal__track" cx="50" cy="50" r={r} />
        <circle
          className="seal__arc"
          cx="50"
          cy="50"
          r={r}
          strokeDasharray={c}
          strokeDashoffset={c - (c * Math.max(0, Math.min(100, value))) / 100}
          transform="rotate(-90 50 50)"
        />
        <circle className="seal__inner" cx="50" cy="50" r="33" />
      </svg>
      <div className="seal__center">
        <span className="seal__value display">{Math.round(value)}</span>
        {label && <span className="seal__label mono">score</span>}
      </div>
      <span className="sr-only">Compliance score {score} out of 100</span>
    </div>
  );
}

export function StatTile({
  label,
  value,
  format = (n) => Math.round(n).toLocaleString("en-US"),
  hint,
  tone = "neutral",
  icon,
  index = 0,
  children,
}: {
  label: string;
  value: number;
  format?: (n: number) => string;
  hint?: ReactNode;
  tone?: "neutral" | "ok" | "warn" | "bad" | "sig";
  icon: IconName;
  index?: number;
  children?: ReactNode;
}) {
  const v = useCountUp(value, { active: true });
  return (
    <div className={`stat stat--${tone} enter`} style={{ "--i": index + 1 } as CSSProperties}>
      <div className="stat__head">
        <span className="stat__icon">
          <Icon name={icon} size={16} />
        </span>
        <span className="stat__label">{label}</span>
      </div>
      <div className="stat__value display">{format(v)}</div>
      {hint && <div className="stat__hint">{hint}</div>}
      {children}
    </div>
  );
}
