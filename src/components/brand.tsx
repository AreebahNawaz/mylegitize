import Link from "next/link";

/** Serrated notary-seal edge, computed once at module load. */
const SEAL_EDGE = (() => {
  const teeth = 20;
  let d = "";
  for (let i = 0; i <= teeth * 2; i++) {
    const a = (i / (teeth * 2)) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 15.5 : 13.6;
    const x = 16 + Math.cos(a) * r;
    const y = 16 + Math.sin(a) * r;
    d += `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`;
  }
  return `${d}Z`;
})();

export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <path d={SEAL_EDGE} fill="var(--seal-fill, var(--ink))" />
      <circle cx="16" cy="16" r="10.6" fill="none" stroke="var(--seal-ink, var(--paper))" strokeWidth="0.8" opacity="0.55" />
      <path
        d="M12.4 10.2v11.2h7.6"
        fill="none"
        stroke="var(--seal-ink, var(--paper))"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="20.4" cy="11.4" r="1.5" fill="var(--sig-bright)" />
    </svg>
  );
}

export function Logo({ href = "/", tone = "ink" }: { href?: string; tone?: "ink" | "paper" }) {
  return (
    <Link href={href} className={`logo logo--${tone}`} aria-label="Legitize home">
      <LogoMark />
      <span className="logo__word">Legitize</span>
    </Link>
  );
}
