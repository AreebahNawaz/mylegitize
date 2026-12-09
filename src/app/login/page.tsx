"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowRight, Eye, EyeOff, FileCheck, Bell, Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]     = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setLoading(true);
    const res = await signIn("credentials", { email, password, redirect: false });
    setLoading(false);
    if (res?.error === "TooManyRequests") {
      setError("Too many sign-in attempts. Please wait 15 minutes.");
    } else if (res?.error) {
      setError("Incorrect email or password.");
    } else {
      router.push("/dashboard");
    }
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
        {/* BG texture */}
        <div style={{
          position: "absolute", bottom: -100, right: -100, width: 320, height: 320,
          background: "radial-gradient(circle, rgba(45,106,79,0.25) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div style={{
          position: "absolute", top: -60, left: -60, width: 200, height: 200,
          background: "radial-gradient(circle, rgba(255,255,255,0.03) 0%, transparent 70%)",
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
          <div style={{ fontSize: "1.25rem", fontWeight: 800, letterSpacing: "-0.022em", lineHeight: 1.3, marginBottom: "1.25rem", color: "white" }}>
            Your compliance calendar.<br />
            <span style={{ color: "var(--accent-bright)" }}>It watches for you.</span>
          </div>
          <div style={{ color: "rgba(255,255,255,0.45)", fontSize: "0.9375rem", lineHeight: 1.75, marginBottom: "2rem" }}>
            Every federal, state, and local license your business needs — tracked, stored encrypted, and renewed on time.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {[
              { icon: FileCheck, text: "Complete license checklist for all 50 states" },
              { icon: Lock,      text: "AES-256 encryption — we cannot read your files" },
              { icon: Bell,      text: "Renewal alerts at 60, 30, and 7 days before expiry" },
            ].map(({ icon: Icon, text }) => (
              <div key={text} style={{ display: "flex", gap: "0.75rem", alignItems: "flex-start" }}>
                <div style={{
                  width: 28, height: 28, flexShrink: 0, borderRadius: 6,
                  background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.1)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon size={13} color="rgba(255,255,255,0.6)" strokeWidth={2} />
                </div>
                <span style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.875rem", lineHeight: 1.55, paddingTop: 4 }}>{text}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ color: "rgba(255,255,255,0.2)", fontSize: "0.75rem", fontFamily: "'DM Mono', monospace", zIndex: 1 }}>
          Not legal advice
        </div>
      </div>

      {/* ── RIGHT — form ───────────────────────────────────── */}
      <div style={{
        flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
        padding: "2rem", background: "var(--bg)",
      }}>
        <div className="anim-fade-up" style={{ width: "100%", maxWidth: 380 }}>

          <div style={{ marginBottom: "2rem" }}>
            <h1 style={{ fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.3125rem" }}>
              Welcome back
            </h1>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>
              Sign in to your compliance dashboard
            </p>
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
              <label className="field-label" htmlFor="email">Email</label>
              <input id="email" type="email" className="input"
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com" required autoFocus />
            </div>
            <div>
              <label className="field-label" htmlFor="password">Password</label>
              <div style={{ position: "relative" }}>
                <input id="password" type={showPw ? "text" : "password"} className="input"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" required style={{ paddingRight: "2.75rem" }} />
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
            </div>

            <button type="submit" className="btn-primary" disabled={loading}
              style={{ width: "100%", justifyContent: "center", padding: "0.75rem", marginTop: "0.25rem" }}>
              {loading
                ? <><Loader2 size={15} className="animate-spin" /> Signing in...</>
                : <>Sign in <ArrowRight size={15} /></>}
            </button>
          </form>

          <p style={{ marginTop: "1.25rem", color: "var(--text-3)", fontSize: "0.875rem", textAlign: "center" }}>
            No account?{" "}
            <Link href="/register" style={{ color: "var(--accent)", textDecoration: "none", fontWeight: 600 }}>
              Create one free →
            </Link>
          </p>

          <div style={{ marginTop: "2rem", paddingTop: "1.25rem", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <Lock size={11} color="var(--text-3)" />
            <span style={{ fontSize: "0.75rem", color: "var(--text-3)", fontFamily: "'DM Mono', monospace" }}>
              Encrypted · Never shared · Not legal advice
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
