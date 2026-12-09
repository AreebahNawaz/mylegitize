"use client";

import { useMemo, useState, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { useCountUp, useInView } from "@/components/motion";
import { STATUS_LABELS } from "@/lib/constants";
import { formatUsd } from "@/lib/format";
import { scoreFor } from "@/lib/score";
import { hostOf, tierFor } from "@/components/dashboard/mission";
import type { ChecklistItemDTO } from "@/lib/types";

const BAR_COLORS = ["#ff4762", "#ff6a2b", "#ffc23d", "#ff8fa0", "#ffa477", "#ffe08a"];

export function ExposureTab({ items, onReview }: { items: ChecklistItemDTO[]; onReview: () => void }) {
  const risky = useMemo(
    () =>
      items
        .filter((i) => (i.status === "MISSING" || i.status === "EXPIRED") && (i.rule.penaltyAmount ?? 0) > 0)
        .sort((a, b) => (b.rule.penaltyAmount ?? 0) - (a.rule.penaltyAmount ?? 0)),
    [items],
  );
  const covered = items.filter((i) => (i.status === "COMPLIANT" || i.status === "EXPIRING_SOON") && (i.rule.penaltyAmount ?? 0) > 0);
  const [fixed, setFixed] = useState<Record<string, boolean>>({});

  const total = risky.reduce((s, i) => s + (i.rule.penaltyAmount ?? 0), 0);
  const projected = risky.reduce((s, i) => s + (fixed[i.id] ? 0 : i.rule.penaltyAmount ?? 0), 0);
  const avoided = covered.reduce((s, i) => s + (i.rule.penaltyAmount ?? 0), 0);
  const scoreNow = scoreFor(items.map((i) => i.status));
  const scoreAfter = scoreFor(items.map((i) => (fixed[i.id] ? "COMPLIANT" : i.status)));
  const anyFixed = risky.some((i) => fixed[i.id]);

  const [ref, inView] = useInView<HTMLDivElement>();
  const animated = useCountUp(projected, { active: inView, duration: 900 });

  return (
    <div className="exposure" ref={ref}>
      <section className={`fine-hero card${projected === 0 ? " is-clear" : ""}`}>
        <div className="fine-hero__main">
          <span className="eyebrow eyebrow--plain">{anyFixed ? "Exposure after your fixes" : "If an inspector walked in today"}</span>
          <div className="fine-hero__total display">{formatUsd(animated)}</div>
          {anyFixed && total > 0 && (
            <p className="fine-hero__delta">
              <s>{formatUsd(total)}</s> → <b>{formatUsd(projected)}</b> · score {scoreNow} → <b>{scoreAfter}</b> ({tierFor(scoreAfter).name})
            </p>
          )}
          <div className="fine-bar" aria-hidden="true">
            {risky.map((i, idx) => {
              const amt = i.rule.penaltyAmount ?? 0;
              return (
                <span
                  key={i.id}
                  className={fixed[i.id] ? "is-fixed" : ""}
                  style={{ flexGrow: amt, background: BAR_COLORS[idx % BAR_COLORS.length] } as CSSProperties}
                  title={`${i.rule.name}: ${formatUsd(amt)}`}
                />
              );
            })}
            {risky.length === 0 && <span className="is-clear" style={{ flexGrow: 1 }} />}
          </div>
          <p className="fine-hero__lede">
            {total === 0
              ? "Nothing missing or expired carries a penalty. Keep the vault current and this stays at zero."
              : "Toggle a gap to see what fixing it does to your exposure and score. Then go fix it — every item links to the official agency."}
          </p>
        </div>
        <div className="fine-hero__side">
          <div>
            <span className="mono">Protected</span>
            <strong>{formatUsd(avoided)}</strong>
            <small>in penalties you&apos;re covered against</small>
          </div>
          <div>
            <span className="mono">Open gaps</span>
            <strong className={risky.length ? "is-bad" : ""}>{risky.length}</strong>
            <small>missing or expired with a penalty</small>
          </div>
        </div>
      </section>

      {risky.length > 0 && (
        <section className="exposure__list">
          <div className="exposure__list-head">
            <span className="eyebrow eyebrow--plain">Simulator · ranked by penalty</span>
            <button className="link link--sig" onClick={onReview}>
              Open checklist
            </button>
          </div>
          {risky.map((i, idx) => {
            const amount = i.rule.penaltyAmount ?? 0;
            const on = !!fixed[i.id];
            const host = hostOf(i.rule.officialPortal);
            return (
              <article key={i.id} className={`risk${on ? " is-fixed" : ""}`} style={{ "--i": idx } as CSSProperties}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  className="risk__toggle"
                  onClick={() => setFixed((f) => ({ ...f, [i.id]: !f[i.id] }))}
                  aria-label={`Simulate fixing ${i.rule.name}`}
                >
                  <span />
                </button>
                <div className="risk__main">
                  <div className="risk__title">
                    <strong>{i.rule.name}</strong>
                    <span className={`pill ${on ? "pill--ok" : "pill--bad"}`}>
                      <span className="pill__dot" /> {on ? "Simulated fix" : STATUS_LABELS[i.status]}
                    </span>
                  </div>
                  <p>{i.rule.penalty}</p>
                  <div className="risk__bar" aria-hidden="true">
                    <span style={{ transform: `scaleX(${inView && !on ? amount / Math.max(1, risky[0].rule.penaltyAmount ?? 1) : 0})` }} />
                  </div>
                </div>
                <div className="risk__side">
                  <strong className="mono">{on ? formatUsd(0) : `up to ${formatUsd(amount)}`}</strong>
                  {i.rule.officialPortal && (
                    <a href={i.rule.officialPortal} target="_blank" rel="noopener noreferrer" className="btn btn--ink btn--sm">
                      Fix at {host} <Icon name="arrow-up-right" size={13} className="icon--lift" />
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      )}

      <p className="exposure__fine">
        <Icon name="info" size={14} /> Figures are maximum statutory penalties where known, shown to help you prioritize. Actual
        fines depend on the agency and circumstances. Not legal advice.
      </p>
    </div>
  );
}
