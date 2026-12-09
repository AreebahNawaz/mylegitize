/**
 * Tiny Canvas 2D particle engine.
 *
 * Every "shape" is a list of target points (normalised, roughly -1..1) plus a
 * palette index per point. The field morphs between two shapes according to a
 * scroll-driven progress value, with springy motion, ambient drift and
 * pointer repulsion. No dependencies, no network, no data leaves the page.
 */

export interface Shape {
  x: Float32Array;
  y: Float32Array;
  c: Uint8Array;
  /** Slowly rotate this shape (radians per frame). */
  spin?: number;
}

export const PALETTE = [
  "#f3f0e9", // 0 bone
  "#ff6a2b", // 1 signal
  "#3df5a7", // 2 ok
  "#ff4762", // 3 bad
  "#ffc23d", // 4 warn
  "#5b5852", // 5 dim
];

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ─── Shape builders ─────────────────────────────────────────────────────── */

/** Draw with fill colours rgb(i*40+20, 0, 0) to encode palette index i. */
export function sampleDrawing(n: number, draw: (ctx: CanvasRenderingContext2D, size: number) => void, seed = 1): Shape {
  const size = 360;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const out: Shape = { x: new Float32Array(n), y: new Float32Array(n), c: new Uint8Array(n) };
  if (!ctx) return out;
  draw(ctx, size);
  const data = ctx.getImageData(0, 0, size, size).data;
  const hits: number[] = [];
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const k = (y * size + x) * 4;
      if (data[k + 3] > 200) hits.push(x, y, Math.max(0, Math.min(5, Math.round((data[k] - 20) / 40))));
    }
  }
  const rand = mulberry(seed);
  const count = hits.length / 3;
  for (let i = 0; i < n; i++) {
    if (count === 0) {
      out.x[i] = (rand() - 0.5) * 2;
      out.y[i] = (rand() - 0.5) * 2;
      continue;
    }
    const j = Math.floor(rand() * count) * 3;
    out.x[i] = ((hits[j] + rand() * 2) / size - 0.5) * 2;
    out.y[i] = ((hits[j + 1] + rand() * 2) / size - 0.5) * 2;
    out.c[i] = hits[j + 2];
  }
  return out;
}

export const paint = (i: number) => `rgb(${i * 40 + 20},0,0)`;

export function galaxy(n: number): Shape {
  const rand = mulberry(7);
  const s: Shape = { x: new Float32Array(n), y: new Float32Array(n), c: new Uint8Array(n), spin: 0.0012 };
  for (let i = 0; i < n; i++) {
    const arm = i % 3;
    const r = Math.pow(rand(), 0.6) * 1.05;
    const a = arm * ((Math.PI * 2) / 3) + r * 3.4 + (rand() - 0.5) * (0.55 - r * 0.25);
    const spread = (rand() - 0.5) * 0.12 * (1 - r * 0.4);
    s.x[i] = Math.cos(a) * r + spread;
    s.y[i] = Math.sin(a) * r * 0.62 + spread;
    s.c[i] = rand() < 0.1 ? 1 : rand() < 0.25 ? 5 : 0;
  }
  return s;
}

export function storm(n: number): Shape {
  const rand = mulberry(11);
  const s: Shape = { x: new Float32Array(n), y: new Float32Array(n), c: new Uint8Array(n), spin: 0.0004 };
  for (let i = 0; i < n; i++) {
    s.x[i] = (rand() - 0.5) * 4.2;
    s.y[i] = (rand() - 0.5) * 2.6;
    s.c[i] = rand() < 0.06 ? 1 : rand() < 0.5 ? 5 : 0;
  }
  return s;
}

