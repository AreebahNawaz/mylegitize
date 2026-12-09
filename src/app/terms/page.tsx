import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of Service" };

const SECTIONS = [
  { title: "1. Acceptance", body: "By accessing or using Legitize, you agree to be bound by these Terms of Service. If you do not agree, do not use the service." },
  { title: "2. Description of service", body: "Legitize provides business license tracking, document storage, and compliance monitoring tools. It is an informational and organisational tool only. It does not constitute legal advice. You should consult a licensed attorney or compliance professional for advice specific to your situation." },
  { title: "3. Not legal advice", body: "The compliance requirements listed in Legitize are compiled from official government sources and are verified periodically. However, regulations change frequently, and Legitize makes no guarantee that the information is current, complete, or applicable to your specific business. Nothing in the platform constitutes legal advice." },
  { title: "4. Document security", body: "Documents uploaded to Legitize are encrypted using AES-256-GCM on your device before transmission. We store encrypted ciphertext only. We do not access, read, or share your documents. You are responsible for maintaining your encryption keys." },
  { title: "5. Account responsibility", body: "You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. Notify us immediately of any unauthorised access." },
  { title: "6. Limitation of liability", body: "To the maximum extent permitted by law, Legitize and its operators shall not be liable for any indirect, incidental, special, or consequential damages arising from your use of the service, including any fines, penalties, or legal costs you may incur." },
  { title: "7. Changes to terms", body: "We may update these Terms from time to time. Continued use of the service after changes are posted constitutes acceptance of the revised Terms." },
  { title: "8. Contact", body: "Questions about these Terms can be directed to legal@legitize.app." },
];

export default function Page() {
  return <LegalPage title="Terms of Service" updated="November 2026" sections={SECTIONS} />;
}
