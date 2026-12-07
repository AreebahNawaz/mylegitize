"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight, Eye, EyeOff, Shield } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName]         = useState("");
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const pwStrength = password.length === 0 ? 0 : password.length < 8 ? 1 : password.length < 12 ? 2 : 3;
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

      {/* ── LEFT PANEL ─────────────────────────────────────────── */}
      <div className="auth-panel-left" style={{
        width: 420, flexShrink: 0,
        background: "var(--bg-2)", borderRight: "1px solid var(--border)",
        padding: "2.75rem",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
        position: "relative", overflow: "hidden",
      }}>
        <div style={{
          position: "absolute", top: -60, right: -60, width: 240, height: 240,
          background: "radial-gradient(circle, rgba(192,138,80,0.07) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5625rem", textDecoration: "none", color: "inherit" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: "1.0625rem", letterSpacing: "-0.025em" }}>Legitize</span>
        </Link>

        <div>
          <div style={{ fontSize: "1.3125rem", fontWeight: 800, letterSpacing: "-0.022em", lineHeight: 1.3, marginBottom: "1.5rem" }}>
            Your complete US business<br />
            <span style={{ color: "var(--accent)" }}>license checklist in two minutes.</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.8125rem" }}>
            {[
              "Every federal, state, and local license your business needs",
              "Encrypted vault — we cannot read your documents",
              "Automatic renewal alerts at 60, 30, and 7 days before expiry",
              "Direct .gov links for every application and renewal",
              "Fine exposure calculator — see your risk in dollars",
              "Free to start — no credit card required",
            ].map((item) => (
              <div key={item} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <div style={{
                  width: 18, height: 18, flexShrink: 0, marginTop: 1,
                  background: "var(--green-subtle)", border: "1px solid var(--green-line)",
                  borderRadius: "3px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                    <polyline points="2,6 5,9 10,3" stroke="var(--green)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <span style={{ color: "var(--text-2)", fontSize: "0.875rem", lineHeight: 1.6 }}>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ color: "var(--text-3)", fontSize: "0.75rem", fontFamily: "'DM Mono', monospace" }}>Not legal advice</div>
      </div>

      {/* ── RIGHT PANEL ────────────────────────────────────────── */}
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "2rem",
        background: "radial-gradient(ellipse 60% 50% at 40% 60%, rgba(192,138,80,0.04) 0%, transparent 70%)",
      }}>
        <div className="anim-fade-up" style={{ width: "100%", maxWidth: 400 }}>

          <div style={{ marginBottom: "2.25rem" }}>
            <h1 style={{ fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.375rem" }}>
              Create your account
            </h1>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>Free. No credit card.</p>
          </div>

          {error && (
            <div className="anim-slide-d" style={{
              background: "var(--red-subtle)", border: "1px solid var(--red-line)",
              borderRadius: "var(--r-sm)", padding: "0.8125rem 1rem",
              marginBottom: "1.5rem", fontSize: "0.875rem", color: "var(--red)",
              display: "flex", alignItems: "center", gap: "0.5rem",
            }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
              </svg>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.125rem" }}>
            <div>
              <label className="field-label" htmlFor="name">Full name</label>
              <input id="name" type="text" className="input"
                value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Jane Smith" required autoFocus />
            </div>
            <div>
              <label className="field-label" htmlFor="email">Work email</label>
              <input id="email" type="email" className="input"
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@company.com" required />
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <div style={{ position: "relative" }}>
                <input id="password" type={showPw ? "text" : "password"} className="input"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters" required
                  style={{ paddingRight: "2.75rem" }} />
                <button type="button" onClick={() => setShowPw((s) => !s)} style={{
                  position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer", color: "var(--text-3)",
                  display: "flex", alignItems: "center", padding: "0.25rem", transition: "color 0.15s",
                }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-3)")}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {/* password strength bar */}
              {password.length > 0 && (
                <div className="anim-fade-in" style={{ marginTop: "0.5rem" }}>
                  <div style={{ display: "flex", gap: "3px", marginBottom: "0.25rem" }}>
                    {[1, 2, 3].map((i) => (
                      <div key={i} style={{
                        flex: 1, height: 2, borderRadius: 2,
                        background: i <= pwStrength ? strengthColor : "var(--surface-2)",
                        transition: "background 0.3s",
                      }} />
                    ))}
                  </div>
                  <div style={{ fontSize: "0.75rem", color: strengthColor, fontFamily: "'DM Mono', monospace", transition: "color 0.3s" }}>
                    {strengthLabel}
                  </div>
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

          <p style={{ marginTop: "1.125rem", color: "var(--text-3)", fontSize: "0.8125rem", textAlign: "center", lineHeight: 1.65 }}>
            By signing up you agree to our{" "}
            <Link href="/terms" style={{ color: "var(--text-2)", textDecoration: "none", borderBottom: "1px solid var(--border-2)", paddingBottom: "1px" }}>Terms</Link>
            {" "}and{" "}
            <Link href="/privacy" style={{ color: "var(--text-2)", textDecoration: "none", borderBottom: "1px solid var(--border-2)", paddingBottom: "1px" }}>Privacy Policy</Link>.
          </p>

          <p style={{ marginTop: "0.875rem", color: "var(--text-3)", fontSize: "0.875rem", textAlign: "center" }}>
            Already have an account?{" "}
            <Link href="/login" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600, borderBottom: "1px solid var(--accent-line)", paddingBottom: "1px" }}>
              Sign in
            </Link>
          </p>

          <div style={{
            marginTop: "2.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)",
            display: "flex", alignItems: "center", gap: "0.5rem",
          }}>
            <Shield size={12} color="var(--text-3)" />
            <span style={{ fontSize: "0.75rem", color: "var(--text-3)", fontFamily: "'DM Mono', monospace" }}>
              Encrypted before upload — we store ciphertext only
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
