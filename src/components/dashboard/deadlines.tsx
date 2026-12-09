"use client";

import { useMemo, type CSSProperties } from "react";
import { Icon } from "@/components/icons";
import { DeadlineBar, STATUS_TONE } from "@/components/dashboard/checklist";
import { JURISDICTION_LABELS, STATUS_LABELS } from "@/lib/constants";
import { addDays, daysUntil, formatDate, formatDay, formatMonthShort } from "@/lib/dates";
import { endOfDay, hostOf, splitDuration, useNow } from "@/components/dashboard/mission";
import type { ChecklistItemDTO } from "@/lib/types";

const WINDOW_BEFORE = 30; // days of history shown on the timeline
const WINDOW_AFTER = 395; // ~13 months ahead

export interface Dated {
  item: ChecklistItemDTO;
  expiry: string;
  days: number;
}

function Digit({ value, label }: { value: number; label: string }) {
  const v = String(value).padStart(2, "0");
  return (
    <span className="cd__unit">
      <span className="cd__num" key={v}>
        {v}
      </span>
      <em>{label}</em>
    </span>
  );
}

export function CountdownCard({ d, index }: { d: Dated; index: number }) {
  const now = useNow();
  const target = endOfDay(d.expiry);
  const t = splitDuration(now === null ? target - Date.parse(d.expiry) : target - now);
  const tone = d.days < 0 ? "bad" : d.days <= 30 ? "warn" : "ok";
  const host = hostOf(d.item.rule.officialPortal);
  return (
    <article className={`cd cd--${tone}`} style={{ "--i": index } as CSSProperties}>
      <div className="cd__top">
        <span className="pill pill--outline">{JURISDICTION_LABELS[d.item.rule.jurisdictionLevel]}</span>
        <span className="cd__when mono">{t.past ? "overdue since" : "due"} {formatDate(d.expiry)}</span>
      </div>
      <h3 className="cd__title">{d.item.rule.name}</h3>
      <div className="cd__clock" aria-label={t.past ? `${t.d} days overdue` : `${t.d} days left`}>
        {t.past && <span className="cd__sign">−</span>}
        <Digit value={t.d} label="days" />
        <Digit value={t.h} label="hrs" />
        <Digit value={t.m} label="min" />
        <Digit value={t.s} label="sec" />
      </div>
      {d.item.rule.officialPortal && (
        <a href={d.item.rule.officialPortal} target="_blank" rel="noopener noreferrer" className="cd__go">
          Renew at {host} <Icon name="arrow-up-right" size={14} />
        </a>
      )}
    </article>
  );
}

