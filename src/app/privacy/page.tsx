import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy Policy" };

const SECTIONS = [
  { title: "1. What we collect", body: "We collect your name, email address, and password hash when you register. We collect the business profile information you enter during onboarding (business type, state, city, activities). We do not collect payment information." },
  { title: "2. How we use it", body: "Your account information is used solely to operate the service \u2014 to authenticate you, generate your compliance checklist, and send renewal reminder emails you have opted into. We do not sell, rent, or share your information with third parties for marketing." },
  { title: "3. Document storage and encryption", body: "Documents you upload are encrypted on your device using AES-256-GCM before they are transmitted to our servers. We store only the encrypted ciphertext. We do not possess the decryption key and cannot read your documents under any circumstances." },
  { title: "4. No AI training", body: "Your documents, business data, and account information are never used to train machine learning models \u2014 by us or any third party. We do not use AI to process your uploaded documents." },
  { title: "5. Data retention", body: "Your data is retained for as long as your account is active. You may request deletion of your account and all associated data at any time by contacting privacy@legitize.app. Deletion is processed within 30 days." },
  { title: "6. Access logs", body: "We maintain logs of document access events (view, download, share) including timestamp and IP address. These logs are visible to you in the platform and are used to detect unauthorised access." },
  { title: "7. Cookies and sessions", body: "We use a single secure, HTTP-only session cookie to maintain your authenticated session. We do not use tracking cookies or third-party advertising cookies." },
  { title: "8. Third-party services", body: "We use a PostgreSQL database provider to store your data. We use Google Fonts for typography (font files are served by Google; no personal data is transmitted). We use no advertising or analytics third parties." },
  { title: "9. Your rights", body: "You have the right to access, correct, or delete your personal data. Contact privacy@legitize.app to exercise these rights. For users in California, additional rights apply under CCPA." },
  { title: "10. Contact", body: "Privacy questions or requests: privacy@legitize.app." },
];

export default function Page() {
  return <LegalPage title="Privacy Policy" updated="November 2026" sections={SECTIONS} />;
}
