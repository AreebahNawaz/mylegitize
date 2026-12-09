"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { AuthShell, passwordStrength } from "@/components/auth-shell";
import { Icon } from "@/components/icons";

type Field = "name" | "email" | "password";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [shaking, setShaking] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = passwordStrength(password);

  function validate(): boolean {
    const errs: Partial<Record<Field, string>> = {};
    if (name.trim().length < 2) errs.name = "Enter your name (at least 2 characters).";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Enter a valid email address.";
    if (password.length < 8) errs.password = "Use at least 8 characters.";
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!validate()) {
      setShaking(true);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        setError(body.error ?? "Registration failed. Please try again.");
        setShaking(true);
        setLoading(false);
        return;
      }
      const login = await signIn("credentials", { email: email.trim(), password, redirect: false });
      if (!login || login.error) {
        router.push("/login");
        return;
      }
      router.replace("/onboarding");
      router.refresh();
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      setShaking(true);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={
        <>
          Open your <em>file.</em>
        </>
      }
      subtitle="Create a free account — your checklist is two minutes away."
      aside={{
        heading: (
          <>
            Every permit you need, <em>on one page.</em>
          </>
        ),
        points: [
          "Tailored to your type, structure and location",
          "Direct links to every official portal",
          "Documents encrypted before they leave your device",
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
          <label className="field__label" htmlFor="name">
            Full name
          </label>
          <input
            id="name"
            className="input"
            autoComplete="name"
            placeholder="Alex Johnson"
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={fieldErrors.name ? true : undefined}
            aria-describedby={fieldErrors.name ? "name-err" : undefined}
            autoFocus
          />
          {fieldErrors.name && <span className="field__error" id="name-err">{fieldErrors.name}</span>}
        </div>
        <div className="field">
          <label className="field__label" htmlFor="email">
            Work email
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
            aria-invalid={fieldErrors.email ? true : undefined}
            aria-describedby={fieldErrors.email ? "email-err" : undefined}
          />
          {fieldErrors.email && <span className="field__error" id="email-err">{fieldErrors.email}</span>}
        </div>
        <div className="field">
          <label className="field__label" htmlFor="password">
            Password {strength.label && <small>{strength.label}</small>}
          </label>
          <div className="input-wrap">
            <input
              id="password"
              className="input"
              type={showPw ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={fieldErrors.password ? true : undefined}
              aria-describedby="pw-meter"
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
          <div className="pw-meter" id="pw-meter" data-score={strength.score} aria-hidden="true">
            {[1, 2, 3, 4].map((n) => (
              <span key={n} className={n <= strength.score ? "is-on" : ""} />
            ))}
          </div>
          {fieldErrors.password && <span className="field__error">{fieldErrors.password}</span>}
        </div>
        <button type="submit" className="btn btn--ink btn--lg btn--block" disabled={loading}>
          {loading ? (
            <>
              <Icon name="loader" size={17} className="spin" /> Creating account…
            </>
          ) : (
            <>
              Create account <Icon name="arrow-right" size={17} className="icon--nudge" />
            </>
          )}
        </button>
        <p className="auth-form__legal">
          By continuing you agree to our{" "}
          <Link href="/terms" className="link">Terms</Link> and{" "}
          <Link href="/privacy" className="link">Privacy Policy</Link>.
        </p>
      </form>
      <p className="auth__switch">
        Already have an account?{" "}
        <Link href="/login" className="link link--sig">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
