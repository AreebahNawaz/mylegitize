import { LogoMark } from "@/components/brand";

export default function Loading() {
  return (
    <div className="state-page" aria-busy="true" aria-label="Loading">
      <div className="loading-seal">
        <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 5" />
          <circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.5" />
        </svg>
        <LogoMark size={44} className="brand-mark" />
      </div>
    </div>
  );
}
