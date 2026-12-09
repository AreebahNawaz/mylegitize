"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Icon, type IconName } from "@/components/icons";
import { JURISDICTION_LABELS, STATUS_LABELS, type ChecklistStatus } from "@/lib/constants";
import { daysUntil, formatDate, formatMonthYear, relativeDays } from "@/lib/dates";
import { formatUsd } from "@/lib/format";
import type { ChecklistItemDTO } from "@/lib/types";

export const STATUS_TONE: Record<ChecklistStatus, "ok" | "warn" | "bad" | "sig" | "mute"> = {
  COMPLIANT: "ok",
  EXPIRING_SOON: "warn",
  EXPIRED: "bad",
  MISSING: "bad",
  PENDING: "sig",
  NOT_REQUIRED: "mute",
};

const STATUS_ICON: Record<ChecklistStatus, IconName> = {
  COMPLIANT: "circle-check",
  EXPIRING_SOON: "clock",
  EXPIRED: "circle-x",
  MISSING: "circle-dot",
  PENDING: "loader",
  NOT_REQUIRED: "minus",
};

type Filter = "all" | "action" | "expiring" | "progress" | "done";

const FILTERS: { key: Filter; label: string; match: (s: ChecklistStatus) => boolean }[] = [
  { key: "all", label: "All", match: () => true },
  { key: "action", label: "Needs action", match: (s) => s === "MISSING" || s === "EXPIRED" },
  { key: "expiring", label: "Expiring", match: (s) => s === "EXPIRING_SOON" },
  { key: "progress", label: "In progress", match: (s) => s === "PENDING" },
  { key: "done", label: "Done", match: (s) => s === "COMPLIANT" || s === "NOT_REQUIRED" },
];

function renewalLabel(days: number | null): string {
  if (!days) return "One-time";
  if (days % 365 === 0) return days === 365 ? "Every year" : `Every ${days / 365} years`;
  return `Every ${days} days`;
}

export function DeadlineBar({ expiry, renewalDays }: { expiry: string; renewalDays: number | null }) {
  const days = daysUntil(expiry);
  const span = renewalDays ?? 365;
  const pct = Math.max(0, Math.min(100, (days / span) * 100));
  const tone = days < 0 ? "bad" : days <= 30 ? "warn" : "ok";
  return (
    <div className={`deadline deadline--${tone}`}>
      <div className="deadline__row">
        <span>{days < 0 ? `Expired ${relativeDays(days)}` : `Expires ${relativeDays(days)}`}</span>
        <span className="mono">{formatDate(expiry)}</span>
      </div>
      <div className="deadline__track">
        <span style={{ width: `${days < 0 ? 100 : pct}%` }} />
      </div>
    </div>
  );
}

function StatusMenu({
  item,
  onChange,
  busy,
}: {
  item: ChecklistItemDTO;
  onChange: (status: ChecklistStatus) => void;
  busy: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const options: { status: ChecklistStatus; label: string; icon: IconName }[] = [
    { status: "COMPLIANT", label: "Mark as compliant", icon: "circle-check" },
    { status: "PENDING", label: "Mark as in progress", icon: "loader" },
    { status: "NOT_REQUIRED", label: "Not applicable to me", icon: "minus" },
    { status: "MISSING", label: "Reset to missing", icon: "refresh" },
  ];

  return (
    <div className="status-menu" ref={ref}>
      <button className="btn btn--line btn--sm" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} disabled={busy}>
        {busy ? <Icon name="loader" size={14} className="spin" /> : <Icon name="pencil" size={14} />}
        Update status
        <Icon name="chevron-down" size={14} />
      </button>
      {open && (
        <div className="menu" role="menu" style={{ left: 0, top: 40 }}>
          <div className="menu__label">Set status</div>
          {options
            .filter((o) => o.status !== item.status)
            .map((o) => (
              <button
                key={o.status}
                className="menu__item"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onChange(o.status);
                }}
              >
                <Icon name={o.icon} size={15} /> {o.label}
              </button>
            ))}
          {item.documents.length > 0 && (
            <p className="status-menu__note">Items with a document follow the document&apos;s expiry date.</p>
          )}
        </div>
      )}
    </div>
  );
}

