"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  FileCheck, Bell, Lock, AlertTriangle, RefreshCw, ExternalLink,
  ArrowRight, ChevronRight, Check, Shield, Calendar, Building2,
} from "lucide-react";

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("is-visible"); }),
      { threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function FeatureCard({ icon: Icon, title, body, color }: {
  icon: React.ElementType; title: string; body: string; color: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current; if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width  - 0.5) * 10;
    const y = ((e.clientY - rect.top)  / rect.height - 0.5) * -10;
    el.style.transform = `perspective(600px) rotateX(${y}deg) rotateY(${x}deg) translateY(-4px)`;
  }
  function onLeave() {
    if (ref.current) ref.current.style.transform = "";
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r)",
        padding: "1.75rem",
        display: "flex", flexDirection: "column", gap: "1rem",
        position: "relative", overflow: "hidden",
        transition: "border-color 0.25s var(--ease-out), box-shadow 0.25s var(--ease-out), transform 0.18s var(--ease-out)",
        cursor: "default",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-2)";
        (e.currentTarget as HTMLDivElement).style.boxShadow = "0 20px 50px rgba(0,0,0,0.5)";
      }}
    >
      {/* corner glow */}
      <div style={{
        position: "absolute", top: -30, right: -30, width: 120, height: 120,
        background: `${color}18`, borderRadius: "50%", filter: "blur(40px)", pointerEvents: "none",
      }} />
      <div style={{
        width: 42, height: 42,
        background: `${color}10`, border: `1px solid ${color}28`,
        borderRadius: "var(--r-sm)",
        display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>
        <Icon size={19} color={color} strokeWidth={1.75} />
      </div>
      <div>
        <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.5rem", letterSpacing: "-0.01em" }}>{title}</div>
        <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.72 }}>{body}</div>
      </div>
    </div>
  );
}

