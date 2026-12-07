import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Your business compliance dashboard — checklist, deadline calendar, document vault, and fine exposure tracker.",
  robots: { index: false, follow: false },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
