import Link from "next/link";

export const metadata = {
  title: "Terms of Service — Legitize",
};

export default function TermsPage() {
  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <nav style={{
        height: 56, borderBottom: "1px solid var(--border)",
        background: "var(--bg-2)", padding: "0 2rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none", color: "inherit" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
        </Link>
      </nav>

      <div style={{ maxWidth: 720, margin: "0 auto", padding: "3.5rem 1.5rem" }}>
        <div style={{ marginBottom: "0.5rem" }}>
          <span style={{
            fontFamily: "'JetBrains Mono', monospace", fontSize: "0.6875rem",
            fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase",
            color: "var(--text-3)",
          }}>Legal</span>
        </div>
        <h1 style={{ fontSize: "1.875rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.5rem" }}>
          Terms of Service
        </h1>
        <p style={{ color: "var(--text-3)", fontSize: "0.875rem", marginBottom: "3rem" }}>
          Last updated: November 2026
        </p>

        {[
          {
            title: "1. Acceptance",
            body: "By accessing or using Legitize, you agree to be bound by these Terms of Service. If you do not agree, do not use the service.",
          },
          {
            title: "2. Description of service",
            body: "Legitize provides business license tracking, document storage, and compliance monitoring tools. It is an informational and organisational tool only. It does not constitute legal advice. You should consult a licensed attorney or compliance professional for advice specific to your situation.",
          },
          {
            title: "3. Not legal advice",
            body: "The compliance requirements listed in Legitize are compiled from official government sources and are verified periodically. However, regulations change frequently, and Legitize makes no guarantee that the information is current, complete, or applicable to your specific business. Nothing in the platform constitutes legal advice.",
          },
          {
            title: "4. Document security",
            body: "Documents uploaded to Legitize are encrypted using AES-256-GCM on your device before transmission. We store encrypted ciphertext only. We do not access, read, or share your documents. You are responsible for maintaining your encryption keys.",
          },
          {
            title: "5. Account responsibility",
            body: "You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. Notify us immediately of any unauthorised access.",
          },
          {
            title: "6. Limitation of liability",
            body: "To the maximum extent permitted by law, Legitize and its operators shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the service, including any fines, penalties, or legal costs you may incur.",
          },
          {
            title: "7. Changes to terms",
            body: "We may update these Terms from time to time. Continued use of the service after changes are posted constitutes acceptance of the revised Terms.",
          },
          {
            title: "8. Contact",
            body: "Questions about these Terms can be directed to legal@legitize.app.",
          },
        ].map(({ title, body }) => (
          <div key={title} style={{ marginBottom: "2rem" }}>
            <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.5rem", letterSpacing: "-0.01em" }}>
              {title}
            </h2>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", lineHeight: 1.72 }}>{body}</p>
          </div>
        ))}

        <div style={{ marginTop: "3rem", paddingTop: "1.5rem", borderTop: "1px solid var(--border)" }}>
          <Link href="/" style={{ color: "var(--accent)", textDecoration: "none", fontSize: "0.875rem", fontWeight: 500 }}>
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
