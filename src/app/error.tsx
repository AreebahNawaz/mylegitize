"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to error reporting service in production
    console.error(error);
  }, [error]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
      }}
    >
      <div style={{ textAlign: "center", maxWidth: 420 }}>
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "0.75rem",
            fontWeight: 600,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: "var(--red)",
            marginBottom: "1.25rem",
          }}
        >
          Error
        </div>
        <h1
          style={{
            fontSize: "1.625rem",
            fontWeight: 800,
            letterSpacing: "-0.022em",
            marginBottom: "0.75rem",
          }}
        >
          Something went wrong
        </h1>
        <p
          style={{
            color: "var(--text-2)",
            fontSize: "0.9375rem",
            lineHeight: 1.65,
            marginBottom: "2rem",
          }}
        >
          An unexpected error occurred. Your data has not been affected.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
          <button className="btn-primary" onClick={reset}>
            Try again
          </button>
          <a href="/dashboard" className="btn-outline">
            Go to dashboard
          </a>
        </div>
        {error.digest && (
          <p
            style={{
              marginTop: "1.5rem",
              color: "var(--text-3)",
              fontSize: "0.75rem",
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            Error ID: {error.digest}
          </p>
        )}
      </div>
    </div>
  );
}
