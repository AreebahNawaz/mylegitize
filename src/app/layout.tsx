import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Bricolage_Grotesque, Instrument_Serif, Geist, JetBrains_Mono } from "next/font/google";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Providers from "./providers";
import "./globals.css";
import "./styles/cinema.css";
import "./styles/app.css";
import "./styles/vault.css";

const display = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const sans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const BASE_URL = process.env.NEXTAUTH_URL ?? "https://legitize.app";
const DESCRIPTION =
  "Know exactly which federal, state, and local licenses your US business needs. Track renewals, store documents with client-side AES-256 encryption, and get notified before anything expires.";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Legitize — Business License & Compliance Tracker",
    template: "%s — Legitize",
  },
  description: DESCRIPTION,
  keywords: [
    "business license",
    "compliance tracker",
    "US business permits",
    "license renewal",
    "small business compliance",
    "document vault",
  ],
  applicationName: "Legitize",
  authors: [{ name: "Legitize" }],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Legitize",
    title: "Legitize — Business License & Compliance Tracker",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Legitize — Business License & Compliance Tracker",
    description: DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#08080a",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
