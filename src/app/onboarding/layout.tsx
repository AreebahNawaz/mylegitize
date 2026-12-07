import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Set up your business",
  description: "Tell us about your business and we will generate your complete federal, state, and local license checklist.",
  robots: { index: false, follow: false },
};

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
