import type { Metadata } from "next";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Providers from "./providers";
import "./globals.css";

const BASE_URL = process.env.NEXTAUTH_URL ?? "https://legitize.app";

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "Legitize — US Business License & Compliance Tracker",
    template: "%s — Legitize",
  },
  description:
    "Know exactly which federal, state, and local licenses your US business needs. Track renewals, store documents with AES-256 encryption, and get notified before anything expires.",
  keywords: [
    "business license",
    "compliance tracker",
    "US business permits",
    "license renewal",
    "small business compliance",
    "federal licenses",
    "state business license",
    "EIN registration",
    "sales tax permit",
  ],
  authors: [{ name: "Legitize" }],
  creator: "Legitize",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: BASE_URL,
    siteName: "Legitize",
    title: "Legitize — US Business License & Compliance Tracker",
    description:
      "Generate your complete US business license checklist in two minutes. Track renewals, store documents securely, and never miss a deadline.",
    images: [
      {
        url: `${BASE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Legitize — Business License & Compliance Tracker",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Legitize — US Business License & Compliance Tracker",
    description:
      "Generate your complete US business license checklist in two minutes. Track renewals, store documents securely, and never miss a deadline.",
    images: [`${BASE_URL}/og-image.png`],
    creator: "@legitizeapp",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: BASE_URL,
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;0,9..40,800;0,9..40,900;1,9..40,400&family=DM+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body>
        <Providers session={session}>{children}</Providers>
      </body>
    </html>
  );
}