function Step({ n, title, body, last }: { n: string; title: string; body: string; last?: boolean }) {
  return (
    <div style={{ display: "flex", gap: "1.25rem", alignItems: "flex-start", position: "relative" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{
          width: 36, height: 36, flexShrink: 0,
          background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
          borderRadius: "var(--r-sm)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontWeight: 700, fontSize: "0.75rem", color: "var(--accent)",
          fontFamily: "'DM Mono', monospace", letterSpacing: "0.02em",
        }}>{n}</div>
        {!last && <div style={{ width: 1, flex: 1, minHeight: 32, background: "var(--border-2)", margin: "6px 0" }} />}
      </div>
      <div style={{ paddingTop: 4, paddingBottom: last ? 0 : "1.5rem" }}>
        <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.3125rem", letterSpacing: "-0.01em" }}>{title}</div>
        <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.7 }}>{body}</div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useReveal();
  const [navSolid, setNavSolid] = useState(false);
  const [hoverLink, setHoverLink] = useState<string | null>(null);

  useEffect(() => {
    const handler = () => setNavSolid(window.scrollY > 32);
    window.addEventListener("scroll", handler, { passive: true });
    return () => window.removeEventListener("scroll", handler);
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>

      {/* ── NAV ─────────────────────────────────────────────────────── */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        height: 60,
        background: navSolid ? "rgba(15,14,13,0.88)" : "transparent",
        backdropFilter: navSolid ? "blur(24px) saturate(140%)" : "none",
        WebkitBackdropFilter: navSolid ? "blur(24px) saturate(140%)" : "none",
        borderBottom: navSolid ? "1px solid var(--border)" : "1px solid transparent",
        transition: "background 0.4s, border-color 0.4s",
        display: "flex", alignItems: "center",
        padding: "0 2.25rem", justifyContent: "space-between",
      }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5625rem", textDecoration: "none", color: "inherit" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: "1.0625rem", letterSpacing: "-0.025em" }}>Legitize</span>
        </Link>
        <div style={{ display: "flex", gap: "0.25rem", alignItems: "center" }}>
          {[
            { label: "Sign in", href: "/login" },
          ].map(({ label, href }) => (
            <Link key={label} href={href}
              style={{
                color: hoverLink === label ? "var(--text)" : "var(--text-2)",
                fontWeight: 500, textDecoration: "none",
                padding: "0.5rem 0.9375rem",
                borderRadius: "var(--r-sm)",
                fontSize: "0.9375rem",
                transition: "color 0.18s, background 0.18s",
                background: hoverLink === label ? "rgba(255,240,220,0.05)" : "transparent",
              }}
              onMouseEnter={() => setHoverLink(label)}
              onMouseLeave={() => setHoverLink(null)}
            >{label}</Link>
          ))}
          <Link href="/register" className="btn-primary" style={{ fontSize: "0.875rem", padding: "0.5rem 1.0625rem" }}>
            Get started free
          </Link>
        </div>
      </nav>

      {/* ── HERO ───────────────────────────────────────────────────── */}
      <section style={{
        minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
        padding: "7rem 2rem 5rem", position: "relative", overflow: "hidden",
      }}>
        {/* warm radial glow */}
        <div style={{
          position: "absolute", top: "35%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: 900, height: 500,
          background: "radial-gradient(ellipse at center, rgba(192,138,80,0.08) 0%, transparent 68%)",
          pointerEvents: "none",
        }} />
        {/* subtle grid */}
        <div style={{
          position: "absolute", inset: 0,
          backgroundImage: `linear-gradient(var(--border) 1px, transparent 1px), linear-gradient(90deg, var(--border) 1px, transparent 1px)`,
          backgroundSize: "72px 72px",
          maskImage: "radial-gradient(ellipse 70% 60% at 50% 50%, black 0%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 60% at 50% 50%, black 0%, transparent 100%)",
          pointerEvents: "none",
        }} />
        {/* horizontal rule lines */}
        <div style={{
          position: "absolute", left: 0, right: 0, top: "60%", height: "1px",
          background: "linear-gradient(90deg, transparent, var(--border), transparent)",
          pointerEvents: "none", opacity: 0.6,
        }} />

        <div style={{ maxWidth: 800, textAlign: "center", position: "relative", zIndex: 1 }}>
          {/* tag */}
          <div className="anim-fade-up" style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            padding: "0.3125rem 0.875rem",
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: 999, fontSize: "0.8125rem", fontWeight: 500,
            color: "var(--text-3)", marginBottom: "2rem",
            fontFamily: "'DM Mono', monospace", letterSpacing: "0.02em",
          }}>
            <span className="pulse-dot" />
            All 50 states · Federal · County · City
          </div>

          <h1 className="anim-fade-up d-1" style={{
            fontSize: "clamp(2.375rem, 5.8vw, 4.125rem)",
            fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1.03,
            marginBottom: "1.5rem",
          }}>
            Know every license your<br />
            <span className="text-shimmer">business actually needs.</span>
          </h1>

          <p className="anim-fade-up d-2" style={{
            fontSize: "1.0625rem", color: "var(--text-2)", lineHeight: 1.78,
            maxWidth: 520, margin: "0 auto 2.5rem",
          }}>
            Describe your business once. Get a complete checklist of federal, state, and
            local licenses — with renewal deadlines, government links, and
            AES-256 encrypted document storage.
          </p>

          <div className="anim-fade-up d-3" style={{
            display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap",
          }}>
            <Link href="/register" className="btn-primary" style={{ fontSize: "1rem", padding: "0.8125rem 1.75rem" }}>
              Generate my checklist <ArrowRight size={15} />
            </Link>
            <Link href="#how-it-works" className="btn-outline" style={{ fontSize: "1rem", padding: "0.8125rem 1.75rem" }}>
              How it works
            </Link>
          </div>

          {/* stats */}
          <div className="anim-fade-up d-4" style={{
            marginTop: "3.75rem",
            display: "flex", gap: "0", justifyContent: "center",
            border: "1px solid var(--border)", borderRadius: "var(--r)",
            background: "var(--surface)", overflow: "hidden",
            maxWidth: 540, margin: "3.75rem auto 0",
          }}>
            {[
              { n: "500+", l: "license types" },
              { n: "50",   l: "states covered" },
              { n: "0 KB", l: "data left unencrypted" },
            ].map(({ n, l }, i) => (
              <div key={l} style={{
                flex: 1, padding: "1.25rem 1rem", textAlign: "center",
                borderRight: i < 2 ? "1px solid var(--border)" : "none",
              }}>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.03em", color: "var(--accent)" }}>{n}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginTop: 3, fontFamily: "'DM Mono', monospace" }}>{l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PROBLEM BAND ─────────────────────────────────────────── */}
      <section style={{
        borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)",
        background: "var(--bg-2)", padding: "3.5rem 2rem",
      }}>
        <div className="reveal" style={{
          maxWidth: 820, margin: "0 auto",
          display: "grid", gridTemplateColumns: "auto 1fr", gap: "2rem", alignItems: "center",
        }}>
          <div style={{
            width: 68, height: 68, flexShrink: 0,
            background: "var(--red-subtle)", border: "1px solid var(--red-line)",
            borderRadius: "var(--r)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <AlertTriangle size={26} color="var(--red)" strokeWidth={1.5} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: "1.0625rem", marginBottom: "0.5rem", lineHeight: 1.5, letterSpacing: "-0.01em" }}>
              Most small businesses are non-compliant — not by choice, but because licensing
              requirements are buried across dozens of federal, state, and local agencies.
            </div>
            <div style={{ color: "var(--text-2)", fontSize: "0.9375rem", lineHeight: 1.75 }}>
              The IRS, SBA, state revenue departments, county clerks, and city halls each issue
              different requirements. Missing one means fines, forced closure, or personal liability.
              Legitize maps it all in one place.
            </div>
          </div>
        </div>
      </section>

      {/* ── FEATURES ─────────────────────────────────────────────── */}
      <section id="features" style={{ padding: "6.5rem 2rem" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <div className="reveal" style={{ marginBottom: "3.5rem" }}>
            <div style={{
              display: "inline-block", fontSize: "0.6875rem", fontWeight: 600,
              letterSpacing: "0.12em", color: "var(--accent)", textTransform: "uppercase",
              marginBottom: "0.875rem", fontFamily: "'DM Mono', monospace",
            }}>Platform</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.625rem)", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.625rem" }}>
              Everything in one place
            </h2>
            <p style={{ color: "var(--text-2)", maxWidth: 460, fontSize: "0.9375rem" }}>
              Verified requirements, encrypted storage, and automatic deadline tracking.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
            {[
              { icon: FileCheck, title: "Complete License Checklist", color: "var(--accent)", body: "Enter your business type, state, and activities. We generate every federal, state, and local license required — with the authority that issues it and a direct link to apply." },
              { icon: Calendar,  title: "Renewal Calendar & Alerts",   color: "var(--amber)", body: "Every license has an expiry date. We track them all and send email alerts at 60, 30, and 7 days before anything lapses." },
              { icon: Lock,      title: "Encrypted Document Vault",    color: "var(--green)", body: "Files are encrypted on your device using AES-256-GCM before upload. We store ciphertext only — we cannot read your documents." },
              { icon: AlertTriangle, title: "Fine Exposure Dashboard", color: "var(--red)",   body: "See your total fine exposure in dollars if an inspector walked in today. Turn abstract non-compliance into a concrete financial number." },
              { icon: RefreshCw, title: "Regulation Change Alerts",    color: "var(--sky)",   body: "When a federal agency or state changes a requirement affecting your business, we notify you with what changed and what action to take." },
              { icon: ExternalLink, title: "Direct Government Links",  color: "var(--green)", body: "Every checklist item links to the official .gov or state agency portal where you can apply, renew, or verify status." },
            ].map((f, i) => (
              <div key={f.title} className={`reveal${i > 0 ? ` reveal-delay-${Math.min(i, 5)}` : ""}`}>
                <FeatureCard {...f} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ─────────────────────────────────────────── */}
      <section id="how-it-works" style={{
        padding: "6.5rem 2rem", background: "var(--bg-2)",
        borderTop: "1px solid var(--border)",
      }}>
        <div style={{ maxWidth: 740, margin: "0 auto" }}>
          <div className="reveal" style={{ marginBottom: "3.25rem" }}>
            <div style={{
              display: "inline-block", fontSize: "0.6875rem", fontWeight: 600,
              letterSpacing: "0.12em", color: "var(--accent)", textTransform: "uppercase",
              marginBottom: "0.875rem", fontFamily: "'DM Mono', monospace",
            }}>Process</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.625rem)", fontWeight: 800, letterSpacing: "-0.025em" }}>
              Up and running in two minutes
            </h2>
          </div>

          <div className="reveal" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "2.5rem",
          }}>
            {[
              { n: "01", title: "Describe your business", body: "Business type, state, city, number of employees, and what activities you conduct." },
              { n: "02", title: "Get your complete checklist", body: "Every federal, state, and local license your specific business requires — with why it matters, penalty for missing it, and a direct link to the issuing agency." },
              { n: "03", title: "Upload to your secure vault", body: "Drag in your license documents. They are encrypted on your device before they reach our servers using AES-256-GCM." },
              { n: "04", title: "We watch the deadlines", body: "Renewal alerts go out automatically before anything expires. Regulation changes land in your inbox. Your compliance score updates in real time." },
            ].map((s, i, arr) => (
              <Step key={s.n} {...s} last={i === arr.length - 1} />
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY ─────────────────────────────────────────────── */}
      <section style={{ padding: "6.5rem 2rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div className="reveal" style={{ marginBottom: "3.25rem" }}>
            <div style={{
              display: "inline-block", fontSize: "0.6875rem", fontWeight: 600,
              letterSpacing: "0.12em", color: "var(--green)", textTransform: "uppercase",
              marginBottom: "0.875rem", fontFamily: "'DM Mono', monospace",
            }}>Security</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.625rem)", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.625rem" }}>
              Your documents belong to you
            </h2>
            <p style={{ color: "var(--text-2)", maxWidth: 480, fontSize: "0.9375rem" }}>
              We were built from day one around the assumption that sensitive business documents
              should never be readable by anyone but their owner.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
            {[
              { title: "Client-side encryption", body: "AES-256-GCM runs in your browser. Your key never leaves your device.", bar: "var(--green)" },
              { title: "Zero-knowledge storage", body: "We store ciphertext only. The key to decrypt your files does not exist on our servers.", bar: "var(--accent)" },
              { title: "No AI training, no data sales", body: "Your documents are not used to train models or shared with any third party, ever.", bar: "var(--accent)" },
              { title: "Full audit trail", body: "Every access — view, download, share — is logged with who, when, and from where.", bar: "var(--amber)" },
            ].map(({ title, body, bar }, i) => (
              <div key={title} className={`reveal${i > 0 ? ` reveal-delay-${i}` : ""}`} style={{
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--r)", padding: "1.625rem",
                transition: "border-color 0.2s, transform 0.2s var(--ease-out), box-shadow 0.2s",
              }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLDivElement;
                  el.style.borderColor = "var(--border-2)";
                  el.style.transform = "translateY(-3px)";
                  el.style.boxShadow = "0 12px 32px rgba(0,0,0,0.4)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLDivElement;
                  el.style.borderColor = "var(--border)";
                  el.style.transform = "";
                  el.style.boxShadow = "";
                }}
              >
                <div style={{ width: 28, height: 2, background: bar, borderRadius: 2, marginBottom: "1.125rem" }} />
                <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.4375rem", letterSpacing: "-0.01em" }}>{title}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.7 }}>{body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BUSINESS TYPES ───────────────────────────────────────── */}
      <section style={{
        padding: "5rem 2rem", background: "var(--bg-2)",
        borderTop: "1px solid var(--border)",
      }}>
        <div style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
          <h2 className="reveal" style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.022em", marginBottom: "0.625rem" }}>
            Supported business types
          </h2>
          <p className="reveal" style={{ color: "var(--text-2)", marginBottom: "2.25rem", fontSize: "0.9375rem" }}>
            Requirements are tailored by type, state, county, and business activity.
          </p>
          <div className="reveal" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
            {["Restaurant / Food Service","Retail Store","Import / Export","E-commerce","Professional Services","Manufacturing","Construction / Contractor","Healthcare / Medical","Education","Nonprofit"].map((bt) => (
              <span key={bt} style={{
                display: "inline-flex", alignItems: "center", gap: "0.4375rem",
                padding: "0.4375rem 0.875rem",
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", fontSize: "0.875rem", fontWeight: 500,
                color: "var(--text-2)",
                transition: "border-color 0.18s, color 0.18s, background 0.18s, transform 0.18s var(--ease-spring)",
              }}
                onMouseEnter={(e) => {
                  const el = e.currentTarget as HTMLSpanElement;
                  el.style.borderColor = "var(--accent-line)";
                  el.style.color = "var(--accent)";
                  el.style.background = "var(--accent-subtle)";
                  el.style.transform = "translateY(-1px)";
                }}
                onMouseLeave={(e) => {
                  const el = e.currentTarget as HTMLSpanElement;
                  el.style.borderColor = "var(--border)";
                  el.style.color = "var(--text-2)";
                  el.style.background = "var(--surface)";
                  el.style.transform = "";
                }}
              >
                <Check size={11} color="var(--green)" strokeWidth={3} />
                {bt}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ──────────────────────────────────────────────────── */}
      <section style={{
        padding: "7.5rem 2rem", textAlign: "center",
        position: "relative", overflow: "hidden",
        borderTop: "1px solid var(--border)",
      }}>
        <div style={{
          position: "absolute", top: "50%", left: "50%",
          transform: "translate(-50%, -50%)",
          width: 600, height: 300,
          background: "radial-gradient(ellipse, rgba(192,138,80,0.07) 0%, transparent 72%)",
          pointerEvents: "none",
        }} />
        <div className="reveal" style={{ position: "relative", zIndex: 1, maxWidth: 560, margin: "0 auto" }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.6875rem", letterSpacing: "0.1em", color: "var(--accent)", marginBottom: "1.25rem", textTransform: "uppercase" }}>
            Start today
          </div>
          <h2 style={{ fontSize: "clamp(2rem, 4.5vw, 3.25rem)", fontWeight: 900, letterSpacing: "-0.032em", marginBottom: "1rem", lineHeight: 1.08 }}>
            Stop guessing.<br />Start compliant.
          </h2>
          <p style={{ color: "var(--text-2)", fontSize: "1rem", marginBottom: "2.5rem", lineHeight: 1.75 }}>
            Generate your free compliance checklist in two minutes.<br />No credit card required.
          </p>
          <Link href="/register" className="btn-primary" style={{ fontSize: "1.0625rem", padding: "0.875rem 2rem" }}>
            Get my free checklist <ChevronRight size={15} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ───────────────────────────────────────────────── */}
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "1.75rem 2.25rem",
        display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 700, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
          <span style={{ color: "var(--text-3)", fontSize: "0.8125rem", marginLeft: "0.375rem" }}>
            &copy; {new Date().getFullYear()} &mdash; Not legal advice
          </span>
        </div>
        <div style={{ display: "flex", gap: "1.5rem" }}>
          {[["Privacy", "/privacy"], ["Terms", "/terms"], ["Sign in", "/login"]].map(([l, h]) => (
            <Link key={l} href={h} style={{
              color: "var(--text-3)", textDecoration: "none", fontSize: "0.875rem",
              transition: "color 0.18s",
            }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-2)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-3)")}
            >{l}</Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
