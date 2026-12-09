import Link from "next/link";
import type { CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Reveal } from "@/components/motion";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { ExposureCalculator, LiveCipher } from "@/components/landing";
import { Cinema } from "@/components/cinema/cinema";
import { CursorRing, Scrub } from "@/components/cinema/fx";
import { FinalCta, Manifesto, PortalsRail, VaultCarousel } from "@/components/cinema/sections";

const STEPS: { n: string; icon: IconName; title: string; body: string }[] = [
  { n: "01", icon: "building", title: "Describe it", body: "Type, structure, state, city and what you actually do. Ninety seconds." },
  { n: "02", icon: "file-check", title: "Get the list", body: "Every requirement with the penalty, the cost and the official portal to apply." },
  { n: "03", icon: "lock", title: "Seal the proof", body: "Drop permits into the vault. Encrypted on your device before upload." },
  { n: "04", icon: "bell", title: "Forget the calendar", body: "Countdowns, reminders and rule-change alerts keep watch for you." },
];

export default function LandingPage() {
  return (
    <>
      <CursorRing />
      <SiteHeader />
      <main id="main" className="landing">
        <Cinema />

        <Manifesto />

        <PortalsRail />

        {/* ── Vault showcase ─────────────────────────────────────── */}
        <section className="showcase" id="vault">
          <div className="container showcase__grid">
            <Reveal className="showcase__copy">
              <span className="eyebrow">The Vault</span>
              <h2 className="display">
                A vault you can <em>actually</em> spin.
              </h2>
              <p>
                Every certificate in your archive, rendered as the real thing — rosettes, serials, expiry stamps. Sort it as a
                shelf, a grid or a timeline. Open one and it&apos;s decrypted right there in your browser, then wiped from
                memory when you lock.
              </p>
              <ul className="showcase__points">
                <li><Icon name="key" size={16} /> Your passphrase never leaves the device</li>
                <li><Icon name="fingerprint" size={16} /> SHA-256 fingerprint for every file</li>
                <li><Icon name="activity" size={16} /> A private ledger of every access</li>
                <li><Icon name="clock" size={16} /> Auto-locks after 10 idle minutes</li>
              </ul>
            </Reveal>
            <Reveal index={1}>
              <VaultCarousel />
            </Reveal>
          </div>
          <div className="container">
            <Reveal className="showcase__cipher">
              <LiveCipher />
            </Reveal>
          </div>
        </section>

        {/* ── Fine exposure ──────────────────────────────────────── */}
        <section className="section" id="exposure">
          <div className="container">
            <Reveal className="section__head section__head--split">
              <div>
                <span className="eyebrow">Fine exposure</span>
                <h2 className="display">
                  What would an inspection <em>cost you today?</em>
                </h2>
              </div>
              <p>Flip the switches. Every gap is priced at its maximum penalty so you know which filing to chase first.</p>
            </Reveal>
            <Reveal index={1}>
              <ExposureCalculator />
            </Reveal>
          </div>
        </section>

        {/* ── Steps ──────────────────────────────────────────────── */}
        <Scrub className="steps-band" id="how">
          <div className="container">
            <span className="eyebrow">Four moves</span>
            <h2 className="display steps-band__title">
              From chaos to <em>compliant</em> before your coffee cools.
            </h2>
            <ol className="steps-band__list">
              {STEPS.map((s, i) => (
                <li key={s.n} className="step-card" style={{ "--i": i } as CSSProperties}>
                  <span className="step-card__n">{s.n}</span>
                  <span className="step-card__icon">
                    <Icon name={s.icon} size={20} />
                  </span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
            <div className="steps-band__cta">
              <Link href="/register" className="btn btn--ink btn--lg">
                Start the clock <Icon name="arrow-right" size={17} className="icon--nudge" />
              </Link>
            </div>
          </div>
        </Scrub>

        <FinalCta />
      </main>
      <SiteFooter />
    </>
  );
}
