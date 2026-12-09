"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { Icon } from "@/components/icons";
import { addDays, daysUntil, formatDate, formatMonthShort } from "@/lib/dates";
import type { DocumentSummaryDTO } from "@/lib/types";
import { CertificateCard, docState } from "@/components/vault/certificate-card";

/* ═══════════════════════════════════════════════════════════════════════════
   Shelf — a 3D coverflow of certificates
═══════════════════════════════════════════════════════════════════════════ */

export function VaultShelf({
  docs,
  ruleNames,
  freshId,
  onOpen,
}: {
  docs: DocumentSummaryDTO[];
  ruleNames: Map<string, string>;
  freshId: string | null;
  onOpen: (d: DocumentSummaryDTO) => void;
}) {
  const [active, setActive] = useState(0);
  const drag = useRef<{ x: number; moved: boolean } | null>(null);
  const wheelLock = useRef(0);

  useEffect(() => {
    if (freshId) {
      const i = docs.findIndex((d) => d.id === freshId);
      if (i >= 0) setActive(i);
    }
  }, [freshId, docs]);

  useEffect(() => {
    if (active > docs.length - 1) setActive(Math.max(0, docs.length - 1));
  }, [docs.length, active]);

  const go = (d: number) => setActive((a) => Math.max(0, Math.min(docs.length - 1, a + d)));

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "Enter" && docs[active]) {
      onOpen(docs[active]);
    }
  }

  const current = docs[active];

  return (
    <div className="shelf">
      <div
        className="shelf__stage"
        tabIndex={0}
        role="listbox"
        aria-label="Document shelf — use arrow keys to browse, Enter to open"
        aria-activedescendant={current ? `shelf-${current.id}` : undefined}
        onKeyDown={onKey}
        onWheel={(e) => {
          const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
          if (!delta) return;
          const now = Date.now();
          if (now - wheelLock.current < 220) return;
          wheelLock.current = now;
          go(delta > 0 ? 1 : -1);
        }}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 60) {
            go(dx < 0 ? 1 : -1);
            d.x = e.clientX;
            d.moved = true;
          }
        }}
        onPointerUp={() => {
          setTimeout(() => (drag.current = null), 0);
        }}
        onPointerLeave={() => {
          drag.current = null;
        }}
      >
        {docs.map((d, i) => {
          const off = i - active;
          const abs = Math.abs(off);
          if (abs > 4) return null;
          return (
            <div
              key={d.id}
              id={`shelf-${d.id}`}
              role="option"
              aria-selected={off === 0}
              className={`shelf__item${off === 0 ? " is-active" : ""}`}
              style={
                {
                  "--off": off,
                  "--abs": abs,
                  zIndex: 10 - abs,
                } as CSSProperties
              }
              onClickCapture={(e) => {
                if (drag.current?.moved) {
                  e.stopPropagation();
                  e.preventDefault();
                  return;
                }
                if (off !== 0) {
                  e.stopPropagation();
                  e.preventDefault();
                  setActive(i);
                }
              }}
            >
              <CertificateCard
                doc={d}
                index={0}
                fresh={d.id === freshId}
                ruleName={d.checklistItemId ? ruleNames.get(d.checklistItemId) : undefined}
                onOpen={() => onOpen(d)}
              />
              <div className="shelf__reflection" aria-hidden="true" />
            </div>
          );
        })}
      </div>
      <div className="shelf__controls">
        <button className="icon-btn shelf__nav" onClick={() => go(-1)} disabled={active === 0} aria-label="Previous document">
          <Icon name="chevron-left" size={20} />
        </button>
        <div className="shelf__caption" aria-live="polite">
          {current && (
            <>
              <strong>{current.name}</strong>
              <span className="mono">
                {active + 1} / {docs.length} · {current.expiryDate ? `expires ${formatDate(current.expiryDate)}` : "no expiry"}
              </span>
            </>
          )}
        </div>
        <button className="icon-btn shelf__nav" onClick={() => go(1)} disabled={active >= docs.length - 1} aria-label="Next document">
          <Icon name="chevron-right" size={20} />
        </button>
      </div>
      <div className="shelf__dots" aria-hidden="true">
        {docs.map((d, i) => (
          <span key={d.id} className={`${i === active ? "is-on " : ""}shelf__dot--${docState(d)}`} onClick={() => setActive(i)} />
        ))}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════
   Timeline — validity bars from issue date to expiry
═══════════════════════════════════════════════════════════════════════════ */

const BEFORE = 420;
const AFTER = 420;

export function VaultTimeline({ docs, onOpen }: { docs: DocumentSummaryDTO[]; onOpen: (d: DocumentSummaryDTO) => void }) {
  const span = BEFORE + AFTER;
  const pos = (days: number) => ((Math.max(-BEFORE, Math.min(AFTER, days)) + BEFORE) / span) * 100;

  const months: { label: string; left: number }[] = [];
  const start = addDays(new Date(), -BEFORE);
  const cursor = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  for (let k = 0; k < 40; k++) {
    const d = daysUntil(cursor);
    if (d > AFTER) break;
    if (cursor.getMonth() % 3 === 0) months.push({ label: `${formatMonthShort(cursor)} ’${String(cursor.getFullYear()).slice(2)}`, left: pos(d) });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const sorted = [...docs].sort((a, b) => {
    const ax = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
    const bx = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
    return ax - bx;
  });

  return (
    <div className="vtl">
      <div className="vtl__axis" aria-hidden="true">
        {months.map((m) => (
          <span key={`${m.label}-${m.left}`} style={{ left: `${m.left}%` }}>
            {m.label}
          </span>
        ))}
      </div>
      <div className="vtl__rows">
        <span className="vtl__today" style={{ left: `calc(var(--vtl-label) + (100% - var(--vtl-label)) * ${(pos(0) / 100).toFixed(4)})` }}>
          <em>Today</em>
        </span>
        {sorted.map((d, i) => {
          const from = daysUntil(d.issuedDate ?? d.uploadedAt);
          const to = d.expiryDate ? daysUntil(d.expiryDate) : AFTER;
          const left = pos(from);
          const width = Math.max(1.5, pos(to) - left);
          const state = docState(d);
          return (
            <button key={d.id} className={`vtl__row vtl__row--${state}`} style={{ "--i": i } as CSSProperties} onClick={() => onOpen(d)}>
              <span className="vtl__label">
                <strong>{d.name}</strong>
                <span className="mono">{d.expiryDate ? formatDate(d.expiryDate) : "No expiry"}</span>
              </span>
              <span className="vtl__lane">
                <span className={`vtl__bar${d.expiryDate ? "" : " is-open"}`} style={{ left: `${left}%`, width: `${width}%` }}>
                  {d.expiryDate && <i className="vtl__end" />}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