export function checklistShape(n: number): Shape {
  const rows = [3, 3, 4, 2, 2, 2]; // bad, bad, warn, ok, ok, ok
  return sampleDrawing(n, (ctx, S) => {
    const rowH = S * 0.1;
    const gap = S * 0.045;
    const top = (S - (rows.length * rowH + (rows.length - 1) * gap)) / 2;
    rows.forEach((tone, i) => {
      const y = top + i * (rowH + gap);
      ctx.fillStyle = paint(tone);
      ctx.beginPath();
      ctx.arc(S * 0.16, y + rowH / 2, rowH * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = paint(0);
      ctx.fillRect(S * 0.27, y + rowH * 0.22, S * (0.42 + ((i * 37) % 20) / 100), rowH * 0.24);
      ctx.fillStyle = paint(5);
      ctx.fillRect(S * 0.27, y + rowH * 0.62, S * 0.3, rowH * 0.14);
      ctx.fillStyle = paint(tone);
      ctx.fillRect(S * 0.78, y + rowH * 0.25, S * 0.08, rowH * 0.5);
    });
  }, 21);
}

export function clockShape(n: number): Shape {
  return sampleDrawing(n, (ctx, S) => {
    const c = S / 2;
    ctx.strokeStyle = paint(0);
    ctx.lineWidth = S * 0.035;
    ctx.beginPath();
    ctx.arc(c, c, S * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.strokeStyle = paint(i === 0 ? 1 : 5);
      ctx.lineWidth = S * (i % 3 === 0 ? 0.03 : 0.015);
      ctx.beginPath();
      ctx.moveTo(c + Math.cos(a) * S * 0.3, c + Math.sin(a) * S * 0.3);
      ctx.lineTo(c + Math.cos(a) * S * 0.35, c + Math.sin(a) * S * 0.35);
      ctx.stroke();
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = paint(1);
    ctx.lineWidth = S * 0.035;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c + S * 0.2, c - S * 0.12);
    ctx.stroke();
    ctx.strokeStyle = paint(0);
    ctx.lineWidth = S * 0.025;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.lineTo(c - S * 0.04, c - S * 0.28);
    ctx.stroke();
    ctx.fillStyle = paint(4);
    ctx.beginPath();
    ctx.arc(c, c, S * 0.035, 0, Math.PI * 2);
    ctx.fill();
  }, 31);
}

export function textShape(n: number, text: string, tone = 0, font = "900 300px Arial Black, Arial, sans-serif"): Shape {
  return sampleDrawing(n, (ctx, S) => {
    ctx.fillStyle = paint(tone);
    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, S / 2, S / 2 + S * 0.02);
  }, 41);
}

