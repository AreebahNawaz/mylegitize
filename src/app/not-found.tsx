import Link from "next/link";

export default function NotFound() {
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
            color: "var(--text-3)",
            marginBottom: "1.25rem",
          }}
        >
          404
        </div>
        <h1
          style={{
            fontSize: "1.625rem",
            fontWeight: 800,
            letterSpacing: "-0.022em",
            marginBottom: "0.75rem",
          }}
        >
          Page not found
        </h1>
        <p
          style={{
            color: "var(--text-2)",
            fontSize: "0.9375rem",
            lineHeight: 1.65,
            marginBottom: "2rem",
          }}
        >
          The page you are looking for does not exist or has been moved.
        </p>
        <Link href="/dashboard" className="btn-primary">
          Go to dashboard
        </Link>
      </div>
    </div>
  );
}
