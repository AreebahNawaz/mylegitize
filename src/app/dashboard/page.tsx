"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { AppHeader } from "@/components/app-header";
import { Icon } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { ConfirmDialog, useToast } from "@/components/overlay";
import { useMounted } from "@/components/motion";
import { SealGauge } from "@/components/dashboard/summary";
import { BUSINESS_TYPE_LABELS, LEGAL_STRUCTURE_LABELS } from "@/lib/constants";
import { daysUntil, formatDate } from "@/lib/dates";
import { formatUsd } from "@/lib/format";
import type { ProfileWithStatsDTO } from "@/lib/types";

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return "Working late";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function ProfileCard({
  profile,
  index,
  onRenamed,
  onDelete,
}: {
  profile: ProfileWithStatsDTO;
  index: number;
  onRenamed: (id: string, name: string) => void;
  onDelete: (p: ProfileWithStatsDTO) => void;
}) {
  const { toast } = useToast();
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(profile.name);
  const [saving, setSaving] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const s = profile.stats;

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  useEffect(() => {
    if (editing) inputRef.current?.select();
  }, [editing]);

  async function save() {
    const next = draft.trim();
    if (!next || next === profile.name) {
      setDraft(profile.name);
      setEditing(false);
      return;
    }
    setSaving(true);
    const res = await fetch(`/api/business-profiles/${profile.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: next }),
    }).catch(() => null);
    setSaving(false);
    if (res?.ok) {
      onRenamed(profile.id, next);
      setEditing(false);
      toast({ title: "Business renamed", tone: "success" });
    } else {
      toast({ title: "Couldn't rename the business", tone: "danger" });
    }
  }

  const tone = !s ? "mute" : s.attention > 0 ? "bad" : s.expiring > 0 ? "warn" : "ok";
  const nextDays = s?.nextExpiry ? daysUntil(s.nextExpiry.date) : null;

  return (
    <article className={`folder folder--${tone}`} style={{ "--i": index } as CSSProperties}>
      <div className="folder__tab" aria-hidden="true">
        <span className="mono">{profile.state}</span>
      </div>
      <div className="folder__body">
        <div className="folder__ros" aria-hidden="true">
          <Rosette seed={profile.id} size={220} rings={3} strokeWidth={0.5} />
        </div>
        <div className="folder__top">
          <div className="folder__id">
            {editing ? (
              <div className="folder__edit">
                <input
                  ref={inputRef}
                  className="input"
                  value={draft}
                  maxLength={120}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void save();
                    if (e.key === "Escape") {
                      setDraft(profile.name);
                      setEditing(false);
                    }
                  }}
                  aria-label="Business name"
                />
                <button className="icon-btn" onClick={() => void save()} disabled={saving} aria-label="Save name">
                  {saving ? <Icon name="loader" size={16} className="spin" /> : <Icon name="check" size={16} />}
                </button>
              </div>
            ) : (
              <Link href={`/dashboard/${profile.id}`} className="folder__name">
                {profile.name}
              </Link>
            )}
            <div className="folder__meta">
              <span>{BUSINESS_TYPE_LABELS[profile.businessType] ?? profile.businessType}</span>
              <span>{LEGAL_STRUCTURE_LABELS[profile.legalStructure] ?? profile.legalStructure}</span>
              <span>
                <Icon name="map-pin" size={12} /> {profile.city}, {profile.state}
              </span>
            </div>
          </div>
          <div className="folder__menu" ref={menuRef}>
            <button className="icon-btn" onClick={() => setMenu((m) => !m)} aria-label="Business options" aria-haspopup="menu" aria-expanded={menu}>
              <Icon name="more" size={18} />
            </button>
            {menu && (
              <div className="menu" role="menu" style={{ right: 0, top: 42 }}>
                <Link href={`/dashboard/${profile.id}`} className="menu__item" role="menuitem">
                  <Icon name="arrow-up-right" size={15} /> Open dashboard
                </Link>
                <Link href={`/dashboard/${profile.id}#vault`} className="menu__item" role="menuitem">
                  <Icon name="lock" size={15} /> Open vault
                </Link>
                <button
                  className="menu__item"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    setEditing(true);
                  }}
                >
                  <Icon name="pencil" size={15} /> Rename
                </button>
                <div className="menu__sep" />
                <button
                  className="menu__item menu__item--danger"
                  role="menuitem"
                  onClick={() => {
                    setMenu(false);
                    onDelete(profile);
                  }}
                >
                  <Icon name="trash" size={15} /> Remove business
                </button>
              </div>
            )}
          </div>
        </div>

        {s ? (
          <div className="folder__stats">
            <SealGauge score={s.healthScore} size={92} />
            <dl className="folder__nums">
              <div>
                <dt>Needs action</dt>
                <dd className={s.attention ? "is-bad" : ""}>{s.attention}</dd>
              </div>
              <div>
                <dt>Expiring</dt>
                <dd className={s.expiring ? "is-warn" : ""}>{s.expiring}</dd>
              </div>
              <div>
                <dt>Compliant</dt>
                <dd>
                  {s.compliant}
                  <small>/{s.total}</small>
                </dd>
              </div>
              <div>
                <dt>Exposure</dt>
                <dd className={s.fineRisk ? "is-bad" : ""}>{formatUsd(s.fineRisk, true)}</dd>
              </div>
            </dl>
          </div>
        ) : null}

        <div className="folder__foot">
          {s?.nextExpiry && nextDays !== null ? (
            <span className={`folder__next${nextDays <= 30 ? " is-soon" : ""}`}>
              <Icon name="clock" size={14} /> {s.nextExpiry.name} · {formatDate(s.nextExpiry.date)}
            </span>
          ) : (
            <span className="folder__next">
              <Icon name="calendar" size={14} /> No upcoming expiries tracked
            </span>
          )}
          <Link href={`/dashboard/${profile.id}`} className="btn btn--ink btn--sm">
            Open <Icon name="arrow-right" size={14} className="icon--nudge" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function DashboardIndexPage() {
  const router = useRouter();
  const { data } = useSession();
  const { toast } = useToast();
  const mounted = useMounted();
  const [profiles, setProfiles] = useState<ProfileWithStatsDTO[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [toDelete, setToDelete] = useState<ProfileWithStatsDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const res = await fetch("/api/business-profiles?stats=1", { cache: "no-store" });
      if (res.status === 401) {
        router.replace("/login?callbackUrl=/dashboard");
        return;
      }
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { profiles?: ProfileWithStatsDTO[] };
      setProfiles(body.profiles ?? []);
    } catch {
      setFailed(true);
      setProfiles((p) => p ?? []);
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    const res = await fetch(`/api/business-profiles/${toDelete.id}`, { method: "DELETE" }).catch(() => null);
    setDeleting(false);
    if (res?.ok) {
      setProfiles((list) => (list ?? []).filter((p) => p.id !== toDelete.id));
      toast({ title: "Business removed", description: toDelete.name, tone: "success" });
      setToDelete(null);
    } else {
      toast({ title: "Couldn't remove the business", tone: "danger" });
    }
  }

  const firstName = data?.user?.name?.split(" ")[0];
  const totals = (profiles ?? []).reduce(
    (acc, p) => ({
      attention: acc.attention + (p.stats?.attention ?? 0),
      expiring: acc.expiring + (p.stats?.expiring ?? 0),
      exposure: acc.exposure + (p.stats?.fineRisk ?? 0),
      docs: acc.docs + (p.stats?.documents ?? 0),
    }),
    { attention: 0, expiring: 0, exposure: 0, docs: 0 },
  );

  return (
    <div className="app">
      <AppHeader />
      <main id="main" className="container app__main">
        <section className="dash-hero enter">
          <div>
            <span className="eyebrow">Your businesses</span>
            <h1 className="dash-hero__title display">
              {mounted ? greeting() : "Hello"}
              {firstName ? <>, <em>{firstName}.</em></> : "."}
            </h1>
            <p className="dash-hero__lede">
              {profiles === null
                ? "Pulling your files…"
                : profiles.length === 0
                  ? "Add your first business to generate its license checklist."
                  : totals.attention > 0
                    ? `${totals.attention} ${totals.attention === 1 ? "requirement needs" : "requirements need"} attention across ${profiles.length} ${profiles.length === 1 ? "business" : "businesses"}.`
                    : `Everything required is on file across ${profiles.length} ${profiles.length === 1 ? "business" : "businesses"}.`}
            </p>
          </div>
          <Link href="/onboarding" className="btn btn--ink btn--lg">
            <Icon name="plus" size={17} /> Add business
          </Link>
        </section>

        {profiles && profiles.length > 0 && (
          <section className="dash-totals enter" style={{ "--i": 1 } as CSSProperties} aria-label="Totals">
            <div className="dash-totals__item">
              <span>Needs action</span>
              <strong className={totals.attention ? "is-bad" : ""}>{totals.attention}</strong>
            </div>
            <div className="dash-totals__item">
              <span>Expiring ≤ 30 days</span>
              <strong className={totals.expiring ? "is-warn" : ""}>{totals.expiring}</strong>
            </div>
            <div className="dash-totals__item">
              <span>Total fine exposure</span>
              <strong className={totals.exposure ? "is-bad" : ""}>{formatUsd(totals.exposure)}</strong>
            </div>
            <div className="dash-totals__item">
              <span>Sealed documents</span>
              <strong>{totals.docs}</strong>
            </div>
          </section>
        )}

        {failed && (
          <div className="notice notice--danger" role="alert" style={{ marginBottom: 20 }}>
            <Icon name="alert-circle" size={16} /> We couldn&apos;t load your businesses.{" "}
            <button className="link" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}

        {profiles === null ? (
          <div className="folders">
            {[0, 1].map((i) => (
              <div key={i} className="skel" style={{ height: 300, borderRadius: 18 }} />
            ))}
          </div>
        ) : profiles.length === 0 && !failed ? (
          <div className="empty enter">
            <div className="empty__art" aria-hidden="true">
              <Rosette seed="empty-dashboard" size={180} rings={3} />
              <Icon name="folder" size={34} />
            </div>
            <h2 className="display">No files yet.</h2>
            <p>Tell us about your business and we&apos;ll draft every license and permit it needs.</p>
            <Link href="/onboarding" className="btn btn--sig btn--lg">
              <Icon name="sparkle" size={17} /> Create my first checklist
            </Link>
          </div>
        ) : (
          <div className="folders">
            {profiles.map((p, i) => (
              <ProfileCard
                key={p.id}
                profile={p}
                index={i}
                onRenamed={(id, name) => setProfiles((list) => (list ?? []).map((x) => (x.id === id ? { ...x, name } : x)))}
                onDelete={setToDelete}
              />
            ))}
            <Link href="/onboarding" className="folder-new" style={{ "--i": profiles.length } as CSSProperties}>
              <span className="folder-new__plus">
                <Icon name="plus" size={24} />
              </span>
              <strong>Add another business</strong>
              <span>Two minutes, one new checklist.</span>
            </Link>
          </div>
        )}
      </main>

      <ConfirmDialog
        open={!!toDelete}
        title="Remove this business?"
        body={
          <>
            <strong>{toDelete?.name}</strong> and its checklist will be removed from your dashboard.
          </>
        }
        confirmLabel="Remove"
        busy={deleting}
        onConfirm={() => void confirmDelete()}
        onClose={() => !deleting && setToDelete(null)}
      />
    </div>
  );
}