export function lockShape(n: number): Shape {
  return sampleDrawing(n, (ctx, S) => {
    const c = S / 2;
    ctx.strokeStyle = paint(4);
    ctx.lineWidth = S * 0.06;
    ctx.beginPath();
    ctx.arc(c, S * 0.42, S * 0.15, Math.PI, 0);
    ctx.lineTo(c + S * 0.15, S * 0.5);
    ctx.moveTo(c - S * 0.15, S * 0.42);
    ctx.lineTo(c - S * 0.15, S * 0.5);
    ctx.stroke();
    ctx.fillStyle = paint(0);
    const w = S * 0.46;
    const h = S * 0.34;
    ctx.fillRect(c - w / 2, S * 0.48, w, h);
    ctx.fillStyle = "rgba(0,0,0,1)";
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(c, S * 0.62, S * 0.04, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(c - S * 0.015, S * 0.62, S * 0.03, S * 0.1);
    ctx.globalCompositeOperation = "source-over";
  }, 51);
}

export function shieldShape(n: number): Shape {
  return sampleDrawing(n, (ctx, S) => {
    const c = S / 2;
    ctx.fillStyle = paint(2);
    ctx.beginPath();
    ctx.moveTo(c, S * 0.1);
    ctx.lineTo(S * 0.82, S * 0.22);
    ctx.bezierCurveTo(S * 0.82, S * 0.6, S * 0.68, S * 0.8, c, S * 0.92);
    ctx.bezierCurveTo(S * 0.32, S * 0.8, S * 0.18, S * 0.6, S * 0.18, S * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = S * 0.06;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(S * 0.36, S * 0.5);
    ctx.lineTo(S * 0.47, S * 0.61);
    ctx.lineTo(S * 0.66, S * 0.4);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
  }, 61);
}

/* ─── Field ──────────────────────────────────────────────────────────────── */

export interface Layout {
  /** centre as a fraction of width / height */
  cx: number;
  cy: number;
  /** scale as a fraction of min(width, height) */
  scale: number;
}

const smooth = (a: number, b: number, t: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

export class ParticleField {
  private ctx: CanvasRenderingContext2D;
  private n: number;
  private x: Float32Array;
  private y: Float32Array;
  private vx: Float32Array;
  private vy: Float32Array;
  private shapes: Shape[] = [];
  private layouts: Layout[] = [];
  private angles: number[] = [];
  private progress = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private px = -9999;
  private py = -9999;
  private raf = 0;
  private running = false;
  private time = 0;
  private reduced: boolean;

  constructor(private canvas: HTMLCanvasElement, n: number) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D unavailable");
    this.ctx = ctx;
    this.n = n;
    this.x = new Float32Array(n);
    this.y = new Float32Array(n);
    this.vx = new Float32Array(n);
    this.vy = new Float32Array(n);
    this.reduced = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    this.resize();
    const rand = mulberry(3);
    for (let i = 0; i < n; i++) {
      this.x[i] = rand() * this.w;
      this.y[i] = rand() * this.h;
    }
  }

  setShapes(shapes: Shape[], layouts: Layout[]) {
    this.shapes = shapes;
    this.layouts = layouts;
    this.angles = shapes.map(() => 0);
  }

  setProgress(p: number) {
    this.progress = Math.max(0, Math.min(this.shapes.length - 1, p));
  }

  setPointer(x: number, y: number) {
    this.px = x;
    this.py = y;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.step();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Per-frame transform for a shape: [cos, sin, scale, centreX, centreY]. */
  private frameXf(shapeIndex: number): [number, number, number, number, number] {
    const l = this.layouts[shapeIndex] ?? { cx: 0.5, cy: 0.5, scale: 0.4 };
    const a = this.angles[shapeIndex] ?? 0;
    return [Math.cos(a), Math.sin(a), Math.min(this.w, this.h) * l.scale, this.w * l.cx, this.h * l.cy];
  }

  private step() {
    const { ctx, n } = this;
    if (this.shapes.length === 0) return;
    this.time += 1;
    this.shapes.forEach((s, i) => {
      if (s.spin && !this.reduced) this.angles[i] += s.spin;
    });

    const p = this.progress;
    const a = Math.floor(p);
    const b = Math.min(this.shapes.length - 1, a + 1);
    const t = smooth(0.2, 0.8, p - a);
    const sa = this.shapes[a];
    const sb = this.shapes[b];

    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = this.reduced ? "rgb(8,8,10)" : "rgba(8,8,10,0.32)";
    ctx.fillRect(0, 0, this.w, this.h);

    const repel = 130;
    const buckets: number[][] = PALETTE.map(() => []);
    const [ca, sna, ka, cxa, cya] = this.frameXf(a);
    const [cb, snb, kb, cxb, cyb] = this.frameXf(b);
    for (let i = 0; i < n; i++) {
      const ax = cxa + (sa.x[i] * ca - sa.y[i] * sna) * ka;
      const ay = cya + (sa.x[i] * sna + sa.y[i] * ca) * ka;
      const bx = cxb + (sb.x[i] * cb - sb.y[i] * snb) * kb;
      const by = cyb + (sb.x[i] * snb + sb.y[i] * cb) * kb;
      // particles travel along a slight arc for a more organic morph
      const arc = Math.sin(t * Math.PI) * ((i % 7) - 3) * 6;
      let tx = ax + (bx - ax) * t + arc;
      let ty = ay + (by - ay) * t - arc;
      if (!this.reduced) {
        tx += Math.sin(this.time * 0.02 + i) * 1.2;
        ty += Math.cos(this.time * 0.017 + i * 1.3) * 1.2;
      }
      const dx = this.x[i] - this.px;
      const dy = this.y[i] - this.py;
      const d2 = dx * dx + dy * dy;
      if (d2 < repel * repel && d2 > 0.01) {
        const f = (1 - Math.sqrt(d2) / repel) * 6;
        this.vx[i] += (dx / Math.sqrt(d2)) * f;
        this.vy[i] += (dy / Math.sqrt(d2)) * f;
      }
      const stiffness = this.reduced ? 1 : 0.055 + (i % 5) * 0.006;
      this.vx[i] = (this.vx[i] + (tx - this.x[i]) * stiffness) * (this.reduced ? 0 : 0.8);
      this.vy[i] = (this.vy[i] + (ty - this.y[i]) * stiffness) * (this.reduced ? 0 : 0.8);
      if (this.reduced) {
        this.x[i] = tx;
        this.y[i] = ty;
      } else {
        this.x[i] += this.vx[i];
        this.y[i] += this.vy[i];
      }
      const c = t < 0.5 ? sa.c[i] : sb.c[i];
      buckets[c].push(i);
    }

    ctx.globalCompositeOperation = "lighter";
    for (let c = 0; c < PALETTE.length; c++) {
      const list = buckets[c];
      if (!list.length) continue;
      ctx.fillStyle = PALETTE[c];
      ctx.globalAlpha = c === 5 ? 0.55 : 0.9;
      for (const i of list) {
        const size = i % 9 === 0 ? 2.4 : 1.5;
        ctx.fillRect(this.x[i], this.y[i], size, size);
      }
    }
    ctx.globalAlpha = 1;
  }
}
