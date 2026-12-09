"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import {
  ParticleField,
  checklistShape,
  clockShape,
  galaxy,
  lockShape,
  shieldShape,
  storm,
  textShape,
  type Layout,
} from "@/components/cinema/particles";
import { Magnetic } from "@/components/cinema/fx";

/* ─── Live countdown chip (client-only, avoids hydration drift) ─────────── */

function Countdown({ days }: { days: number }) {
  const [now, setNow] = useState<number | null>(null);
  const target = useRef(0);
  useEffect(() => {
    target.current = Date.now() + days * 86_400_000 + 4 * 3_600_000 + 13 * 60_000;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [days]);
  if (now === null) return <span className="mono">{days}d 04h 13m 00s</span>;
  const left = Math.max(0, target.current - now);
  const d = Math.floor(left / 86_400_000);
  const h = Math.floor((left % 86_400_000) / 3_600_000);
  const m = Math.floor((left % 3_600_000) / 60_000);
  const s = Math.floor((left % 60_000) / 1000);
  const pad = (v: number) => String(v).padStart(2, "0");
  return (
    <span className="mono">
      {d}d {pad(h)}h {pad(m)}m <b>{pad(s)}s</b>
    </span>
  );
}

interface Chapter {
  kicker: string;
  title: ReactNode;
  body: string;
  chip: ReactNode;
}

const CHAPTERS: Chapter[] = [
  {
    kicker: "The paper storm",
    title: (
      <>
        Forty agencies. Thousands of rules. <em>One of you.</em>
      </>
    ),
    body: "Federal, state, county and city each want something different — on their own schedule, through their own portal. Nobody hands you the full list.",
    chip: (
      <>
        <Icon name="landmark" size={14} /> Federal · State · County · City
      </>
    ),
  },
  {
    kicker: "Mapped",
    title: (
      <>
        Your exact checklist, <em>in two minutes.</em>
      </>
    ),
    body: "Tell us what you do and where. Every requirement is matched to your business type, structure, city and activities — ranked by urgency.",
    chip: (
      <>
        <span className="dot dot--bad" /> 2 missing <span className="dot dot--warn" /> 1 due <span className="dot dot--ok" /> 3 covered
      </>
    ),
  },
  {
    kicker: "Timed",
    title: (
      <>
        Deadlines that <em>count themselves down.</em>
      </>
    ),
    body: "Upload a permit and its expiry joins a live timeline. Reminders go out 60, 30 and 7 days before anything lapses.",
    chip: (
      <>
        <Icon name="clock" size={14} /> Franchise tax due in <Countdown days={22} />
      </>
    ),
  },
  {
    kicker: "Priced",
    title: (
      <>
        Risk you can read: <em>dollars.</em>
      </>
    ),
    body: "Every gap carries its maximum penalty. See what an inspection would cost today — and exactly which filing makes the number drop fastest.",
    chip: (
      <>
        <Icon name="scale" size={14} /> Exposure <s>$27,000</s> → <b>$0</b>
      </>
    ),
  },
  {
    kicker: "Sealed",
    title: (
      <>
        Encrypted before it <em>leaves your hands.</em>
      </>
    ),
    body: "Each document is locked in your browser with its own AES-256 key. We store ciphertext. Your passphrase never touches our servers.",
    chip: (
      <>
        <Icon name="key" size={14} /> AES-256-GCM · PBKDF2 × 310,000
      </>
    ),
  },
  {
    kicker: "Private",
    title: (
      <>
        No AI. No brokers. <em>No exceptions.</em>
      </>
    ),
    body: "Your files are never read by AI models, never sold, never shared and never tracked. Export everything or erase everything — any time, one click.",
    chip: (
      <>
        <Icon name="shield-check" size={14} /> 0 third-party trackers on this site
      </>
    ),
  },
];

const HEADLINE = ["Stay", "legit."];

export function Cinema() {
  const wrapRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<(HTMLElement | null)[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);
  const [canvasOk, setCanvasOk] = useState(true);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!wrap || !canvas || !stage) return;

    let field: ParticleField;
    const mobile = window.innerWidth < 760;
    try {
      field = new ParticleField(canvas, mobile ? 1700 : 3600);
    } catch {
      setCanvasOk(false);
      return;
    }
    const n = mobile ? 1700 : 3600;
    const shapes = [galaxy(n), storm(n), checklistShape(n), clockShape(n), textShape(n, "$", 1), lockShape(n), shieldShape(n)];

    const layoutsFor = (isMobile: boolean): Layout[] =>
      isMobile
        ? [
            { cx: 0.62, cy: 0.2, scale: 0.42 },
            { cx: 0.5, cy: 0.5, scale: 0.48 },
            { cx: 0.5, cy: 0.3, scale: 0.36 },
            { cx: 0.5, cy: 0.3, scale: 0.34 },
            { cx: 0.5, cy: 0.3, scale: 0.34 },
            { cx: 0.5, cy: 0.3, scale: 0.34 },
            { cx: 0.5, cy: 0.3, scale: 0.34 },
          ]
        : [
            { cx: 0.62, cy: 0.52, scale: 0.6 },
            { cx: 0.5, cy: 0.5, scale: 0.46 },
            { cx: 0.7, cy: 0.52, scale: 0.4 },
            { cx: 0.7, cy: 0.52, scale: 0.38 },
            { cx: 0.7, cy: 0.52, scale: 0.4 },
            { cx: 0.7, cy: 0.5, scale: 0.38 },
            { cx: 0.7, cy: 0.52, scale: 0.4 },
          ];
    field.setShapes(shapes, layoutsFor(mobile));

    let raf = 0;
    let lastActive = -1;
    const total = shapes.length - 1;

    const update = () => {
      const rect = wrap.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const frac = Math.max(0, Math.min(1, -rect.top / span));
      const p = frac * total;
      field.setProgress(p);
      stage.style.setProperty("--p", p.toFixed(3));
      if (barRef.current) barRef.current.style.transform = `scaleX(${frac})`;

      const hero = heroRef.current;
      if (hero) {
        const h = Math.min(1, p * 1.6);
        hero.style.opacity = String(1 - h);
        hero.style.transform = `translateY(${-h * 90}px) scale(${1 - h * 0.06})`;
        hero.style.filter = h > 0.01 ? `blur(${h * 8}px)` : "";
        hero.style.pointerEvents = h > 0.5 ? "none" : "";
      }
      chapterRefs.current.forEach((el, i) => {
        if (!el) return;
        const d = p - (i + 1);
        const o = Math.max(0, 1 - Math.abs(d) * 2.2);
        el.style.opacity = o.toFixed(3);
        el.style.transform = `translateY(${(-d * 70).toFixed(1)}px)`;
        el.style.visibility = o < 0.01 ? "hidden" : "visible";
      });
      const idx = Math.round(p);
      if (idx !== lastActive) {
        lastActive = idx;
        setActive(idx);
      }
      raf = requestAnimationFrame(update);
    };

    const onResize = () => {
      field.resize();
      field.setShapes(shapes, layoutsFor(window.innerWidth < 760));
    };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      field.setPointer(e.clientX - r.left, e.clientY - r.top);
    };
    const onLeave = () => field.setPointer(-9999, -9999);

    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        field.start();
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(update);
      } else {
        field.stop();
        cancelAnimationFrame(raf);
      }
    });
    io.observe(wrap);
    window.addEventListener("resize", onResize);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerleave", onLeave);

    return () => {
      io.disconnect();
      field.stop();
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      stage.removeEventListener("pointermove", onMove);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const jump = (i: number) => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const span = wrap.offsetHeight - window.innerHeight;
    const top = wrap.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + (span * i) / CHAPTERS.length, behavior: "smooth" });
  };

  return (
    <section ref={wrapRef} className="cine" style={{ "--chapters": CHAPTERS.length } as CSSProperties} aria-label="How Legitize works">
      <div ref={stageRef} className={`cine__stage${canvasOk ? "" : " cine__stage--static"}`} data-active={active}>
        <canvas ref={canvasRef} className="cine__canvas" aria-hidden="true" />
        <div className="cine__vignette" aria-hidden="true" />

        <div ref={heroRef} className="cine__hero">
          <div className="container">
            <div className="cine__badge">
              <span className="cine__badge-dot" /> Built for US small businesses · Zero-knowledge vault
            </div>
            <h1 className="cine__title">
              {HEADLINE.map((word, w) => (
                <span key={word} className="cine__word">
                  {word.split("").map((ch, i) => (
                    <span key={i} className="cine__char" style={{ "--d": `${w * 220 + i * 45}ms` } as CSSProperties}>
                      {ch}
                    </span>
                  ))}
                </span>
              ))}
            </h1>
            <p className="cine__sub">
              Every license, permit and renewal your business needs — <em>mapped, sealed and counted down</em> — without
              ever handing your data to anyone.
            </p>
            <div className="cine__cta">
              <Magnetic>
                <Link href="/register" className="btn btn--ink btn--lg cine__btn">
                  Get legit — free <Icon name="arrow-right" size={17} className="icon--nudge" />
                </Link>
              </Magnetic>
              <Link href="/login?demo=1" className="btn btn--line btn--lg">
                <Icon name="sparkle" size={16} /> Try the live demo
              </Link>
            </div>
          </div>
          <button className="cine__cue" onClick={() => jump(1)} aria-label="Scroll to the story">
            <span>Scroll</span>
            <i />
          </button>
        </div>

        {CHAPTERS.map((c, i) => (
          <article
            key={c.kicker}
            ref={(el) => {
              chapterRefs.current[i] = el;
            }}
            className="cine__chapter"
            aria-hidden={active !== i + 1}
          >
            <div className="container">
              <div className="cine__chapter-inner">
                <span className="cine__kicker mono">
                  <b>{String(i + 1).padStart(2, "0")}</b> — {c.kicker}
                </span>
                <h2 className="cine__h2">{c.title}</h2>
                <p className="cine__body">{c.body}</p>
                <div className="cine__chip">{c.chip}</div>
              </div>
            </div>
          </article>
        ))}

        <nav className="cine__hud" aria-label="Story chapters">
          <ol>
            {CHAPTERS.map((c, i) => (
              <li key={c.kicker}>
                <button className={active === i + 1 ? "is-active" : ""} onClick={() => jump(i + 1)}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <em>{c.kicker}</em>
                </button>
              </li>
            ))}
          </ol>
          <span className="cine__bar">
            <span ref={barRef} />
          </span>
        </nav>
      </div>
    </section>
  );
}
