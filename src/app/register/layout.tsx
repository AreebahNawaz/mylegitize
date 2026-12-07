import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create a free Legitize account to generate your US business compliance checklist in two minutes.",
  openGraph: {
    title: "Create your free account — Legitize",
    description: "Generate your complete US business license checklist in two minutes. No credit card required.",
  },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
