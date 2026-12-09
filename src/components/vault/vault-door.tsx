"use client";

import { useMemo, type CSSProperties } from "react";

export type DoorState = "idle" | "checking" | "denied" | "opening";

const BOLTS = 12;

/** Steel vault door with a spinning combination dial, retracting bolts and a brass handle. */
export function VaultDoor({ state, size }: { state: DoorState; size?: number }) {
  const ticks = useMemo(
    () =>
      Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * Math.PI * 2;
        const major = i % 6 === 0;
        const r1 = major ? 37 : 40;
        return {
          x1: 50 + Math.cos(a) * r1,
          y1: 50 + Math.sin(a) * r1,
          x2: 50 + Math.cos(a) * 44,
          y2: 50 + Math.sin(a) * 44,
          major,
        };
      }),
    [],
  );

  const numbers = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
        return { x: 50 + Math.cos(a) * 30, y: 50 + Math.sin(a) * 30 + 2.2, n: i * 10 };
      }),
    [],
  );

  return (
    <div className={`vdoor vdoor--${state}`} style={size ? ({ "--size": `${size}px` } as CSSProperties) : undefined} aria-hidden="true">
      <div className="vdoor__frame">
        <div className="vdoor__interior">
          <span className="vdoor__glow" />
          <span className="vdoor__shelf" />
          <span className="vdoor__shelf vdoor__shelf--2" />
        </div>
        <div className="vdoor__door">
          <div className="vdoor__bolts">
            {Array.from({ length: BOLTS }, (_, i) => (
              <span key={i} className="vdoor__bolt" style={{ "--a": `${(i / BOLTS) * 360}deg` } as CSSProperties} />
            ))}
          </div>
          <div className="vdoor__ring" />
          <div className="vdoor__ring vdoor__ring--inner" />
          <div className="vdoor__dial">
            <svg viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="46" className="vdoor__dial-face" />
              {ticks.map((t, i) => (
                <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2} strokeWidth={t.major ? 1.1 : 0.5} />
              ))}
              {numbers.map((n) => (
                <text key={n.n} x={n.x} y={n.y} textAnchor="middle">
                  {n.n}
                </text>
              ))}
              <circle cx="50" cy="50" r="17" className="vdoor__dial-hub" />
            </svg>
          </div>
          <div className="vdoor__handle">
            <span />
            <span />
            <span />
            <i />
          </div>
          <span className="vdoor__marker" />
        </div>
        <span className="vdoor__led" />
      </div>
    </div>
  );
}
