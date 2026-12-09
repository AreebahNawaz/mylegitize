"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { Logo } from "@/components/brand";
import { Icon } from "@/components/icons";

const NAV = [
  { href: "/#privacy", label: "Privacy" },
  { href: "/#portals", label: "Official portals" },
  { href: "/#vault", label: "The Vault" },
  { href: "/#exposure", label: "Fine exposure" },
];

/** Public marketing header: transparent at the top, frosted once scrolled, hides on scroll-down. */
export function SiteHeader() {
  const { status } = useSession();
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setScrolled(y > 12);
        setHidden(y > 320 && y > last + 4);
        if (y < last - 4) setHidden(false);
        last = y;
        ticking = false;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    return () => window.removeEventListener("resize", close);
  }, [open]);

  const signedIn = status === "authenticated";

  return (
    <header className={`site-header${scrolled ? " is-scrolled" : ""}${hidden && !open ? " is-hidden" : ""}${open ? " is-open" : ""}`}>
      <div className="container site-header__inner">
        <Logo />
        <nav className="site-header__nav" aria-label="Primary">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="site-header__link">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="site-header__actions">
          {signedIn ? (
            <Link href="/dashboard" className="btn btn--ink btn--sm">
              Open dashboard <Icon name="arrow-right" size={15} className="icon--nudge" />
            </Link>
          ) : (
            <>
              <Link href="/login" className="site-header__link site-header__signin">
                Sign in
              </Link>
              <Link href="/register" className="btn btn--ink btn--sm">
                Get started <Icon name="arrow-right" size={15} className="icon--nudge" />
              </Link>
            </>
          )}
          <button
            className="icon-btn site-header__burger"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label={open ? "Close menu" : "Open menu"}
          >
            <Icon name={open ? "x" : "menu"} size={20} />
          </button>
        </div>
      </div>
      <div className="site-header__sheet" aria-hidden={!open}>
        <div className="container">
          {NAV.map((n, i) => (
            <a
              key={n.href}
              href={n.href}
              className="site-header__sheet-link"
              style={{ transitionDelay: open ? `${60 + i * 40}ms` : "0ms" }}
              onClick={() => setOpen(false)}
              tabIndex={open ? 0 : -1}
            >
              {n.label}
              <Icon name="arrow-up-right" size={18} />
            </a>
          ))}
          {!signedIn && (
            <Link href="/login" className="site-header__sheet-link" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
              Sign in
              <Icon name="arrow-up-right" size={18} />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div className="site-footer__brand">
          <Logo />
          <p>
            Licenses, permits and renewals for US small businesses — tracked, sealed and on time. No AI on your data. No trackers. Ever.
          </p>
        </div>
        <div className="site-footer__cols">
          <div>
            <div className="eyebrow eyebrow--plain">Product</div>
            <a href="/#privacy" className="link">Privacy promise</a>
            <a href="/#vault" className="link">Document vault</a>
            <a href="/#exposure" className="link">Fine exposure</a>
          </div>
          <div>
            <div className="eyebrow eyebrow--plain">Account</div>
            <Link href="/register" className="link">Create account</Link>
            <Link href="/login" className="link">Sign in</Link>
            <Link href="/dashboard" className="link">Dashboard</Link>
          </div>
          <div>
            <div className="eyebrow eyebrow--plain">Legal</div>
            <Link href="/privacy" className="link">Privacy</Link>
            <Link href="/terms" className="link">Terms</Link>
          </div>
        </div>
      </div>
      <div className="container site-footer__base">
        <span suppressHydrationWarning>© {new Date().getFullYear()} Legitize</span>
        <span>Information only — not legal advice.</span>
      </div>
    </footer>
  );
}
