"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { useParams, useRouter } from "next/navigation";
import { AppHeader } from "@/components/app-header";
import { Icon } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { useToast } from "@/components/overlay";
import { StatTile } from "@/components/dashboard/summary";
import { Tabs, type TabDef } from "@/components/dashboard/tabs";
import { ChecklistTab } from "@/components/dashboard/checklist";
import { CountdownCard, DeadlinesTab, type Dated } from "@/components/dashboard/deadlines";
import { ExposureTab } from "@/components/dashboard/exposure";
import { PortalsTab } from "@/components/dashboard/portals";
import { PrivacyTab } from "@/components/dashboard/privacy";
import { Achievements, NextAction, ScoreOrb, burstConfetti, pickNextAction } from "@/components/dashboard/mission";
import { Vault } from "@/components/vault/vault";
import { useVaultSession } from "@/components/vault/session";
import { BUSINESS_TYPE_LABELS, LEGAL_STRUCTURE_LABELS, STATUS_LABELS, type ChecklistStatus } from "@/lib/constants";
import { daysUntil, formatDate } from "@/lib/dates";
import { formatUsd } from "@/lib/format";
import type { ChecklistItemDTO, ChecklistResponse } from "@/lib/types";

type TabKey = "overview" | "checklist" | "deadlines" | "fines" | "vault" | "portals" | "privacy";
const TAB_KEYS: TabKey[] = ["overview", "checklist", "deadlines", "fines", "vault", "portals", "privacy"];

function readHash(): TabKey {
  if (typeof window === "undefined") return "overview";
  const raw = window.location.hash.replace("#", "");
  const h = (raw === "exposure" ? "fines" : raw) as TabKey;
  return TAB_KEYS.includes(h) ? h : "overview";
}

function ProfileSkeleton() {
  return (
    <div className="profile-skel" aria-busy="true" aria-label="Loading">
      <div className="skel" style={{ width: 160, height: 14 }} />
      <div className="skel" style={{ width: "min(520px, 80%)", height: 54, marginTop: 14 }} />
      <div className="summary" style={{ marginTop: 32 }}>
        <div className="skel" style={{ height: 230, borderRadius: 18 }} />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skel" style={{ height: 230, borderRadius: 18 }} />
        ))}
      </div>
      <div className="skel" style={{ height: 48, marginTop: 34 }} />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="skel" style={{ height: 76, marginTop: 10, borderRadius: 14 }} />
      ))}
    </div>
  );
}

