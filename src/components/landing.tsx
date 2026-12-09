"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { useCountUp, useInView } from "@/components/motion";
import { encryptFile, generateFileKey, toHex } from "@/lib/crypto";
import { formatUsd } from "@/lib/format";

/* ═══════════════════════════════════════════════════════════════════════════
   Fine exposure calculator
═══════════════════════════════════════════════════════════════════════════ */

const EXPOSURE_ITEMS = [
  { key: "sales", name: "Sales & Use Tax Permit", level: "State", penalty: 25000, have: true },
  { key: "tabc", name: "Alcoholic Beverage Permit", level: "State", penalty: 25000, have: false },
  { key: "food", name: "Food Establishment Permit", level: "County", penalty: 5000, have: true },
  { key: "coo", name: "Certificate of Occupancy", level: "City", penalty: 2000, have: false },
  { key: "franchise", name: "Franchise Tax Report", level: "State", penalty: 1000, have: true },
  { key: "ein", name: "Employer Identification Number", level: "Federal", penalty: 0, have: true },
];

export function ExposureCalculator() {
  const [have, setHave] = useState<Record<string, boolean>>(
    () => Object.fromEntries(EXPOSURE_ITEMS.map((i) => [i.key, i.have])),
  );
  const [ref, inView] = useInView<HTMLDivElement>();

  const max = EXPOSURE_ITEMS.reduce((s, i) => s + i.penalty, 0);
  const total = EXPOSURE_ITEMS.reduce((s, i) => s + (have[i.key] ? 0 : i.penalty), 0);
  const animated = useCountUp(total, { active: inView, duration: 900 });
  const missing = EXPOSURE_ITEMS.filter((i) => !have[i.key]).length;
  const pct = max ? total / max : 0;

  return (
    <div ref={ref} className="exposure-calc card">
      <div className="exposure-calc__list">
        <div className="exposure-calc__caption">
          <span className="eyebrow eyebrow--plain">12-person restaurant · Austin, TX</span>
          <span className="muted">Toggle what you already have</span>
        </div>
        {EXPOSURE_ITEMS.map((item) => {
          const on = have[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="switch"
              aria-checked={on}
              className={`toggle-row${on ? " is-on" : ""}`}
              onClick={() => setHave((h) => ({ ...h, [item.key]: !h[item.key] }))}
            >
              <span className="toggle-row__switch" aria-hidden="true">
                <span />
              </span>
              <span className="toggle-row__name">
                {item.name}
                <small>{item.level}</small>
              </span>
              <span className={`toggle-row__amt mono${on ? "" : " is-risk"}`}>
                {item.penalty ? `up to ${formatUsd(item.penalty)}` : "—"}
              </span>
            </button>
          );
        })}
      </div>
      <div className="exposure-calc__result">
        <span className="eyebrow eyebrow--plain">If an inspector walked in today</span>
        <div className={`exposure-calc__total display${total === 0 ? " is-zero" : ""}`}>{formatUsd(animated)}</div>
        <div className="exposure-calc__meter" aria-hidden="true">
          <span style={{ transform: `scaleX(${pct})` }} />
        </div>
        <p className="exposure-calc__note">
          {missing === 0 ? (
            <>Fully covered. This is the screen we want you to see.</>
          ) : (
            <>
              <strong>{missing}</strong> {missing === 1 ? "requirement is" : "requirements are"} missing. Legitize lists what
              to file, where, and roughly what it costs.
            </>
          )}
        </p>
        {total === 0 && (
          <span className="stamp stamp--ok stamp--animate exposure-calc__stamp" aria-hidden="true">
            Compliant
          </span>
        )}
        <span className="exposure-calc__fine">Illustrative maximum penalties. Not legal advice.</span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Live cipher — real AES-GCM encryption of whatever you type
═══════════════════════════════════════════════════════════════════════════ */

const CELLS = 48;

export function LiveCipher() {
  const [text, setText] = useState("EIN 83-1234567 · Austin Eats LLC");
  const [cipher, setCipher] = useState<string[]>([]);
  const [supported, setSupported] = useState(true);
  const keyRef = useRef<CryptoKey | null>(null);
  const prevRef = useRef<string[]>([]);
  const [changed, setChanged] = useState<Set<number>>(new Set());

  const plainHex = useMemo(() => toHex(new TextEncoder().encode(text), CELLS), [text]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (typeof crypto === "undefined" || !crypto.subtle) {
        setSupported(false);
        return;
      }
      try {
        if (!keyRef.current) keyRef.current = await generateFileKey();
        const out = await encryptFile(new TextEncoder().encode(text || " "), keyRef.current);
        if (cancelled) return;
        const hex = toHex(out, CELLS);
        const diff = new Set<number>();
        hex.forEach((h, i) => {
          if (prevRef.current[i] !== h) diff.add(i);
        });
        prevRef.current = hex;
        setChanged(diff);
        setCipher(hex);
      } catch {
        if (!cancelled) setSupported(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [text]);

  return (
    <div className="cipher">
      <label className="cipher__input">
        <span className="eyebrow eyebrow--plain">Type anything</span>
        <input
          className="input"
          value={text}
          maxLength={CELLS}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          aria-label="Text to encrypt"
        />
      </label>
      <div className="cipher__grids">
        <div className="cipher__grid-wrap">
          <span className="cipher__label mono">PLAINTEXT · what you have</span>
          <div className="cipher__grid">
            {Array.from({ length: CELLS }, (_, i) => (
              <span key={i} className={plainHex[i] ? "is-on" : ""}>
                {plainHex[i] ?? "··"}
              </span>
            ))}
          </div>
        </div>
        <div className="cipher__arrow" aria-hidden="true">
          <Icon name="key" size={18} />
          <span className="mono">AES-256-GCM</span>
        </div>
        <div className="cipher__grid-wrap">
          <span className="cipher__label mono">CIPHERTEXT · what we store</span>
          <div className="cipher__grid cipher__grid--out">
            {Array.from({ length: CELLS }, (_, i) => (
              <span key={`${i}-${changed.has(i) ? cipher[i] : "s"}`} className={`${cipher[i] ? "is-on" : ""}${changed.has(i) ? " is-flip" : ""}`}>
                {cipher[i] ?? "··"}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="cipher__foot">
        {supported ? (
          <>
            <Icon name="shield-check" size={15} /> This is real encryption, running in your browser right now with a
            random 256-bit key. Change one letter and every byte changes.
          </>
        ) : (
          <>
            <Icon name="info" size={15} /> Your browser blocked the Web Crypto API on this connection. Open the site over
            HTTPS or localhost to see live encryption.
          </>
        )}
      </p>
    </div>
  );
}
