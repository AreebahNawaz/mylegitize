"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;

/* ─── Scroll progress of an element (0 → 1 while it passes the viewport) ── */

/**
 * Calls `onFrame(frac)` every animation frame while the element is near the
 * viewport. `mode: "through"` = 0 when its top hits the bottom of the
 * viewport, 1 when its bottom leaves the top. `mode: "pinned"` = 0..1 across
 * the element's own scrollable height (for sticky sections).
 */
export function useScrollFrac<T extends HTMLElement>(onFrame: (frac: number, el: T) => void, mode: "through" | "pinned" = "through") {
  const ref = useRef<T>(null);
  const cb = useRef(onFrame);
  useEffect(() => {
    cb.current = onFrame;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    let visible = false;
    const tick = () => {
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const frac =
        mode === "pinned"
          ? Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - vh)))
          : Math.max(0, Math.min(1, (vh - r.top) / (vh + r.height)));
      cb.current(frac, el);
      if (visible) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        cancelAnimationFrame(raf);
        if (visible) raf = requestAnimationFrame(tick);
        else tick();
      },
      { rootMargin: "120px 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [mode]);
  return ref;
}

/* ─── Magnetic hover ─────────────────────────────────────────────────────── */

export function Magnetic({ children, strength = 0.35 }: { children: ReactNode; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span
      ref={ref}
      className="magnetic"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduced()) return;
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * strength;
        const y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={() => {
        if (ref.current) ref.current.style.transform = "";
      }}
    >
      {children}
    </span>
  );
}

/* ─── Cursor ring (fine pointers only, native cursor stays visible) ───────── */

export function CursorRing() {
  const ring = useRef<HTMLDivElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (!window.matchMedia?.("(pointer: fine)").matches || reduced()) return;
    setEnabled(true);
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const el = ring.current;
    if (!el) return;
    let x = -100;
    let y = -100;
    let tx = -100;
    let ty = -100;
    let raf = 0;
    const move = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      const t = e.target as HTMLElement | null;
      const hot = t?.closest?.("a, button, [role=switch], [data-cursor]");
      el.classList.toggle("is-hot", !!hot);
      const label = (t?.closest?.("[data-cursor]") as HTMLElement | null)?.dataset.cursor ?? "";
      el.dataset.label = label;
    };
    const loop = () => {
      x += (tx - x) * 0.2;
      y += (ty - y) * 0.2;
      el.style.transform = `translate(${x}px, ${y}px)`;
      raf = requestAnimationFrame(loop);
    };
    window.addEventListener("pointermove", move, { passive: true });
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [enabled]);

  if (!enabled) return null;
  return <div ref={ring} className="cursor-ring" aria-hidden="true" />;
}

/* ─── Words that light up as you scroll ──────────────────────────────────── */

export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const words = text.split(" ");
  const spans = useRef<(HTMLSpanElement | null)[]>([]);
  const ref = useScrollFrac<HTMLParagraphElement>((frac) => {
    // light words between 15% and 70% of the pass
    const k = Math.max(0, Math.min(1, (frac - 0.15) / 0.5)) * words.length;
    spans.current.forEach((s, i) => {
      if (!s) return;
      const v = Math.max(0, Math.min(1, k - i));
      s.style.setProperty("--lit", v.toFixed(2));
    });
  });
  return (
    <p ref={ref} className={`scroll-words${className ? ` ${className}` : ""}`}>
      {words.map((w, i) => (
        <span
          key={i}
          ref={(el) => {
            spans.current[i] = el;
          }}
          className={w.startsWith("*") ? "is-key" : ""}
        >
          {w.replace(/^\*/, "")}{" "}
        </span>
      ))}
    </p>
  );
}

/* ─── Parallax / scrub helpers ───────────────────────────────────────────── */

/** Sets --s (0..1 pass progress) on the element so CSS can animate with it. */
export function Scrub({ children, className, style, id }: { children: ReactNode; className?: string; style?: CSSProperties; id?: string }) {
  const ref = useScrollFrac<HTMLDivElement>((frac, el) => {
    el.style.setProperty("--s", frac.toFixed(4));
  });
  return (
    <div ref={ref} id={id} className={className} style={style}>
      {children}
    </div>
  );
}
