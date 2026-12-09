"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { signOut, useSession } from "next-auth/react";
import { Logo } from "@/components/brand";
import { Icon } from "@/components/icons";
import { Drawer, useToast } from "@/components/overlay";
import { formatDate } from "@/lib/dates";
import type { AlertDTO } from "@/lib/types";

function initials(name?: string | null, email?: string | null): string {
  const src = (name || email || "?").trim();
  const parts = src.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function UserMenu() {
  const { data } = useSession();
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

  const name = data?.user?.name ?? "Account";
  const email = data?.user?.email ?? "";

  return (
    <div className="user-menu" ref={ref}>
      <button
        className="avatar"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        {initials(data?.user?.name, data?.user?.email)}
      </button>
      {open && (
        <div className="menu user-menu__panel" role="menu">
          <div className="user-menu__who">
            <strong>{name}</strong>
            <span>{email}</span>
          </div>
          <div className="menu__sep" />
          <Link href="/dashboard" className="menu__item" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="grid" size={16} /> All businesses
          </Link>
          <Link href="/onboarding" className="menu__item" role="menuitem" onClick={() => setOpen(false)}>
            <Icon name="plus" size={16} /> Add a business
          </Link>
          <div className="menu__sep" />
          <button className="menu__item" role="menuitem" onClick={() => signOut({ callbackUrl: "/" })}>
            <Icon name="logout" size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function AlertsDrawer({
  open,
  onClose,
  alerts,
  loading,
  onMarkRead,
  onMarkAll,
}: {
  open: boolean;
  onClose: () => void;
  alerts: AlertDTO[];
  loading: boolean;
  onMarkRead: (id: string) => void;
  onMarkAll: () => void;
}) {
  const unread = alerts.filter((a) => !a.isRead).length;
  return (
    <Drawer open={open} onClose={onClose} label="Regulation alerts">
      <div className="drawer__head">
        <div>
          <span className="eyebrow eyebrow--plain">Regulation alerts</span>
          <h2 className="drawer__title display">
            {unread > 0 ? (
              <>
                {unread} new <em>{unread === 1 ? "change" : "changes"}</em>
              </>
            ) : (
              <>
                All <em>caught up</em>
              </>
            )}
          </h2>
        </div>
        <button className="icon-btn" onClick={onClose} aria-label="Close alerts">
          <Icon name="x" size={18} />
        </button>
      </div>
      <div className="drawer__body">
        {loading && alerts.length === 0 ? (
          <div className="stack">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skel" style={{ height: 120 }} />
            ))}
          </div>
        ) : alerts.length === 0 ? (
          <div className="empty empty--compact">
            <Icon name="inbox" size={26} />
            <p>No regulation alerts yet. When an agency changes a rule that affects you, it shows up here.</p>
          </div>
        ) : (
          alerts.map((a, i) => (
            <article key={a.id} className={`alert-card${a.isRead ? "" : " is-unread"}`} style={{ animationDelay: `${i * 60}ms` }}>
              <div className="alert-card__top">
                <span className="alert-card__meta mono">
                  {formatDate(a.publishedAt)}
                  {a.businessProfile?.name ? ` · ${a.businessProfile.name}` : ""}
                </span>
                {!a.isRead && (
                  <button className="alert-card__dismiss" onClick={() => onMarkRead(a.id)}>
                    Mark read
                  </button>
                )}
              </div>
              <h3>{a.title}</h3>
              <p>{a.description}</p>
              <div className="alert-card__action">
                <Icon name="arrow-right" size={14} />
                <span>{a.actionRequired}</span>
              </div>
              <div className="alert-card__tags">
                {a.affectedRules.map((r) => (
                  <span key={r} className="pill pill--outline">
                    {r}
                  </span>
                ))}
              </div>
            </article>
          ))
        )}
      </div>
      {unread > 0 && (
        <div className="drawer__foot">
          <button className="btn btn--line btn--block" onClick={onMarkAll}>
            <Icon name="check" size={16} /> Mark all as read
          </button>
        </div>
      )}
    </Drawer>
  );
}

/** Loads alerts and exposes actions; shared by header bell + pages. */
export function useAlerts(profileId?: string) {
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<AlertDTO[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const qs = profileId ? `?profileId=${encodeURIComponent(profileId)}` : "";
      const res = await fetch(`/api/alerts${qs}`, { cache: "no-store" });
      if (!res.ok) return;
      const body = (await res.json()) as { alerts?: AlertDTO[] };
      setAlerts(body.alerts ?? []);
    } catch {
      /* offline — keep current list */
    } finally {
      setLoading(false);
    }
  }, [profileId]);

  useEffect(() => {
    void load();
  }, [load]);

  const markRead = useCallback(
    async (alertId: string) => {
      setAlerts((list) => list.map((a) => (a.id === alertId ? { ...a, isRead: true } : a)));
      const res = await fetch("/api/alerts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertId }),
      }).catch(() => null);
      if (!res?.ok) {
        toast({ title: "Couldn't update the alert", tone: "danger" });
        void load();
      }
    },
    [load, toast],
  );

  const markAll = useCallback(async () => {
    setAlerts((list) => list.map((a) => ({ ...a, isRead: true })));
    const res = await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    }).catch(() => null);
    if (res?.ok) toast({ title: "All alerts marked as read", tone: "success" });
    else void load();
  }, [load, toast]);

  return { alerts, loading, unread: alerts.filter((a) => !a.isRead).length, markRead, markAll, reload: load };
}

export function AppHeader({ crumbs, profileId }: { crumbs?: ReactNode; profileId?: string }) {
  const [drawer, setDrawer] = useState(false);
  const { alerts, loading, unread, markRead, markAll } = useAlerts(profileId);

  return (
    <>
      <header className="app-header">
        <div className="container app-header__inner">
          <Logo href="/dashboard" />
          {crumbs && <nav className="app-header__crumbs" aria-label="Breadcrumb">{crumbs}</nav>}
          <div className="app-header__actions">
            <button className="icon-btn" onClick={() => setDrawer(true)} aria-label={`Regulation alerts${unread ? ` (${unread} unread)` : ""}`}>
              <Icon name="bell" size={19} />
              {unread > 0 && <span className="icon-btn__dot">{unread}</span>}
            </button>
            <UserMenu />
          </div>
        </div>
      </header>
      <AlertsDrawer
        open={drawer}
        onClose={() => setDrawer(false)}
        alerts={alerts}
        loading={loading}
        onMarkRead={markRead}
        onMarkAll={markAll}
      />
    </>
  );
}
