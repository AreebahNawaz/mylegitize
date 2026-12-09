"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight, Eye, EyeOff, Lock, FileCheck, Bell } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const pwStrength  = password.length === 0 ? 0 : password.length < 8 ? 1 : password.length < 12 ? 2 : 3;
  const strengthLabel = ["", "Weak", "Good", "Strong"][pwStrength];
  const strengthColor = ["", "var(--red)", "var(--amber)", "var(--green)"][pwStrength];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("Password must be at least 8 characters."); return; }
    setLoading(true);
    const res = await fetch("/api/auth/register", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) { setError((await res.json()).error ?? "Registration failed."); setLoading(false); return; }
    await signIn("credentials", { email, password, redirect: false });
    router.push("/onboarding");
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex" }}>

      {/* ── LEFT — dark brand panel ─────────────────────────── */}
      <div className="auth-panel-left" style={{
        width: 420, flexShrink: 0,
        background: "var(--bg-dark)", color: "var(--text-inv)",
        padding: "2.5rem",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -60, right: -60, width: 240, height: 240,
          background: "radial-gradient(circle, rgba(45,106,79,0.2) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5625rem", textDecoration: "none", color: "inherit", zIndex: 1 }}>
          <div style={{ width: 26, height: 26, borderRadius: 6, background: "var(--accent)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: "1rem", letterSpacing: "-0.025em" }}>Legitize</span>
        </Link>

        <div style={{ zIndex: 1 }}>
          <div style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.022em", lineHeight: 1.3, marginBottom: "1.5rem", color: "white" }}>
            Your complete US business<br />
            <span style={{ color: "var(--accent-bright)" }}>license checklist in 2 minutes.</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            {[
              { icon: FileCheck, text: "Every federal, state, and local license mapped" },
              { icon: Lock,      text: "AES-256 encrypted vault — we can't read your files" },
              { icon: Bell,      text: "Renewal alerts at 60, 30, and 7 days before expiry" },
              { icon: FileCheck, text: "Direct .gov links for every license application" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <div style={{
                  width: 20, height: 20, borderRadius: 4, flexShrink: 0, marginTop: 1,
                  background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                    <polyline points="2,6 5,9 10,3" stroke="var(--accent-bright)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={{ color: "rgba(255,255,255,0.55)", fontSize: "0.875rem", lineHeight: 1.6 }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "0.75rem", fontFamily: "'DM Mono', monospace", zIndex: 1 }}>
          Free to start · No credit card · Not legal advice
        </div>
      </div>

      {/* ── RIGHT — form ───────────────────────────────────── */}
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "2rem", background: "var(--bg)",
      }}>
        <div className="anim-fade-up" style={{ width: "100%", maxWidth: 390 }}>

          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.3125rem" }}>
              Create your account
            </h1>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>Free. No credit card.</p>
          </div>

          {error && (
            <div className="anim-slide-d" style={{
              background: "var(--red-subtle)", border: "1px solid var(--red-line)",
              borderRadius: "var(--r-sm)", padding: "0.75rem 1rem",
              marginBottom: "1.375rem", fontSize: "0.875rem", color: "var(--red)",
              display: "flex", alignItems: "center", gap: "0.5rem",
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div>
              <label className="field-label" htmlFor="name">Full name</label>
              <input id="name" type="text" className="input" value={name}
                onChange={(e) => setName(e.target.value)} placeholder="Jane Smith" required autoFocus />
            </div>
            <div>
              <label className="field-label" htmlFor="email">Work email</label>
              <input id="email" type="email" className="input" value={email}
                onChange={(e) => setEmail(e.target.value)} placeholder="jane@company.com" required />
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <div style={{ position: "relative" }}>
                <input id="password" type={showPw ? "text" : "password"} className="input"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters" required style={{ paddingRight: "2.75rem" }} />
                <button type="button" onClick={() => setShowPw((s) => !s)} style={{
                  position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer", color: "var(--text-3)",
                  display: "flex", padding: "0.25rem", transition: "color 0.13s",
                }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-3)")}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {password.length > 0 && (
                <div className="anim-fade-in" style={{ marginTop: "0.4375rem" }}>
                  <div style={{ display: "flex", gap: "3px", marginBottom: "0.1875rem" }}>
                    {[1,2,3].map((i) => (
                      <div key={i} style={{ flex:1, height:2, borderRadius:2, background: i <= pwStrength ? strengthColor : "var(--border)", transition: "background 0.25s" }} />
                    ))}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: strengthColor, fontFamily: "'DM Mono', monospace", transition: "color 0.25s" }}>{strengthLabel}</div>
                </div>
              )}
            </div>

            <button type="submit" className="btn-primary" disabled={loading}
              style={{ width: "100%", justifyContent: "center", padding: "0.75rem", marginTop: "0.25rem" }}>
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> Creating account...</>
                : <>Create account <ArrowRight size={15} /></>}
            </button>
          </form>

          <p style={{ marginTop: "0.875rem", color: "var(--text-3)", fontSize: "0.8125rem", textAlign: "center", lineHeight: 1.6 }}>
            By signing up you agree to our{" "}
            <Link href="/terms" style={{ color: "var(--text-2)", textDecoration: "none", borderBottom: "1px solid var(--border-2)" }}>Terms</Link>
            {" "}and{" "}
            <Link href="/privacy" style={{ color: "var(--text-2)", textDecoration: "none", borderBottom: "1px solid var(--border-2)" }}>Privacy Policy</Link>.
          </p>

          <p style={{ marginTop: "0.875rem", color: "var(--text-3)", fontSize: "0.875rem", textAlign: "center" }}>
            Already have an account?{" "}
            <Link href="/login" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>Sign in →</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
