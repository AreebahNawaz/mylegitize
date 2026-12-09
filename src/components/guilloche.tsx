"use client";

import { useMemo, type CSSProperties } from "react";

/**
 * Guilloché patterns — the fine interlaced line-work printed on banknotes,
 * passports and licenses. Generated parametrically so every document gets
 * its own deterministic rosette (seeded by its id).
 */

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/** Hypotrochoid path centred on (cx, cy), scaled to fit `radius`. */
function trochoid(cx: number, cy: number, radius: number, R: number, r: number, d: number, steps: number): string {
  const turns = r / gcd(R, r);
  const extent = Math.abs(R - r) + d;
  const k = radius / extent;
  let out = "";
  const n = Math.round(steps * Math.min(turns, 12));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * Math.PI * 2 * turns;
    const x = cx + ((R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t)) * k;
    const y = cy + ((R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t)) * k;
    out += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${out}Z`;
}

export interface RosetteProps {
  seed: string;
  size?: number;
  rings?: number;
  className?: string;
  style?: CSSProperties;
  strokeWidth?: number;
}

/** A circular guilloché rosette. Inherits colour from `currentColor`. */
export function Rosette({ seed, size = 200, rings = 3, className, style, strokeWidth = 0.6 }: RosetteProps) {
  const paths = useMemo(() => {
    const rand = mulberry32(hashString(seed));
    const out: string[] = [];
    const c = 100;
    for (let i = 0; i < rings; i++) {
      const R = 24 + Math.floor(rand() * 18);
      let r = 5 + Math.floor(rand() * 9);
      if (R % r === 0) r += 1;
      const d = r * (0.6 + rand() * 0.9);
      const radius = 96 - i * (58 / Math.max(rings, 1));
      out.push(trochoid(c, c, radius, R, r, d, 64));
    }
    return out;
  }, [seed, rings]);

  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          vectorEffect="non-scaling-stroke"
          opacity={1 - i * 0.18}
        />
      ))}
    </svg>
  );
}

export interface WaveBandProps {
  width?: number;
  height?: number;
  lines?: number;
  seed?: string;
  className?: string;
  style?: CSSProperties;
}

/** Horizontal interlaced sine band, used along certificate edges. */
export function WaveBand({ width = 400, height = 28, lines = 7, seed = "band", className, style }: WaveBandProps) {
  const paths = useMemo(() => {
    const rand = mulberry32(hashString(seed));
    const freq = 0.045 + rand() * 0.03;
    const amp = height * 0.32;
    const out: string[] = [];
    for (let l = 0; l < lines; l++) {
      const phase = (l / lines) * Math.PI * 2;
      let d = "";
      for (let x = 0; x <= width; x += 4) {
        const y = height / 2 + Math.sin(x * freq + phase) * amp * Math.cos(x * freq * 0.21 + l * 0.4);
        d += `${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`;
      }
      out.push(d);
    }
    return out;
  }, [width, height, lines, seed]);

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={className}
      style={style}
      aria-hidden="true"
      focusable="false"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={0.5} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