export default function ProfileDashboardPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const router = useRouter();
  const { toast } = useToast();
  const session = useVaultSession();

  const [data, setData] = useState<ChecklistResponse | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "notfound" | "error">("loading");
  const [refreshing, setRefreshing] = useState(false);
  const [tab, setTab] = useState<TabKey>("overview");
  const prevScore = useRef<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [uploadFor, setUploadFor] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (silent = false) => {
      if (!id) return;
      if (silent) setRefreshing(true);
      try {
        const res = await fetch(`/api/business-profiles/${id}/checklist`, { cache: "no-store" });
        if (res.status === 401) {
          router.replace(`/login?callbackUrl=/dashboard/${id}`);
          return;
        }
        if (res.status === 404) {
          setState("notfound");
          return;
        }
        if (!res.ok) throw new Error();
        setData((await res.json()) as ChecklistResponse);
        setState("ready");
      } catch {
        if (!silent) setState("error");
        else toast({ title: "Couldn't refresh", description: "Check your connection.", tone: "danger" });
      } finally {
        setRefreshing(false);
      }
    },
    [id, router, toast],
  );

  useEffect(() => {
    void load();
  }, [load]);

  // Celebrate real progress: confetti whenever the score goes up.
  useEffect(() => {
    if (!data) return;
    const prev = prevScore.current;
    prevScore.current = data.healthScore;
    if (prev !== null && data.healthScore > prev) {
      burstConfetti();
      toast({ title: `Score up to ${data.healthScore}`, description: "Nice work — one less thing to worry about.", tone: "success" });
    }
  }, [data, toast]);

  // Tab ⇄ URL hash (deep links like /dashboard/abc#vault)
  useEffect(() => {
    setTab(readHash());
    const onHash = () => setTab(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const changeTab = useCallback((next: TabKey) => {
    setTab(next);
    if (window.location.hash !== `#${next}`) {
      window.history.replaceState(null, "", next === "overview" ? window.location.pathname : `#${next}`);
    }
  }, []);

  function goTab(next: TabKey) {
    changeTab(next);
    requestAnimationFrame(() => {
      const top = (panelRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 140;
      if (window.scrollY > top) window.scrollTo({ top, behavior: "smooth" });
    });
  }

  async function updateStatus(item: ChecklistItemDTO, status: ChecklistStatus) {
    setBusyId(item.id);
    const prev = data;
    setData((d) => (d ? { ...d, items: d.items.map((i) => (i.id === item.id ? { ...i, status } : i)) } : d));
    try {
      const res = await fetch(`/api/business-profiles/${id}/checklist`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: item.id, status }),
      });
      if (!res.ok) throw new Error();
      await load(true);
      toast({ title: `Marked ${STATUS_LABELS[status].toLowerCase()}`, description: item.rule.name, tone: "success" });
    } catch {
      setData(prev);
      toast({ title: "Couldn't update the status", tone: "danger" });
    } finally {
      setBusyId(null);
    }
  }

  function markApplied(item: ChecklistItemDTO) {
    void updateStatus(item, "PENDING");
  }

  function uploadFor_(itemId: string) {
    setUploadFor(itemId);
    goTab("vault");
  }

  const crumbs = (
    <>
      <Link href="/dashboard" className="crumb">
        Businesses
      </Link>
      <Icon name="chevron-right" size={14} className="crumb__sep" />
      <span className="crumb crumb--current">{data?.profile.name ?? "…"}</span>
    </>
  );

  if (state === "notfound" || state === "error") {
    return (
      <div className="app">
        <AppHeader crumbs={crumbs} />
        <main id="main" className="container app__main">
          <div className="empty enter">
            <div className="empty__art" aria-hidden="true">
              <Rosette seed="missing-file" size={180} rings={3} />
              <Icon name={state === "notfound" ? "folder" : "alert"} size={34} />
            </div>
            <h1 className="display">{state === "notfound" ? "This file doesn't exist." : "We couldn't open this file."}</h1>
            <p>
              {state === "notfound"
                ? "It may have been removed, or it belongs to another account."
                : "Something went wrong while loading the checklist."}
            </p>
            <div className="row" style={{ justifyContent: "center", flexWrap: "wrap" }}>
              {state === "error" && (
                <button className="btn btn--ink" onClick={() => { setState("loading"); void load(); }}>
                  <Icon name="refresh" size={16} /> Try again
                </button>
              )}
              <Link href="/dashboard" className="btn btn--line">
                <Icon name="arrow-left" size={16} /> All businesses
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const items = data?.items ?? [];
  const attention = items.filter((i) => i.status === "MISSING" || i.status === "EXPIRED").length;
  const expiring = items.filter((i) => i.status === "EXPIRING_SOON").length;
  const compliant = items.filter((i) => i.status === "COMPLIANT").length;
  const counted = items.filter((i) => i.status !== "NOT_REQUIRED").length;
  const docCount = new Set(items.flatMap((i) => i.documents.map((d) => d.id))).size;
  const next = items
    .filter((i) => i.status !== "NOT_REQUIRED" && i.documents[0]?.expiryDate)
    .map((i) => ({ name: i.rule.name, date: i.documents[0].expiryDate!, days: daysUntil(i.documents[0].expiryDate!) }))
    .filter((x) => x.days >= 0)
    .sort((a, b) => a.days - b.days)[0];

  const tabs: TabDef<TabKey>[] = [
    { key: "overview", label: "Overview", icon: "target" },
    { key: "checklist", label: "Checklist", icon: "file-check", badge: attention || undefined, badgeTone: "bad" },
    { key: "deadlines", label: "Deadlines", icon: "calendar", badge: expiring || undefined, badgeTone: "warn" },
    { key: "fines", label: "Fines", icon: "scale" },
    { key: "vault", label: "Vault", icon: session.passphrase ? "unlock" : "lock" },
    { key: "portals", label: "Official portals", icon: "landmark" },
    { key: "privacy", label: "Privacy", icon: "shield-check" },
  ];
  const upcoming: Dated[] = items
    .filter((i) => i.status !== "NOT_REQUIRED" && i.documents[0]?.expiryDate)
    .map((i) => ({ item: i, expiry: i.documents[0].expiryDate!, days: daysUntil(i.documents[0].expiryDate!) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 3);
  const nextAction = pickNextAction(items);

  const score = data?.healthScore ?? 0;

  return (
    <div className="app">
      <AppHeader crumbs={crumbs} profileId={id} />
      <main id="main" className="container app__main">
        {state === "loading" || !data ? (
          <ProfileSkeleton />
        ) : (
          <>
            <section className="profile-hero enter">
              <div className="profile-hero__id">
                <span className="eyebrow">
                  {BUSINESS_TYPE_LABELS[data.profile.businessType]} · {LEGAL_STRUCTURE_LABELS[data.profile.legalStructure]}
                </span>
                <h1 className="profile-hero__name display">{data.profile.name}</h1>
                <div className="profile-hero__meta">
                  <span>
                    <Icon name="map-pin" size={14} /> {data.profile.city}, {data.profile.state}
                    {data.profile.county ? ` · ${data.profile.county}` : ""}
                  </span>
                  <span>
                    <Icon name="users" size={14} /> {data.profile.employeeCount} {data.profile.employeeCount === 1 ? "person" : "people"}
                  </span>
                  <span>
                    <Icon name="calendar" size={14} /> File opened {formatDate(data.profile.createdAt)}
                  </span>
                </div>
              </div>
              <div className="profile-hero__actions">
                <button className="btn btn--line btn--sm" onClick={() => void load(true)} disabled={refreshing}>
                  <Icon name="refresh" size={14} className={refreshing ? "spin" : ""} /> {refreshing ? "Refreshing" : "Refresh"}
                </button>
                <button className="btn btn--ink btn--sm" onClick={() => goTab("vault")}>
                  <Icon name="upload" size={14} /> Upload document
                </button>
              </div>
            </section>

            <div className="tabs-wrap">
              <Tabs tabs={tabs} active={tab} onChange={changeTab} idPrefix="profile" />
            </div>

            <div
              ref={panelRef}
              key={tab}
              className="tab-panel"
              role="tabpanel"
              id={`profile-panel-${tab}`}
              aria-labelledby={`profile-tab-${tab}`}
              style={{ "--i": 0 } as CSSProperties}
            >
              {tab === "overview" && (
                <div className="overview">
                  <div className="overview__top">
                    <div className="card overview__orb">
                      <ScoreOrb score={score} items={items} />
                    </div>
                    <NextAction item={nextAction} onMarkApplied={markApplied} onUpload={uploadFor_} busy={!!busyId} />
                  </div>
                  <section className="summary summary--strip" aria-label="Compliance summary">
                    <StatTile
                      icon="alert-circle"
                      label="Needs action"
                      value={attention}
                      tone={attention ? "bad" : "ok"}
                      hint={attention ? "Missing or expired" : "Nothing missing"}
                      index={0}
                    />
                    <StatTile
                      icon="clock"
                      label="Expiring soon"
                      value={expiring}
                      tone={expiring ? "warn" : "neutral"}
                      hint={next ? <>Next: {next.name} · {formatDate(next.date)}</> : "No upcoming expiries"}
                      index={1}
                    />
                    <StatTile
                      icon="scale"
                      label="Fine exposure"
                      value={data.fineRisk}
                      format={(n) => formatUsd(n, true)}
                      tone={data.fineRisk ? "bad" : "ok"}
                      hint="If inspected today"
                      index={2}
                    />
                    <StatTile icon="lock" label="Sealed documents" value={docCount} tone="sig" hint={`${compliant} of ${counted} requirements compliant`} index={3} />
                  </section>
                  {upcoming.length > 0 && (
                    <section className="overview__section">
                      <div className="overview__head">
                        <span className="eyebrow eyebrow--plain">Live countdowns</span>
                        <button className="link link--sig" onClick={() => goTab("deadlines")}>
                          Full timeline
                        </button>
                      </div>
                      <div className="cd-wall">
                        {upcoming.map((d, i) => (
                          <CountdownCard key={d.item.id} d={d} index={i} />
                        ))}
                      </div>
                    </section>
                  )}
                  <Achievements items={items} docCount={docCount} score={score} />
                </div>
              )}
              {tab === "checklist" && (
                <ChecklistTab
                  items={items}
                  busyId={busyId}
                  onStatus={(item, status) => void updateStatus(item, status)}
                  onUpload={uploadFor_}
                />
              )}
              {tab === "deadlines" && <DeadlinesTab items={items} onOpenVault={() => goTab("vault")} />}
              {tab === "vault" && (
                <Vault
                  profileId={id}
                  items={items}
                  session={session}
                  preselectItemId={uploadFor}
                  onPreselectHandled={() => setUploadFor(null)}
                  onChanged={() => void load(true)}
                  onRequestUpload={(itemId) => setUploadFor(itemId)}
                />
              )}
              {tab === "fines" && <ExposureTab items={items} onReview={() => goTab("checklist")} />}
              {tab === "portals" && <PortalsTab items={items} />}
              {tab === "privacy" && <PrivacyTab profileId={id} />}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
