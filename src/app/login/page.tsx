"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { Icon } from "@/components/icons";

const DEMO = { email: "demo@legitize.app", password: "demo1234" };

/** Only allow same-origin relative redirects. */
function safeCallback(raw: string | null): string {
  if (!raw) return "/dashboard";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/dashboard";
    const path = `${url.pathname}${url.search}${url.hash}`;
    return path.startsWith("/login") || path.startsWith("/register") ? "/dashboard" : path;
  } catch {
    return "/dashboard";
  }
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState("");
  const [shaking, setShaking] = useState(false);
  const [loading, setLoading] = useState<"form" | "demo" | null>(null);
  const callbackRef = useRef("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    callbackRef.current = safeCallback(params.get("callbackUrl"));
    if (params.get("demo") === "1") {
      setEmail(DEMO.email);
      setPassword(DEMO.password);
    }
    if (params.get("error")) setError("Your session ended. Please sign in again.");
  }, []);

  async function authenticate(creds: { email: string; password: string }, mode: "form" | "demo") {
    setError("");
    setLoading(mode);
    try {
      const res = await signIn("credentials", { ...creds, redirect: false });
      if (!res || res.error) {
        setError(
          res?.error === "TooManyRequests"
            ? "Too many sign-in attempts. Please wait 15 minutes and try again."
            : "That email and password don't match an account.",
        );
        setShaking(true);
        setLoading(null);
        return;
      }
      router.replace(callbackRef.current);
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setShaking(true);
      setLoading(null);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      setShaking(true);
      return;
    }
    void authenticate({ email: email.trim(), password }, "form");
  }

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    setCaps(e.getModifierState?.("CapsLock") ?? false);
  }

  return (
    <AuthShell
      title={
        <>
          Welcome <em>back.</em>
        </>
      }
      subtitle="Sign in to your compliance dashboard."
      aside={{
        heading: (
          <>
            Your licenses, <em>watched</em> while you run the business.
          </>
        ),
        points: [
          "Checklist across federal, state, county and city",
          "Renewal reminders at 60, 30 and 7 days",
          "Zero-knowledge document vault",
        ],
      }}
    >
      <form className={`auth-form${shaking ? " shake" : ""}`}
        onAnimationEnd={(e) => e.target === e.currentTarget && setShaking(false)} onSubmit={onSubmit} noValidate>
        {error && (
          <div className="notice notice--danger" role="alert">
            <Icon name="alert-circle" size={16} /> {error}
          </div>
        )}
        <div className="field">
          <label className="field__label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            className="input"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={!!error && !email ? true : undefined}
            autoFocus
          />
        </div>
        <div className="field">
          <label className="field__label" htmlFor="password">
            Password
            {caps && (
              <small className="caps-warn">
                <Icon name="alert" size={12} /> Caps Lock is on
              </small>
            )}
          </label>
          <div className="input-wrap">
            <input
              id="password"
              className="input"
              type={showPw ? "text" : "password"}
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyUp={onKey}
              onKeyDown={onKey}
            />
            <button
              type="button"
              className="input-wrap__btn"
              onClick={() => setShowPw((s) => !s)}
              aria-label={showPw ? "Hide password" : "Show password"}
            >
              <Icon name={showPw ? "eye-off" : "eye"} size={17} />
            </button>
          </div>
        </div>
        <button type="submit" className="btn btn--ink btn--lg btn--block" disabled={loading !== null}>
          {loading === "form" ? (
            <>
              <Icon name="loader" size={17} className="spin" /> Signing in…
            </>
          ) : (
            <>
              Sign in <Icon name="arrow-right" size={17} className="icon--nudge" />
            </>
          )}
        </button>
        <div className="auth-form__or">
          <span>or</span>
        </div>
        <button
          type="button"
          className="btn btn--line btn--lg btn--block demo-btn"
          disabled={loading !== null}
          onClick={() => {
            setEmail(DEMO.email);
            setPassword(DEMO.password);
            void authenticate(DEMO, "demo");
          }}
        >
          {loading === "demo" ? <Icon name="loader" size={17} className="spin" /> : <Icon name="sparkle" size={17} />}
          Explore with the demo account
        </button>
      </form>
      <p className="auth__switch">
        New to Legitize?{" "}
        <Link href="/register" className="link link--sig">
          Create a free account
        </Link>
      </p>
    </AuthShell>
  );
}
