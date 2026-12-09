"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/icons";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className="state-page">
      <div className="state-page__inner enter">
        <span className="stamp stamp--animate" style={{ fontSize: 15 }}>
          Void
        </span>
        <h1 className="display">Something tore the page.</h1>
        <p>An unexpected error occurred. Your data hasn&apos;t been affected — try again, or head back to your dashboard.</p>
        <div className="state-page__actions">
          <button className="btn btn--ink" onClick={reset}>
            <Icon name="refresh" size={16} /> Try again
          </button>
          <Link href="/dashboard" className="btn btn--line">
            Go to dashboard
          </Link>
        </div>
        {error.digest && <p className="mono muted" style={{ fontSize: 12 }}>Reference {error.digest}</p>}
      </div>
    </main>
  );
}
