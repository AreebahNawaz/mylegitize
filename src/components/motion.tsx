"use client";

import {
  createElement,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";

/* ─── Reduced motion ─────────────────────────────────────────────────────── */

export function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/* ─── Scroll reveal ──────────────────────────────────────────────────────── */

let sharedObserver: IntersectionObserver | null = null;
const callbacks = new WeakMap<Element, () => void>();

function observe(el: Element, onEnter: () => void): () => void {
  if (typeof IntersectionObserver === "undefined") {
    onEnter();
    return () => {};
  }
  if (!sharedObserver) {
    sharedObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          callbacks.get(entry.target)?.();
          callbacks.delete(entry.target);
          sharedObserver?.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
  }
  callbacks.set(el, onEnter);
  sharedObserver.observe(el);
  return () => {
    callbacks.delete(el);
    sharedObserver?.unobserve(el);
  };
}

export interface RevealProps {
  as?: ElementType;
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** Stagger index — each step adds 70 ms of delay. */
  index?: number;
  id?: string;
}

/** Fades/slides its children in the first time they scroll into view. */
export function Reveal({ as = "div", children, className, style, index = 0, id }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      setShown(true);
      return;
    }
    return observe(el, () => setShown(true));
  }, []);

  return createElement(
    as,
    {
      ref,
      id,
      className: `reveal${shown ? " is-in" : ""}${className ? ` ${className}` : ""}`,
      style: { ...style, "--i": index } as CSSProperties,
    },
    children,
  );
}

/** Returns true once the referenced element has entered the viewport. */
export function useInView<T extends Element>(): [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observe(el, () => setInView(true));
  }, []);
  return [ref, inView];
}

/* ─── Count-up numbers ───────────────────────────────────────────────────── */

const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/** Animates from the previous value to `target` whenever `target` changes (and `active` is true). */
export function useCountUp(target: number, { duration = 1100, active = true }: { duration?: number; active?: boolean } = {}) {
  const [value, setValue] = useState(0);
  const fromRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    if (prefersReducedMotion()) {
      fromRef.current = target;
      setValue(target);
      return;
    }
    const from = fromRef.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const v = from + (target - from) * easeOutExpo(t);
      setValue(v);
      if (t < 1) raf = requestAnimationFrame(tick);
      else fromRef.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      fromRef.current = target;
    };
  }, [target, duration, active]);

  return value;
}

const FORMATS = {
  number: (n: number) => Math.round(n).toLocaleString("en-US"),
  usd: (n: number) => `$${Math.round(n).toLocaleString("en-US")}`,
  percent: (n: number) => `${Math.round(n)}%`,
} as const;

/** Number that counts up when scrolled into view. `format` is a preset name so it can be used from Server Components. */
export function CountUp({
  value,
  format = "number",
  duration,
  className,
}: {
  value: number;
  format?: keyof typeof FORMATS;
  duration?: number;
  className?: string;
}) {
  const [ref, inView] = useInView<HTMLSpanElement>();
  const v = useCountUp(value, { duration, active: inView });
  return (
    <span ref={ref} className={className}>
      {FORMATS[format](inView ? v : 0)}
    </span>
  );
}

/* ─── Pointer effects ────────────────────────────────────────────────────── */

/** Sets --mx / --my (px) on the element for cursor-following spotlights. */
export function trackPointer(e: ReactPointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  el.style.setProperty("--my", `${e.clientY - rect.top}px`);
}

/** 3D tilt: sets --rx / --ry (deg) and --px / --py (0..1) on the element. */
export function useTilt(max = 8) {
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === "touch") return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    el.style.setProperty("--rx", `${((0.5 - py) * max).toFixed(2)}deg`);
    el.style.setProperty("--ry", `${((px - 0.5) * max).toFixed(2)}deg`);
    el.style.setProperty("--px", px.toFixed(3));
    el.style.setProperty("--py", py.toFixed(3));
  };
  const onPointerLeave = (e: ReactPointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--px", "0.5");
    el.style.setProperty("--py", "0.5");
  };
  return { onPointerMove, onPointerLeave };
}

/** True after the first client render (avoids hydration mismatches for time-based UI). */
export function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