function ChecklistRow({
  item,
  index,
  open,
  onToggle,
  onStatus,
  onUpload,
  busy,
}: {
  item: ChecklistItemDTO;
  index: number;
  open: boolean;
  onToggle: () => void;
  onStatus: (status: ChecklistStatus) => void;
  onUpload: () => void;
  busy: boolean;
}) {
  const tone = STATUS_TONE[item.status];
  const doc = item.documents[0];
  const days = doc?.expiryDate ? daysUntil(doc.expiryDate) : null;
  const rule = item.rule;
  const panelId = `item-panel-${item.id}`;

  return (
    <li className={`check-row check-row--${tone}${open ? " is-open" : ""}`} style={{ "--i": index } as CSSProperties}>
      <button className="check-row__head" onClick={onToggle} aria-expanded={open} aria-controls={panelId}>
        <span className={`check-row__status check-row__status--${tone}`} aria-hidden="true">
          <Icon name={STATUS_ICON[item.status]} size={17} />
        </span>
        <span className="check-row__main">
          <span className="check-row__title">{rule.name}</span>
          <span className="check-row__sub">
            <span className="check-row__level">{JURISDICTION_LABELS[rule.jurisdictionLevel]}</span>
            {rule.issuingAuthority ?? rule.description}
          </span>
        </span>
        <span className="check-row__side">
          {days !== null && item.status !== "NOT_REQUIRED" && days >= 0 && days <= 60 && (
            <span className="pill pill--warn">{days === 0 ? "Due today" : `${days}d left`}</span>
          )}
          <span className={`pill pill--${tone}`}>
            <span className="pill__dot" />
            {STATUS_LABELS[item.status]}
          </span>
          {(item.status === "MISSING" || item.status === "EXPIRED") && rule.penaltyAmount ? (
            <span className="check-row__fine mono">up to {formatUsd(rule.penaltyAmount, true)}</span>
          ) : null}
          <Icon name="chevron-down" size={18} className="check-row__chev" />
        </span>
      </button>

      <div className="check-row__panel" id={panelId} role="region" aria-label={`${rule.name} details`}>
        <div className="check-row__panel-inner">
          <div className="check-row__body">
            <p className="check-row__desc">{rule.description}</p>
            <dl className="check-row__facts">
              <div>
                <dt>Why it&apos;s required</dt>
                <dd>{rule.whyNeeded}</dd>
              </div>
              <div>
                <dt className="is-bad">Penalty if missing</dt>
                <dd>{rule.penalty}</dd>
              </div>
              <div>
                <dt>Estimated cost</dt>
                <dd>{rule.estimatedCost ?? "Varies"}</dd>
              </div>
              <div>
                <dt>Renewal</dt>
                <dd>{renewalLabel(rule.renewalPeriodDays)}</dd>
              </div>
            </dl>

            {doc ? (
              <div className="check-row__doc">
                <span className="check-row__doc-icon">
                  <Icon name="lock" size={15} />
                </span>
                <div className="check-row__doc-main">
                  <strong>{doc.name}</strong>
                  {doc.expiryDate ? (
                    <DeadlineBar expiry={doc.expiryDate} renewalDays={rule.renewalPeriodDays} />
                  ) : (
                    <span className="muted">No expiry date · sealed {formatDate(doc.uploadedAt)}</span>
                  )}
                </div>
              </div>
            ) : (
              <div className="check-row__doc check-row__doc--empty">
                <span className="check-row__doc-icon">
                  <Icon name="file" size={15} />
                </span>
                <span>No document on file yet. Upload one to track its expiry automatically.</span>
              </div>
            )}

            {item.notes && (
              <p className="check-row__notes">
                <Icon name="info" size={14} /> {item.notes}
              </p>
            )}

            <div className="check-row__actions">
              {rule.officialPortal && (
                <a href={rule.officialPortal} target="_blank" rel="noopener noreferrer" className="btn btn--ink btn--sm">
                  {item.status === "MISSING" || item.status === "EXPIRED" ? "Apply on official site" : "Official portal"}
                  <Icon name="arrow-up-right" size={14} className="icon--lift" />
                </a>
              )}
              <button className="btn btn--line btn--sm" onClick={onUpload}>
                <Icon name="upload" size={14} /> {doc ? "Upload renewal" : "Upload document"}
              </button>
              <StatusMenu item={item} onChange={onStatus} busy={busy} />
            </div>
            <p className="check-row__verified">
              <Icon name="shield-check" size={13} /> Rule last reviewed {formatMonthYear(rule.lastVerified)} · {rule.shortName}
            </p>
          </div>
        </div>
      </div>
    </li>
  );
}

export function ChecklistTab({
  items,
  busyId,
  onStatus,
  onUpload,
}: {
  items: ChecklistItemDTO[];
  busyId: string | null;
  onStatus: (item: ChecklistItemDTO, status: ChecklistStatus) => void;
  onUpload: (itemId: string) => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<Record<string, boolean>>({});

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, items.filter((i) => f.match(i.status)).length])) as Record<Filter, number>,
    [items],
  );

  const visible = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter)!;
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        f.match(i.status) &&
        (!q ||
          i.rule.name.toLowerCase().includes(q) ||
          i.rule.shortName.toLowerCase().includes(q) ||
          (i.rule.issuingAuthority ?? "").toLowerCase().includes(q)),
    );
  }, [items, filter, query]);

  return (
    <div className="checklist">
      <div className="toolbar">
        <div className="seg seg--scroll" role="radiogroup" aria-label="Filter checklist">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              role="radio"
              aria-checked={filter === f.key}
              className={`seg__btn${filter === f.key ? " is-on" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label}
              <span className="seg__count">{counts[f.key]}</span>
            </button>
          ))}
        </div>
        <label className="search">
          <Icon name="search" size={16} />
          <input
            className="search__input"
            placeholder="Search requirements"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search requirements"
          />
          {query && (
            <button className="search__clear" onClick={() => setQuery("")} aria-label="Clear search">
              <Icon name="x" size={14} />
            </button>
          )}
        </label>
      </div>

      {visible.length === 0 ? (
        <div className="empty empty--compact">
          <Icon name={items.length === 0 ? "inbox" : "filter"} size={26} />
          <p>
            {items.length === 0
              ? "No requirements matched this business profile yet."
              : "Nothing matches this filter. Try another view."}
          </p>
        </div>
      ) : (
        <ul className="check-list">
          {visible.map((item, i) => (
            <ChecklistRow
              key={item.id}
              item={item}
              index={i}
              open={!!open[item.id]}
              onToggle={() => setOpen((o) => ({ ...o, [item.id]: !o[item.id] }))}
              onStatus={(s) => onStatus(item, s)}
              onUpload={() => onUpload(item.id)}
              busy={busyId === item.id}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
