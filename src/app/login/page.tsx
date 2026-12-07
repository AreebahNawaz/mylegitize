"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight, Shield, Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [focused, setFocused]   = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error === "TooManyRequests") {
      setError("Too many sign-in attempts. Please wait 15 minutes and try again.");
    } else if (res?.error) {
      setError("Incorrect email or password.");
    } else {
      router.push("/dashboard");
    }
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
        {/* decorative corner glow */}
        <div style={{
          position: "absolute", bottom: -60, left: -60, width: 240, height: 240,
          background: "radial-gradient(circle, rgba(192,138,80,0.08) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />

        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5625rem", textDecoration: "none", color: "inherit" }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: "1.0625rem", letterSpacing: "-0.025em" }}>Legitize</span>
        </Link>

        <div>
          <div style={{ fontSize: "1.3125rem", fontWeight: 800, letterSpacing: "-0.022em", lineHeight: 1.3, marginBottom: "1.25rem" }}>
            Your compliance calendar.<br />
            <span style={{ color: "var(--accent)" }}>It watches for you.</span>
          </div>
          <div style={{ color: "var(--text-2)", fontSize: "0.9375rem", lineHeight: 1.75, marginBottom: "2rem" }}>
            Every federal, state, and local license your business needs — tracked, stored encrypted, and renewed on time.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
            {[
              "Covers all 50 states and federal requirements",
              "AES-256 encryption — we cannot read your files",
              "Automatic renewal alerts at 60, 30, and 7 days",
              "Direct links to official .gov renewal portals",
            ].map((item) => (
              <div key={item} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <div style={{
                  width: 18, height: 18, flexShrink: 0, marginTop: 1,
                  background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
                  borderRadius: "3px",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
                    <polyline points="2,6 5,9 10,3" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
        background: "radial-gradient(ellipse 60% 50% at 60% 40%, rgba(192,138,80,0.04) 0%, transparent 70%)",
      }}>
        <div className="anim-fade-up" style={{ width: "100%", maxWidth: 380 }}>

          <div style={{ marginBottom: "2.25rem" }}>
            <h1 style={{ fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.375rem" }}>
              Welcome back
            </h1>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>
              Sign in to your compliance dashboard
            </p>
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
              <label className="field-label" htmlFor="email">Email</label>
              <input
                id="email" type="email" className="input"
                value={email} onChange={(e) => setEmail(e.target.value)}
                onFocus={() => setFocused("email")} onBlur={() => setFocused(null)}
                placeholder="you@company.com" required autoFocus
              />
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <div style={{ position: "relative" }}>
                <input
                  id="password" type={showPw ? "text" : "password"} className="input"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  onFocus={() => setFocused("password")} onBlur={() => setFocused(null)}
                  placeholder="••••••••" required
                  style={{ paddingRight: "2.75rem" }}
                />
                <button type="button" onClick={() => setShowPw((s) => !s)} style={{
                  position: "absolute", right: "0.75rem", top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", cursor: "pointer", color: "var(--text-3)",
                  display: "flex", alignItems: "center", padding: "0.25rem",
                  transition: "color 0.15s",
                }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.color = "var(--text-3)")}
                >
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-primary" disabled={loading}
              style={{ width: "100%", justifyContent: "center", padding: "0.75rem", marginTop: "0.25rem" }}>
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> Signing in...</>
                : <>Sign in <ArrowRight size={15} /></>}
            </button>
          </form>

          <p style={{ marginTop: "1.375rem", color: "var(--text-3)", fontSize: "0.875rem", textAlign: "center" }}>
            No account?{" "}
            <Link href="/register" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600,
              borderBottom: "1px solid var(--accent-line)", paddingBottom: "1px",
              transition: "border-color 0.15s",
            }}>
              Create one free
            </Link>
          </p>

          <div style={{
            marginTop: "2.25rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)",
            display: "flex", alignItems: "center", gap: "0.5rem",
          }}>
            <Shield size={12} color="var(--text-3)" />
            <span style={{ fontSize: "0.75rem", color: "var(--text-3)", fontFamily: "'DM Mono', monospace" }}>
              Your data is encrypted and never shared
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
