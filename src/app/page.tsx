"use client";

import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight, Download, Check, FileCheck, Bell, Lock,
  AlertTriangle, RefreshCw, ExternalLink, ChevronRight,
  Building2, Shield, Calendar,
} from "lucide-react";

function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.classList.add("is-visible"); }),
      { threshold: 0.07 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

/* ── Product mockup (mimics Qoder's dark app screenshot) ─── */
function ProductMockup() {
  const [activeItem, setActiveItem] = useState(0);
  const tasks = [
    { label: "Austin Eats LLC", sub: "Restaurant · TX", badge: "2 urgent", badgeColor: "var(--red)" },
    { label: "Federal EIN Certificate", sub: "Compliance check", badge: "Compliant", badgeColor: "var(--green)" },
    { label: "TX Food Handler Permit", sub: "Renewal due", badge: "30d left", badgeColor: "var(--amber)" },
    { label: "TABC License", sub: "Alcohol permit", badge: "Expired", badgeColor: "var(--red)" },
    { label: "Sales Tax Permit", sub: "Texas Comptroller", badge: "Compliant", badgeColor: "var(--green)" },
  ];

  const detail = [
    { title: "TX Food Handler Permit", status: "Expiring Soon", items: [
      "Renewal due: Jan 14, 2027",
      "Issuing authority: Texas DSHS",
      "Cost to renew: $100–$300",
      "Official portal linked below",
    ]},
    { title: "Federal EIN Certificate", status: "Compliant", items: [
      "EIN: 83-1234567",
      "Issued: Jan 10, 2024",
      "No expiry — one-time filing",
      "Document encrypted in vault",
    ]},
    { title: "TX Food Handler Permit", status: "Expiring Soon", items: [
      "Renewal due: Jan 14, 2027",
      "Fine exposure: up to $5,000",
      "Renew at dshs.texas.gov",
      "Reminder set: 30, 7 days out",
    ]},
    { title: "TABC License", status: "Expired", items: [
      "Expired: Nov 30, 2026",
      "Fine exposure: up to $25,000",
      "Criminal liability possible",
      "Renew immediately at tabc.texas.gov",
    ]},
    { title: "Texas Sales Tax Permit", status: "Compliant", items: [
      "Permit #: TX-2024-887654",
      "No expiry — stays active",
      "Filed with Texas Comptroller",
      "Document encrypted in vault",
    ]},
  ];

  const statusColor: Record<string, string> = {
    "Compliant": "var(--green)",
    "Expiring Soon": "var(--amber)",
    "Expired": "var(--red)",
  };

  return (
    <div className="mockup-shell" style={{ width: "100%", maxWidth: 820, margin: "0 auto" }}>
      {/* Title bar */}
      <div style={{
        height: 36, background: "var(--bg-dark-2)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "flex", alignItems: "center", padding: "0 1rem", gap: "0.4375rem",
      }}>
        <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ff5f57" }} />
        <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#febc2e" }} />
        <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#28c840" }} />
        <div style={{ flex: 1, display: "flex", justifyContent: "center" }}>
          <div style={{
            background: "rgba(255,255,255,0.06)", borderRadius: 4,
            padding: "2px 16px", fontSize: "0.6875rem", color: "rgba(255,255,255,0.4)",
            fontFamily: "'DM Mono', monospace",
          }}>
            app.legitize.com/dashboard/austin-eats
          </div>
        </div>
      </div>

      {/* App chrome */}
      <div style={{ display: "flex", height: 440 }}>

        {/* Sidebar */}
        <div style={{
          width: 220, background: "var(--bg-dark-3)", borderRight: "1px solid rgba(255,255,255,0.05)",
          display: "flex", flexDirection: "column", padding: "0.75rem 0",
          flexShrink: 0,
        }}>
          {/* Workspace header */}
          <div style={{ padding: "0.25rem 0.875rem 0.75rem", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem" }}>
              <div style={{
                width: 20, height: 20, borderRadius: 4, background: "var(--accent)",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <span style={{ color: "rgba(255,255,255,0.85)", fontSize: "0.8125rem", fontWeight: 600, letterSpacing: "-0.01em" }}>
                Legitize
              </span>
            </div>
          </div>

          {/* Nav items */}
          <div style={{ padding: "0.5rem 0.5rem" }}>
            {[
              { icon: FileCheck, label: "Compliance",   active: true  },
              { icon: Bell,      label: "Alerts",       active: false },
              { icon: Lock,      label: "Vault",        active: false },
              { icon: Calendar,  label: "Deadlines",    active: false },
            ].map(({ icon: Icon, label, active }) => (
              <div key={label} style={{
                display: "flex", alignItems: "center", gap: "0.5rem",
                padding: "0.4375rem 0.625rem", borderRadius: 5, marginBottom: 2,
                background: active ? "rgba(255,255,255,0.08)" : "transparent",
                cursor: "pointer",
              }}>
                <Icon size={13} color={active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)"} strokeWidth={2} />
                <span style={{ fontSize: "0.8125rem", color: active ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.35)", fontWeight: active ? 600 : 400 }}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          <div style={{ padding: "0 0.875rem", marginTop: "0.5rem" }}>
            <div style={{ fontSize: "0.625rem", color: "rgba(255,255,255,0.2)", letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: "'DM Mono',monospace", marginBottom: "0.4375rem" }}>
              Businesses
            </div>
            {tasks.map((t, i) => (
              <div key={i} onClick={() => setActiveItem(i)} style={{
                display: "flex", alignItems: "center", gap: "0.4375rem",
                padding: "0.3125rem 0.4375rem", borderRadius: 4, cursor: "pointer", marginBottom: 1,
                background: activeItem === i ? "rgba(255,255,255,0.1)" : "transparent",
              }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: t.badgeColor, flexShrink: 0 }} />
                <span style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.65)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {t.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Main content panel */}
        <div style={{ flex: 1, background: "#ffffff", overflowY: "auto", display: "flex", flexDirection: "column" }}>
          {/* Task header */}
          <div style={{
            padding: "0.875rem 1.25rem",
            borderBottom: "1px solid #f0f0ec",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.625rem" }}>
              <Building2 size={14} color="var(--text-3)" />
              <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text)" }}>
                {tasks[activeItem].label}
              </span>
              <span style={{
                fontSize: "0.625rem", fontWeight: 600, padding: "1px 6px",
                borderRadius: 3, background: `${statusColor[detail[activeItem].status]}15`,
                color: statusColor[detail[activeItem].status],
                border: `1px solid ${statusColor[detail[activeItem].status]}30`,
                fontFamily: "'DM Mono', monospace", letterSpacing: "0.05em", textTransform: "uppercase",
              }}>
                {detail[activeItem].status}
              </span>
            </div>
            <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>{tasks[activeItem].sub}</span>
          </div>

          {/* Content */}
          <div style={{ padding: "1rem 1.25rem", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem", marginBottom: "0.875rem" }}>
              <div style={{ width: 2, height: 14, background: "var(--accent)", borderRadius: 2 }} />
              <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--accent)", fontFamily: "'DM Mono', monospace", letterSpacing: "0.04em" }}>
                COMPLIANCE DETAILS
              </span>
            </div>

            <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {detail[activeItem].items.map((item, i) => (
                <li key={i} style={{ display: "flex", gap: "0.5rem", alignItems: "flex-start" }}>
                  <div style={{
                    width: 5, height: 5, borderRadius: "50%", marginTop: 6, flexShrink: 0,
                    background: i === 0 ? statusColor[detail[activeItem].status] : "var(--border-2)",
                  }} />
                  <span style={{ fontSize: "0.8125rem", color: i === 0 ? "var(--text)" : "var(--text-2)", lineHeight: 1.5, fontWeight: i === 0 ? 600 : 400 }}>
                    {item}
                  </span>
                </li>
              ))}
            </ul>

            {/* Fine risk strip */}
            {(detail[activeItem].status === "Expired" || detail[activeItem].status === "Expiring Soon") && (
              <div style={{
                marginTop: "1rem", padding: "0.625rem 0.875rem",
                background: detail[activeItem].status === "Expired" ? "rgba(220,38,38,0.05)" : "rgba(180,83,9,0.05)",
                border: `1px solid ${detail[activeItem].status === "Expired" ? "rgba(220,38,38,0.2)" : "rgba(180,83,9,0.2)"}`,
                borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "space-between",
              }}>
                <span style={{ fontSize: "0.75rem", color: "var(--text-2)" }}>Fine exposure if inspected today</span>
                <span style={{ fontSize: "0.875rem", fontWeight: 800, color: detail[activeItem].status === "Expired" ? "var(--red)" : "var(--amber)", fontFamily: "'DM Mono', monospace" }}>
                  {detail[activeItem].status === "Expired" ? "up to $25,000" : "up to $5,000"}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  useReveal();
  const [navSolid, setNavSolid] = useState(false);

  useEffect(() => {
    const h = () => setNavSolid(window.scrollY > 20);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>

      {/* ── NAV ─────────────────────────────────────────────────── */}
      <nav style={{
        position: "fixed", top: 0, left: 0, right: 0, zIndex: 100,
        height: 56,
        background: navSolid ? "rgba(255,255,255,0.92)" : "transparent",
        backdropFilter: navSolid ? "blur(16px)" : "none",
        WebkitBackdropFilter: navSolid ? "blur(16px)" : "none",
        borderBottom: navSolid ? "1px solid var(--border)" : "1px solid transparent",
        transition: "background 0.35s, border-color 0.35s",
        display: "flex", alignItems: "center",
        padding: "0 2rem", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "2.5rem" }}>
          <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", color: "inherit" }}>
            <div style={{
              width: 24, height: 24, borderRadius: 5, background: "var(--bg-dark)",
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
            }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <span style={{ fontWeight: 800, fontSize: "1rem", letterSpacing: "-0.025em" }}>Legitize</span>
          </Link>
          <div style={{ display: "flex", gap: "0", alignItems: "center" }}>
            {["Features", "Security", "How it works"].map((l) => (
              <button key={l} style={{
                background: "none", border: "none", cursor: "pointer",
                padding: "0.4375rem 0.75rem", fontSize: "0.9375rem",
                color: "var(--text-2)", fontFamily: "inherit", fontWeight: 500,
                borderRadius: "var(--r-sm)", transition: "color 0.13s, background 0.13s",
              }}
                onMouseEnter={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.color = "var(--text)"; b.style.background = "var(--bg-2)"; }}
                onMouseLeave={(e) => { const b = e.currentTarget as HTMLButtonElement; b.style.color = "var(--text-2)"; b.style.background = "none"; }}
              >{l}</button>
            ))}
          </div>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Link href="/login" style={{
            padding: "0.4375rem 0.875rem", fontWeight: 500, fontSize: "0.9375rem",
            color: "var(--text-2)", textDecoration: "none", borderRadius: "var(--r-sm)",
            transition: "color 0.13s, background 0.13s",
          }}
            onMouseEnter={(e) => { const a = e.currentTarget as HTMLAnchorElement; a.style.color = "var(--text)"; a.style.background = "var(--bg-2)"; }}
            onMouseLeave={(e) => { const a = e.currentTarget as HTMLAnchorElement; a.style.color = "var(--text-2)"; a.style.background = "none"; }}
          >Sign in</Link>
          <Link href="/register" className="btn-primary" style={{ fontSize: "0.9375rem", padding: "0.4375rem 1rem" }}>
            Get started free
          </Link>
        </div>
      </nav>

      {/* ── HERO ───────────────────────────────────────────────── */}
      <section style={{ padding: "7.5rem 2rem 4rem", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ maxWidth: 680 }}>
          {/* Tag */}
          <div className="anim-fade-up" style={{
            display: "inline-flex", alignItems: "center", gap: "0.5rem",
            padding: "0.25rem 0.75rem", background: "var(--accent-light)",
            border: "1px solid var(--accent-line)", borderRadius: 999,
            fontSize: "0.8125rem", fontWeight: 600, color: "var(--accent)",
            marginBottom: "1.5rem",
          }}>
            <span className="pulse-dot" style={{ background: "var(--accent)" }} />
            All 50 states · Federal · County · City
          </div>

          <h1 className="anim-fade-up d-1" style={{
            fontSize: "clamp(2.5rem, 6vw, 4.25rem)",
            fontWeight: 900, letterSpacing: "-0.035em", lineHeight: 1.02,
            marginBottom: "1.375rem",
          }}>
            Compliance tracking<br />
            <span style={{ color: "var(--accent)" }}>for every business.</span>
          </h1>

          <p className="anim-fade-up d-2" style={{
            fontSize: "1.125rem", color: "var(--text-2)", lineHeight: 1.72,
            maxWidth: 480, marginBottom: "2.25rem",
          }}>
            Describe your business once. Get every federal, state, and local
            license you need — with renewal alerts, encrypted document storage,
            and direct government links.
          </p>

          <div className="anim-fade-up d-3" style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/register" className="btn-primary" style={{ fontSize: "1rem", padding: "0.75rem 1.5rem" }}>
              <Download size={15} />
              Generate my checklist
            </Link>
            <Link href="/login" className="btn-outline" style={{ fontSize: "1rem", padding: "0.75rem 1.5rem" }}>
              All downloads <ArrowRight size={14} />
            </Link>
          </div>

          <p className="anim-fade-up d-4" style={{ marginTop: "0.875rem", fontSize: "0.8125rem", color: "var(--text-3)" }}>
            Free to start. No credit card required. Not legal advice.
          </p>
        </div>

        {/* Product mockup */}
        <div className="anim-fade-up d-5" style={{ marginTop: "3.5rem", position: "relative" }}>
          {/* Background section behind mockup */}
          <div style={{
            position: "absolute", left: "-2rem", right: "-2rem", bottom: "-4rem", top: "40%",
            background: "linear-gradient(180deg, var(--bg-2) 0%, var(--bg-3) 100%)",
            borderRadius: "var(--r-xl) var(--r-xl) 0 0",
            zIndex: 0,
          }} />
          <div style={{ position: "relative", zIndex: 1 }}>
            <ProductMockup />
          </div>
        </div>
      </section>

      {/* ── MARQUEE LOGOS ─────────────────────────────────────── */}
      <section style={{ padding: "0 0 4rem", overflow: "hidden", background: "var(--bg-3)" }}>
        <div style={{ padding: "2rem 0 1rem", textAlign: "center", fontSize: "0.8125rem", color: "var(--text-3)", letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>
          Covers requirements from
        </div>
        <div style={{ overflow: "hidden", maskImage: "linear-gradient(90deg, transparent, black 15%, black 85%, transparent)", WebkitMaskImage: "linear-gradient(90deg, transparent, black 15%, black 85%, transparent)" }}>
          <div className="marquee-track">
            {["IRS", "SBA", "Texas TABC", "California CDTFA", "USDA", "FDA", "EPA", "OSHA", "TTB", "DOL", "FTC", "City of Austin", "NYC DOB", "Florida DBPR", "IRS", "SBA", "Texas TABC", "California CDTFA", "USDA", "FDA", "EPA", "OSHA", "TTB", "DOL", "FTC", "City of Austin", "NYC DOB", "Florida DBPR"].map((name, i) => (
              <div key={`${name}-${i}`} style={{
                padding: "0.5rem 1.25rem",
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", fontSize: "0.875rem", fontWeight: 600,
                color: "var(--text-2)", whiteSpace: "nowrap",
                flexShrink: 0,
              }}>{name}</div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES GRID ─────────────────────────────────────── */}
      <section id="features" style={{ padding: "5.5rem 2rem", background: "var(--bg-3)" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <div className="reveal" style={{ marginBottom: "3rem" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.1em", color: "var(--accent)", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: "0.75rem" }}>
              Platform
            </div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3.5vw, 2.5rem)", fontWeight: 800, letterSpacing: "-0.025em" }}>
              Everything in one place
            </h2>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: "1px", background: "var(--border)" }}>
            {[
              { icon: FileCheck,     title: "Complete license checklist",   body: "Every federal, state, and local license your business needs — with issuing authority and direct application links.",                     accent: "var(--accent)" },
              { icon: Calendar,      title: "Renewal deadline tracking",    body: "Expiry dates tracked automatically. Email alerts go out at 60, 30, and 7 days before anything lapses.",                                   accent: "var(--amber)" },
              { icon: Lock,          title: "AES-256 encrypted vault",      body: "Documents are encrypted on your device before upload. We store ciphertext only — we cannot read your files.",                             accent: "var(--sky)" },
              { icon: AlertTriangle, title: "Fine exposure calculator",     body: "See your total penalty exposure in dollars if an inspector arrived today. Turn abstract risk into a concrete number.",                     accent: "var(--red)" },
              { icon: RefreshCw,     title: "Regulation change alerts",     body: "When a state or federal agency updates a requirement that affects your business, we notify you with what changed.",                        accent: "var(--accent)" },
              { icon: ExternalLink,  title: "Direct government links",      body: "Every checklist item links to the official .gov or state agency portal where you can apply, pay, or verify.",                             accent: "var(--sky)" },
            ].map(({ icon: Icon, title, body, accent }, i) => (
              <div key={title} className={`reveal${i > 0 ? ` reveal-delay-${Math.min(i, 5)}` : ""}`} style={{
                background: "var(--surface)", padding: "1.75rem",
                transition: "background 0.15s",
                cursor: "default",
              }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.background = "var(--surface-2)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.background = "var(--surface)")}
              >
                <div style={{
                  width: 36, height: 36, borderRadius: "var(--r-sm)",
                  background: `${accent}10`, border: `1px solid ${accent}25`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  marginBottom: "1rem",
                  transition: "transform 0.2s var(--ease-spring)",
                }}>
                  <Icon size={17} color={accent} strokeWidth={1.75} />
                </div>
                <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.4375rem", letterSpacing: "-0.01em" }}>{title}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.7 }}>{body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── HOW IT WORKS ──────────────────────────────────────── */}
      <section id="how-it-works" style={{ padding: "5.5rem 2rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "5rem", alignItems: "center" }}>
          <div>
            <div className="reveal" style={{ fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.1em", color: "var(--accent)", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: "0.75rem" }}>
              How it works
            </div>
            <h2 className="reveal" style={{ fontSize: "clamp(1.75rem, 3vw, 2.375rem)", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.5rem" }}>
              Up and running<br />in two minutes.
            </h2>
            <p className="reveal" style={{ color: "var(--text-2)", fontSize: "1rem", lineHeight: 1.75, marginBottom: "2rem" }}>
              Describe your business. Get your complete checklist. Upload your documents. We handle the rest.
            </p>
            <Link href="/register" className="btn-accent reveal" style={{ fontSize: "0.9375rem" }}>
              Start for free <ChevronRight size={14} />
            </Link>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
            {[
              { n: "01", title: "Describe your business", body: "Type, state, city, employees, and activities. Takes about 90 seconds." },
              { n: "02", title: "Get your checklist",     body: "Every federal, state, and local license required — with why it matters, penalty, and official portal link." },
              { n: "03", title: "Upload to your vault",   body: "Drag in your documents. Encrypted on your device before upload." },
              { n: "04", title: "We watch the deadlines", body: "Email alerts before anything expires. Regulation changes hit your inbox automatically." },
            ].map(({ n, title, body }, i, arr) => (
              <div key={n} className={`reveal reveal-delay-${i + 1}`} style={{ display: "flex", gap: "1.25rem", paddingBottom: i < arr.length - 1 ? "1.75rem" : 0, position: "relative" }}>
                {i < arr.length - 1 && (
                  <div style={{ position: "absolute", left: 15, top: 32, bottom: 0, width: 1, background: "var(--border-2)" }} />
                )}
                <div style={{
                  width: 32, height: 32, borderRadius: "var(--r-sm)", flexShrink: 0,
                  background: "var(--bg-dark)", color: "white",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "0.6875rem", fontWeight: 700, fontFamily: "'DM Mono', monospace",
                  letterSpacing: "0.02em", zIndex: 1,
                }}>{n}</div>
                <div style={{ paddingTop: 4 }}>
                  <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.3125rem", letterSpacing: "-0.01em" }}>{title}</div>
                  <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.7 }}>{body}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── BUSINESS TYPES ────────────────────────────────────── */}
      <section style={{ padding: "4.5rem 2rem", background: "var(--bg-2)", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", textAlign: "center" }}>
          <h2 className="reveal" style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.022em", marginBottom: "0.5rem" }}>
            Supported business types
          </h2>
          <p className="reveal" style={{ color: "var(--text-2)", marginBottom: "2rem", fontSize: "0.9375rem" }}>
            Requirements are tailored per type, state, county, and activity.
          </p>
          <div className="reveal" style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", justifyContent: "center" }}>
            {[
              "Restaurant / Food Service", "Retail Store", "Import / Export", "E-commerce",
              "Professional Services", "Manufacturing", "Construction", "Healthcare", "Education", "Nonprofit",
            ].map((bt) => (
              <span key={bt} style={{
                display: "inline-flex", alignItems: "center", gap: "0.375rem",
                padding: "0.4375rem 0.875rem",
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", fontSize: "0.875rem", fontWeight: 500, color: "var(--text-2)",
                transition: "border-color 0.15s, color 0.15s, background 0.15s, transform 0.15s var(--ease-spring)",
              }}
                onMouseEnter={(e) => { const el = e.currentTarget as HTMLSpanElement; el.style.borderColor = "var(--accent-line)"; el.style.color = "var(--accent)"; el.style.background = "var(--accent-subtle)"; el.style.transform = "translateY(-1px)"; }}
                onMouseLeave={(e) => { const el = e.currentTarget as HTMLSpanElement; el.style.borderColor = "var(--border)"; el.style.color = "var(--text-2)"; el.style.background = "var(--surface)"; el.style.transform = ""; }}
              >
                <Check size={11} color="var(--green)" strokeWidth={3} />
                {bt}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECURITY ──────────────────────────────────────────── */}
      <section id="security" style={{ padding: "5.5rem 2rem", borderTop: "1px solid var(--border)" }}>
        <div style={{ maxWidth: 1120, margin: "0 auto" }}>
          <div className="reveal" style={{ maxWidth: 520, marginBottom: "3rem" }}>
            <div style={{ fontSize: "0.6875rem", fontWeight: 600, letterSpacing: "0.1em", color: "var(--green)", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: "0.75rem" }}>Security</div>
            <h2 style={{ fontSize: "clamp(1.75rem, 3vw, 2.375rem)", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.5rem" }}>
              Your documents belong to you.
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", lineHeight: 1.75 }}>
              We built from day one around the assumption that sensitive business documents should never be readable by anyone but their owner.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "1rem" }}>
            {[
              { title: "Client-side encryption", body: "AES-256-GCM runs in your browser. Your key never leaves your device.", color: "var(--green)" },
              { title: "Zero-knowledge storage", body: "We store ciphertext only. We cannot decrypt your files — ever.", color: "var(--accent)" },
              { title: "No data sales, no AI training", body: "Your documents are never used for model training or sold to third parties.", color: "var(--accent)" },
              { title: "Full audit trail", body: "Every access event — view, download, share — is logged with who and when.", color: "var(--amber)" },
            ].map(({ title, body, color }, i) => (
              <div key={title} className={`reveal${i > 0 ? ` reveal-delay-${i}` : ""}`} style={{
                padding: "1.5rem", border: "1px solid var(--border)", borderRadius: "var(--r)",
                background: "var(--surface)",
                transition: "border-color 0.18s, transform 0.18s var(--ease-out), box-shadow 0.18s",
              }}
                onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = color; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 8px 24px rgba(0,0,0,0.07)"; }}
                onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.transform = ""; el.style.boxShadow = ""; }}
              >
                <div style={{ width: 24, height: 3, background: color, borderRadius: 2, marginBottom: "1rem" }} />
                <div style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.4375rem", letterSpacing: "-0.01em" }}>{title}</div>
                <div style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.7 }}>{body}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ───────────────────────────────────────────────── */}
      <section style={{ padding: "6rem 2rem", background: "var(--bg-dark)", position: "relative", overflow: "hidden" }}>
        <div style={{
          position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)",
          width: 600, height: 300,
          background: "radial-gradient(ellipse, rgba(45,106,79,0.25) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div className="reveal" style={{ maxWidth: 560, margin: "0 auto", textAlign: "center", position: "relative", zIndex: 1 }}>
          <div style={{ fontFamily: "'DM Mono', monospace", fontSize: "0.6875rem", letterSpacing: "0.1em", color: "var(--accent-bright)", marginBottom: "1.25rem", textTransform: "uppercase" }}>
            Start today
          </div>
          <h2 style={{ fontSize: "clamp(2rem, 4.5vw, 3rem)", fontWeight: 900, letterSpacing: "-0.032em", marginBottom: "1rem", lineHeight: 1.08, color: "white" }}>
            Stop guessing.<br />Start compliant.
          </h2>
          <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "1rem", marginBottom: "2.25rem", lineHeight: 1.75 }}>
            Generate your free compliance checklist in two minutes.<br />No credit card required.
          </p>
          <Link href="/register" className="btn-accent" style={{ fontSize: "1rem", padding: "0.8125rem 2rem" }}>
            Get my free checklist <ChevronRight size={15} />
          </Link>
        </div>
      </section>

      {/* ── FOOTER ────────────────────────────────────────────── */}
      <footer style={{
        borderTop: "1px solid var(--border)", padding: "1.5rem 2rem",
        display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem",
        background: "var(--bg-2)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <div style={{ width: 20, height: 20, borderRadius: 4, background: "var(--bg-dark)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span style={{ fontWeight: 700, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
          <span style={{ color: "var(--text-3)", fontSize: "0.8125rem", marginLeft: "0.25rem" }}>
            &copy; {new Date().getFullYear()} &mdash; Not legal advice
          </span>
        </div>
        <div style={{ display: "flex", gap: "1.5rem" }}>
          {[["Privacy", "/privacy"], ["Terms", "/terms"], ["Sign in", "/login"]].map(([l, h]) => (
            <Link key={l} href={h} style={{ color: "var(--text-3)", textDecoration: "none", fontSize: "0.875rem", transition: "color 0.15s" }}
              onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-2)")}
              onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-3)")}
            >{l}</Link>
          ))}
        </div>
      </footer>
    </div>
  );
}
