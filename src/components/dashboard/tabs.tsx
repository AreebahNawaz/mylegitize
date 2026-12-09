"use client";

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Icon, type IconName } from "@/components/icons";

export interface TabDef<K extends string> {
  key: K;
  label: string;
  icon: IconName;
  badge?: number;
  badgeTone?: "bad" | "warn" | "sig";
}

/** Tab bar with a sliding ink indicator and roving keyboard focus. */
export function Tabs<K extends string>({
  tabs,
  active,
  onChange,
  idPrefix,
}: {
  tabs: TabDef<K>[];
  active: K;
  onChange: (key: K) => void;
  idPrefix: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const el = list.querySelector<HTMLElement>(`[data-key="${active}"]`);
      if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    };
    measure();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    ro?.observe(list);
    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(measure).catch(() => {});
    }
    return () => ro?.disconnect();
  }, [active, tabs.length]);

  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const idx = tabs.findIndex((t) => t.key === active);
    let next = idx;
    if (e.key === "ArrowRight") next = (idx + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (idx - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next].key);
    listRef.current?.querySelector<HTMLElement>(`[data-key="${tabs[next].key}"]`)?.focus();
  }

  return (
    <div className="tabs" role="tablist" aria-label="Sections" ref={listRef} onKeyDown={onKey}>
      {tabs.map((t) => (
        <button
          key={t.key}
          data-key={t.key}
          role="tab"
          id={`${idPrefix}-tab-${t.key}`}
          aria-selected={active === t.key}
          aria-controls={`${idPrefix}-panel-${t.key}`}
          tabIndex={active === t.key ? 0 : -1}
          className={`tabs__tab${active === t.key ? " is-active" : ""}`}
          onClick={() => onChange(t.key)}
        >
          <Icon name={t.icon} size={16} />
          {t.label}
          {t.badge ? <span className={`tabs__badge tabs__badge--${t.badgeTone ?? "sig"}`}>{t.badge}</span> : null}
        </button>
      ))}
      {indicator && (
        <span className="tabs__indicator" style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }} aria-hidden="true" />
      )}
    </div>
  );
}
