import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — Legitize",
};

export default function PrivacyPage() {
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
          Privacy Policy
        </h1>
        <p style={{ color: "var(--text-3)", fontSize: "0.875rem", marginBottom: "3rem" }}>
          Last updated: November 2026
        </p>

        {[
          {
            title: "1. What we collect",
            body: "We collect your name, email address, and password hash when you register. We collect the business profile information you enter during onboarding (business type, state, city, activities). We do not collect payment information.",
          },
          {
            title: "2. How we use it",
            body: "Your account information is used solely to operate the service — to authenticate you, generate your compliance checklist, and send renewal reminder emails you have opted into. We do not sell, rent, or share your information with third parties for marketing.",
          },
          {
            title: "3. Document storage and encryption",
            body: "Documents you upload are encrypted on your device using AES-256-GCM before they are transmitted to our servers. We store only the encrypted ciphertext. We do not possess the decryption key and cannot read your documents under any circumstances.",
          },
          {
            title: "4. No AI training",
            body: "Your documents, business data, and account information are never used to train machine learning models — by us or any third party. We do not use AI to process your uploaded documents.",
          },
          {
            title: "5. Data retention",
            body: "Your data is retained for as long as your account is active. You may request deletion of your account and all associated data at any time by contacting privacy@legitize.app. Deletion is processed within 30 days.",
          },
          {
            title: "6. Access logs",
            body: "We maintain logs of document access events (view, download, share) including timestamp and IP address. These logs are visible to you in the platform and are used to detect unauthorised access.",
          },
          {
            title: "7. Cookies and sessions",
            body: "We use a single secure, HTTP-only session cookie to maintain your authenticated session. We do not use tracking cookies or third-party advertising cookies.",
          },
          {
            title: "8. Third-party services",
            body: "We use a PostgreSQL database provider to store your data. We use Google Fonts for typography (font files are served by Google; no personal data is transmitted). We use no advertising or analytics third parties.",
          },
          {
            title: "9. Your rights",
            body: "You have the right to access, correct, or delete your personal data. Contact privacy@legitize.app to exercise these rights. For users in California, additional rights apply under CCPA.",
          },
          {
            title: "10. Contact",
            body: "Privacy questions or requests: privacy@legitize.app.",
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
