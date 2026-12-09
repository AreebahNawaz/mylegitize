"use client";

import Link from "next/link";
import { useEffect, useRef, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { Magnetic, ScrollWords, useScrollFrac } from "@/components/cinema/fx";

/* ═══════════════════════════════════════════════════════════════════════════
   Privacy manifesto
═══════════════════════════════════════════════════════════════════════════ */

const NEVERS = [
  { t: "Feed your documents to AI", d: "No model — ours or anyone else's — reads, summarises or trains on your files or data." },
  { t: "Sell, rent or share your data", d: "No data brokers, no partners, no 'anonymised' resale. Your business is not our product." },
  { t: "Track you around the web", d: "No ad pixels, no third-party analytics, no session replay. Fonts are self-hosted." },
  { t: "Read what's in your vault", d: "Files are encrypted on your device. Without your passphrase, the ciphertext is noise to us." },
  { t: "Keep anything after you leave", d: "Export everything in one click. Delete your account and every record and file is erased." },
];

export function Manifesto() {
  return (
    <section className="manifesto" id="privacy">
      <div className="container">
        <span className="eyebrow">Privacy, not as a feature — as the architecture</span>
        <ScrollWords
          className="manifesto__text"
          text="Your licenses say who you are, where you operate and what you are allowed to do. That is *nobody's *business *but *yours. Legitize encrypts every document in your browser, never lets AI near your data, never sells it, never shares it and never loads a single third-party tracker."
        />
        <div className="nevers">
          {NEVERS.map((n, i) => (
            <NeverRow key={n.t} index={i} title={n.t} desc={n.d} />
          ))}
        </div>
      </div>
    </section>
  );
}

function NeverRow({ title, desc, index }: { title: string; desc: string; index: number }) {
  const ref = useScrollFrac<HTMLDivElement>((frac, el) => {
    el.classList.toggle("is-struck", frac > 0.32);
  });
  return (
    <div ref={ref} className="never" style={{ "--i": index } as CSSProperties}>
      <span className="never__n mono">{String(index + 1).padStart(2, "0")}</span>
      <div className="never__main">
        <h3>
          <span className="never__strike">{title}</span>
        </h3>
        <p>{desc}</p>
      </div>
      <span className="never__stamp stamp">Never</span>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Official portals — horizontal pinned rail
═══════════════════════════════════════════════════════════════════════════ */

const PORTALS = [
  { agency: "Internal Revenue Service", level: "Federal", url: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online", task: "Apply for your EIN online — free, in one session." },
  { agency: "Texas Comptroller", level: "State", url: "https://comptroller.texas.gov/taxes/permit/", task: "Register for a sales and use tax permit." },
  { agency: "Texas Alcoholic Beverage Commission", level: "State", url: "https://www.tabc.texas.gov/", task: "Apply for or renew alcohol permits." },
  { agency: "U.S. Food & Drug Administration", level: "Federal", url: "https://www.fda.gov/food/guidance-regulation-food-and-dietary-supplements/registration-food-facilities-and-other-submissions", task: "Register a food facility (renewed every even year)." },
  { agency: "Bureau of ATF", level: "Federal", url: "https://www.atf.gov/firearms/apply-license", task: "Apply for a Federal Firearms License." },
  { agency: "U.S. Customs & Border Protection", level: "Federal", url: "https://www.cbp.gov/trade/programs-administration/entry-summary/importer-id-input-record", task: "File your importer identity record." },
  { agency: "FMCSA", level: "Federal", url: "https://www.fmcsa.dot.gov/registration", task: "Get a USDOT number for commercial vehicles." },
  { agency: "U.S. Small Business Administration", level: "Federal", url: "https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits", task: "Find state and local licensing offices." },
];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function PortalsRail() {
  const trackRef = useRef<HTMLDivElement>(null);
  const ref = useScrollFrac<HTMLElement>((frac) => {
    const track = trackRef.current;
    if (!track) return;
    const max = Math.max(0, track.scrollWidth - window.innerWidth + 48);
    track.style.transform = `translate3d(${(-frac * max).toFixed(1)}px,0,0)`;
  }, "pinned");

  return (
    <section ref={ref} className="rail" id="portals" aria-label="Official government portals">
      <div className="rail__stage">
        <div className="container rail__head">
          <span className="eyebrow">Straight to the source</span>
          <h2 className="display">
            We point. <em>You apply where it counts.</em>
          </h2>
          <p>Every missing item links to the official agency page — no middlemen, no markup, no forms filled on your behalf.</p>
        </div>
        <div ref={trackRef} className="rail__track">
          {PORTALS.map((p, i) => (
            <a
              key={p.agency}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="portal-card"
              data-cursor="Visit"
              style={{ "--i": i } as CSSProperties}
            >
              <span className="portal-card__top">
                <span className="portal-card__level mono">{p.level}</span>
                <span className="portal-card__gov">
                  <Icon name="shield-check" size={13} /> Official site
                </span>
              </span>
              <span className="portal-card__agency">{p.agency}</span>
              <span className="portal-card__task">{p.task}</span>
              <span className="portal-card__host mono">
                {hostOf(p.url)} <Icon name="arrow-up-right" size={15} />
              </span>
              <span className="portal-card__ros" aria-hidden="true">
                <Rosette seed={p.agency} size={190} rings={2} strokeWidth={0.6} />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Vault carousel — a 3D ring of sealed certificates
═══════════════════════════════════════════════════════════════════════════ */

const CERTS = [
  { t: "EIN Confirmation", a: "IRS", s: "ok", l: "No expiry" },
  { t: "Food Establishment Permit", a: "Austin Public Health", s: "ok", l: "140 days" },
  { t: "Mixed Beverage Permit", a: "TABC", s: "bad", l: "Expired" },
  { t: "Sales & Use Tax Permit", a: "Texas Comptroller", s: "ok", l: "No expiry" },
  { t: "Franchise Tax Report", a: "Texas Comptroller", s: "warn", l: "22 days" },
  { t: "Certificate of Occupancy", a: "City of Austin", s: "ok", l: "Valid" },
  { t: "USDOT Registration", a: "FMCSA", s: "warn", l: "18 days" },
  { t: "Seller's Permit", a: "CDTFA", s: "ok", l: "Valid" },
];

export function VaultCarousel() {
  const ringRef = useRef<HTMLDivElement>(null);
  const state = useRef({ rot: 0, vel: 0.12, drag: false, lastX: 0, hover: false, scroll: 0 });

  const ref = useScrollFrac<HTMLDivElement>((frac) => {
    state.current.scroll = frac * 160;
  });

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const loop = () => {
      const s = state.current;
      if (!s.drag) {
        const base = s.hover || reduce ? 0 : 0.12;
        s.vel += (base - s.vel) * 0.03;
        s.rot += s.vel;
      }
      ring.style.transform = `rotateX(-8deg) rotateY(${(s.rot + s.scroll).toFixed(2)}deg)`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      ref={ref}
      className="carousel"
      data-cursor="Drag"
      onPointerDown={(e) => {
        state.current.drag = true;
        state.current.lastX = e.clientX;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const s = state.current;
        if (!s.drag) return;
        const dx = e.clientX - s.lastX;
        s.lastX = e.clientX;
        s.rot += dx * 0.35;
        s.vel = dx * 0.35;
      }}
      onPointerUp={() => {
        state.current.drag = false;
      }}
      onPointerCancel={() => {
        state.current.drag = false;
      }}
      onMouseEnter={() => {
        state.current.hover = true;
      }}
      onMouseLeave={() => {
        state.current.hover = false;
        state.current.drag = false;
      }}
    >
      <div className="carousel__floor" aria-hidden="true" />
      <div ref={ringRef} className="carousel__ring">
        {CERTS.map((c, i) => (
          <div key={c.t} className={`ccard ccard--${c.s}`} style={{ "--a": `${(i / CERTS.length) * 360}deg` } as CSSProperties}>
            <span className="ccard__ros" aria-hidden="true">
              <Rosette seed={c.t} size={150} rings={2} strokeWidth={0.6} />
            </span>
            <span className="ccard__auth mono">{c.a}</span>
            <span className="ccard__title">{c.t}</span>
            <span className="ccard__foot">
              <span className="ccard__lock">
                <Icon name="lock" size={12} /> sealed
              </span>
              <span className="ccard__state mono">{c.l}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Final call to action
═══════════════════════════════════════════════════════════════════════════ */

export function FinalCta() {
  const ref = useScrollFrac<HTMLElement>((frac, el) => {
    el.style.setProperty("--s", frac.toFixed(4));
  });
  return (
    <section ref={ref} className="finale">
      <div className="finale__marquee" aria-hidden="true">
        <div>
          {Array.from({ length: 2 }).map((_, k) => (
            <span key={k}>
              COMPLIANT ✦ SEALED ✦ ON TIME ✦ PRIVATE ✦ NO AI ✦ NO TRACKERS ✦ OFFICIAL PORTALS ✦&nbsp;
            </span>
          ))}
        </div>
      </div>
      <div className="container finale__inner">
        <h2 className="finale__title">
          <span>Get</span> <span>legit.</span>
        </h2>
        <p>Your full checklist in two minutes. Free to start. Yours alone, forever.</p>
        <div className="finale__actions">
          <Magnetic strength={0.45}>
            <Link href="/register" className="btn btn--sig btn--lg finale__btn">
              Open my file <Icon name="arrow-right" size={18} className="icon--nudge" />
            </Link>
          </Magnetic>
          <Link href="/login?demo=1" className="btn btn--line btn--lg">
            Explore the demo
          </Link>
        </div>
      </div>
    </section>
  );
}