export function DeadlinesTab({ items, onOpenVault }: { items: ChecklistItemDTO[]; onOpenVault: () => void }) {
  const dated: Dated[] = useMemo(
    () =>
      items
        .filter((i) => i.status !== "NOT_REQUIRED" && i.documents[0]?.expiryDate)
        .map((i) => ({ item: i, expiry: i.documents[0].expiryDate!, days: daysUntil(i.documents[0].expiryDate!) }))
        .sort((a, b) => a.days - b.days),
    [items],
  );

  const undated = items.filter((i) => i.status !== "NOT_REQUIRED" && !i.documents[0]?.expiryDate);

  const months = useMemo(() => {
    const start = addDays(new Date(), -WINDOW_BEFORE);
    const out: { label: string; left: number }[] = [];
    const cursor = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    const total = WINDOW_BEFORE + WINDOW_AFTER;
    while (true) {
      const d = daysUntil(cursor);
      if (d > WINDOW_AFTER) break;
      out.push({ label: formatMonthShort(cursor), left: ((d + WINDOW_BEFORE) / total) * 100 });
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return out;
  }, []);

  const pos = (days: number) =>
    Math.max(0, Math.min(100, ((Math.max(-WINDOW_BEFORE, Math.min(WINDOW_AFTER, days)) + WINDOW_BEFORE) / (WINDOW_BEFORE + WINDOW_AFTER)) * 100));

  if (dated.length === 0) {
    return (
      <div className="empty">
        <div className="empty__art" aria-hidden="true">
          <Icon name="calendar" size={34} />
        </div>
        <h2 className="display">No expiry dates yet.</h2>
        <p>Upload a license with an expiry date and it will appear on your renewal timeline automatically.</p>
        <button className="btn btn--ink" onClick={onOpenVault}>
          <Icon name="upload" size={16} /> Open the vault
        </button>
      </div>
    );
  }

  return (
    <div className="deadlines">
      <section className="cd-wall" aria-label="Closest deadlines">
        {dated.slice(0, 3).map((d, i) => (
          <CountdownCard key={d.item.id} d={d} index={i} />
        ))}
      </section>
      <section className="timeline card" aria-label="Renewal timeline">
        <div className="timeline__head">
          <div>
            <span className="eyebrow eyebrow--plain">Next 13 months</span>
            <h2 className="display">Renewal timeline</h2>
          </div>
          <div className="timeline__legend">
            <span><i className="dot dot--bad" /> Overdue</span>
            <span><i className="dot dot--warn" /> ≤ 30 days</span>
            <span><i className="dot dot--ok" /> On track</span>
          </div>
        </div>
        <div className="timeline__track">
          <div className="timeline__months" aria-hidden="true">
            {months.map((m) => (
              <span key={`${m.label}-${m.left}`} style={{ left: `${m.left}%` }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="timeline__axis">
            <span className="timeline__today" style={{ left: `${pos(0)}%` }}>
              <em>Today</em>
            </span>
            {dated.map((d, i) => {
              const tone = d.days < 0 ? "bad" : d.days <= 30 ? "warn" : "ok";
              return (
                <button
                  key={d.item.id}
                  className={`timeline__pin timeline__pin--${tone}${i % 2 ? " is-low" : ""}`}
                  style={{ left: `${pos(d.days)}%`, "--i": i } as CSSProperties}
                  aria-label={`${d.item.rule.name}: ${d.days < 0 ? `expired ${Math.abs(d.days)} days ago` : `expires in ${d.days} days`}`}
                >
                  <span className="timeline__dot" />
                  <span className="timeline__tip">
                    <strong>{d.item.rule.name}</strong>
                    <span>
                      {d.days < 0 ? `${Math.abs(d.days)} days overdue` : d.days === 0 ? "Due today" : `${d.days} days left`}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <ol className="due-list">
        {dated.map((d, i) => {
          const tone = d.days < 0 ? "bad" : d.days <= 30 ? "warn" : "ok";
          return (
            <li key={d.item.id} className={`due due--${tone}`} style={{ "--i": i } as CSSProperties}>
              <div className="due__date">
                <span className="due__day display">{formatDay(d.expiry)}</span>
                <span className="due__month mono">{formatMonthShort(d.expiry)} {new Date(d.expiry).getFullYear()}</span>
              </div>
              <div className="due__main">
                <div className="due__title">
                  <strong>{d.item.rule.name}</strong>
                  <span className="pill pill--outline">{JURISDICTION_LABELS[d.item.rule.jurisdictionLevel]}</span>
                </div>
                <span className="due__auth">{d.item.rule.issuingAuthority ?? d.item.rule.description}</span>
                <DeadlineBar expiry={d.expiry} renewalDays={d.item.rule.renewalPeriodDays} />
              </div>
              <div className="due__side">
                <span className={`due__count mono due__count--${tone}`}>
                  {d.days < 0 ? `${Math.abs(d.days)}d overdue` : d.days === 0 ? "Today" : `${d.days}d`}
                </span>
                {d.item.rule.officialPortal && (
                  <a href={d.item.rule.officialPortal} target="_blank" rel="noopener noreferrer" className="btn btn--line btn--sm">
                    Renew <Icon name="arrow-up-right" size={13} className="icon--lift" />
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ol>

      {undated.length > 0 && (
        <section className="undated">
          <span className="eyebrow eyebrow--plain">Not on the timeline</span>
          <div className="undated__list">
            {undated.map((i) => (
              <div key={i.id} className="undated__item">
                <span className={`pill pill--${STATUS_TONE[i.status]}`}>
                  <span className="pill__dot" />
                  {STATUS_LABELS[i.status]}
                </span>
                <span>{i.rule.name}</span>
                <span className="muted">
                  {i.documents[0] ? "No expiry" : i.rule.renewalPeriodDays ? "Awaiting document" : "One-time"}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
