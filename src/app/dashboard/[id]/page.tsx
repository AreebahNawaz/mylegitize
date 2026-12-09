"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileCheck, Lock, ExternalLink, Upload, ChevronDown, ChevronUp,
  CheckCircle2, Clock, XCircle, RefreshCw, TrendingDown, ArrowLeft,
  Loader2, Calendar, Info, Bell, X as XIcon, Building2,
} from "lucide-react";
import VaultTab from "./vault-tab";
import { format, differenceInDays } from "date-fns";

/* ─── Types ─────────────────────────────────────────────────────────────── */
type Status = "MISSING" | "PENDING" | "COMPLIANT" | "EXPIRING_SOON" | "EXPIRED" | "NOT_REQUIRED";
type JurisdictionLevel = "FEDERAL" | "STATE" | "COUNTY" | "CITY";

interface Rule {
  id: string; name: string; shortName: string; description: string;
  whyNeeded: string; penalty: string; penaltyAmount: number | null;
  estimatedCost: string | null; officialPortal: string | null;
  issuingAuthority: string | null; jurisdictionLevel: JurisdictionLevel;
  renewalPeriodDays: number | null; lastVerified: string;
}
interface Document {
  id: string; name: string; originalFileName: string;
  expiryDate: string | null; uploadedAt: string;
}
interface ChecklistItem {
  id: string; status: Status; notes: string | null;
  rule: Rule; documents: Document[];
}
interface DashboardData {
  items: ChecklistItem[]; healthScore: number;
  fineRisk: number; riskItems: ChecklistItem[];
}
interface Alert {
  id: string; title: string; description: string;
  affectedRules: string[]; actionRequired: string;
  isRead: boolean; publishedAt: string;
  businessProfile: { name: string };
}

/* ─── Status config ─────────────────────────────────────────────────────── */
const STATUS_CFG: Record<Status, { label: string; badge: string; icon: React.ElementType; color: string }> = {
  COMPLIANT:     { label: "Compliant",     badge: "badge-green",  icon: CheckCircle2, color: "var(--green)"  },
  EXPIRING_SOON: { label: "Expiring soon", badge: "badge-yellow", icon: Clock,        color: "var(--amber)"  },
  EXPIRED:       { label: "Expired",       badge: "badge-red",    icon: XCircle,      color: "var(--red)"    },
  MISSING:       { label: "Missing",       badge: "badge-red",    icon: XCircle,      color: "var(--red)"    },
  PENDING:       { label: "In progress",   badge: "badge-blue",   icon: Clock,        color: "var(--accent)" },
  NOT_REQUIRED:  { label: "Not required",  badge: "badge-gray",   icon: CheckCircle2, color: "var(--text-3)" },
};
const JCFG: Record<JurisdictionLevel, { label: string; color: string }> = {
  FEDERAL: { label: "Federal", color: "var(--accent)" },
  STATE:   { label: "State",   color: "var(--sky)"    },
  COUNTY:  { label: "County",  color: "var(--amber)"  },
  CITY:    { label: "City",    color: "var(--green)"  },
};

/* ─── Helpers ───────────────────────────────────────────────────────────── */
function usd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

/* ─── Health ring ───────────────────────────────────────────────────────── */
function HealthRing({ score }: { score: number }) {
  const r = 44, c = 2 * Math.PI * r;
  const offset = c - (score / 100) * c;
  const color = score >= 80 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)";
  return (
    <svg width={104} height={104} viewBox="0 0 104 104">
      <circle cx={52} cy={52} r={r} fill="none" stroke="var(--bg-3)" strokeWidth={6} />
      <circle cx={52} cy={52} r={r} fill="none"
        stroke={color} strokeWidth={6}
        strokeDasharray={c} strokeDashoffset={offset}
        strokeLinecap="round" transform="rotate(-90 52 52)"
        style={{ transition: "stroke-dashoffset 1s cubic-bezier(0.25,0.46,0.45,0.94), stroke 0.4s" }}
      />
      <text x={52} y={56} textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 18, fontWeight: 800, fill: color, fontFamily: "DM Sans, sans-serif" }}>
        {score}
      </text>
    </svg>
  );
}

/* ─── Stat card ─────────────────────────────────────────────────────────── */
function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  return (
    <div style={{
      background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
      padding: "1rem 1.25rem", borderLeft: `3px solid ${color}`,
      transition: "transform 0.18s, box-shadow 0.18s",
    }}
      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 6px 20px rgba(0,0,0,0.07)"; }}
      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ""; el.style.boxShadow = ""; }}
    >
      <div style={{ fontSize: "1.75rem", fontWeight: 900, letterSpacing: "-0.035em", color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: "0.3125rem", color: "var(--text)" }}>{label}</div>
      <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginTop: "0.125rem" }}>{sub}</div>
    </div>
  );
}

/* ─── Deadline bar ──────────────────────────────────────────────────────── */
function DeadlineBar({ expiryDate, renewalDays }: { expiryDate: string; renewalDays: number | null }) {
  const days = differenceInDays(new Date(expiryDate), new Date());
  const pct  = Math.max(0, Math.min(100, (days / (renewalDays ?? 365)) * 100));
  const color = days < 0 ? "var(--red)" : days <= 30 ? "var(--amber)" : "var(--green)";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3125rem" }}>
        <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
          {days < 0 ? `Expired ${Math.abs(days)}d ago` : `Expires in ${days}d`}
        </span>
        <span style={{ fontSize: "0.75rem", color, fontFamily: "'DM Mono', monospace" }}>
          {format(new Date(expiryDate), "MMM d, yyyy")}
        </span>
      </div>
      <div style={{ height: 3, background: "var(--bg-3)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.7s cubic-bezier(0.25,0.46,0.45,0.94)" }} />
      </div>
    </div>
  );
}

/* ─── Main page ─────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data,        setData]       = useState<DashboardData | null>(null);
  const [loading,     setLoading]    = useState(true);
  const [expanded,    setExpanded]   = useState<Record<string, boolean>>({});
  const [tab,         setTab]        = useState<"checklist" | "calendar" | "vault" | "fines">("checklist");
  const [alerts,      setAlerts]     = useState<Alert[]>([]);
  const [unread,      setUnread]     = useState(0);
  const [alertsOpen,  setAlertsOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/business-profiles/${id}/checklist`);
    if (res.status === 401) { router.push("/login"); return; }
    setData(await res.json());
    setLoading(false);
  }, [id, router]);

  const loadAlerts = useCallback(async () => {
    const res = await fetch("/api/alerts");
    if (!res.ok) return;
    const { alerts: a, unreadCount: u } = await res.json();
    setAlerts(a ?? []); setUnread(u ?? 0);
  }, []);

  useEffect(() => { load(); loadAlerts(); }, [load, loadAlerts]);

  async function markAlertRead(alertId: string) {
    await fetch("/api/alerts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ alertId }) });
    setAlerts((as) => as.map((a) => a.id === alertId ? { ...a, isRead: true } : a));
    setUnread((n) => Math.max(0, n - 1));
  }
  async function markAllRead() {
    await fetch("/api/alerts", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ markAllRead: true }) });
    setAlerts((as) => as.map((a) => ({ ...a, isRead: true }))); setUnread(0);
  }
  async function markStatus(itemId: string, status: Status) {
    await fetch(`/api/business-profiles/${id}/checklist`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, status }),
    });
    load();
  }

  if (loading) return (
    <div suppressHydrationWarning style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: "0.75rem" }}>
      <Loader2 size={28} color="var(--accent)" className="animate-spin" />
      <div style={{ color: "var(--text-3)", fontSize: "0.875rem" }}>Loading compliance data…</div>
    </div>
  );
  if (!data) return null;

  const { items = [], healthScore = 0, fineRisk = 0, riskItems = [] } = data;
  const missing   = items.filter((i) => i.status === "MISSING" || i.status === "EXPIRED").length;
  const expiring  = items.filter((i) => i.status === "EXPIRING_SOON").length;
  const compliant = items.filter((i) => i.status === "COMPLIANT").length;
  const calendarItems = items
    .filter((i) => i.documents[0]?.expiryDate)
    .sort((a, b) => differenceInDays(new Date(a.documents[0].expiryDate!), new Date()) - differenceInDays(new Date(b.documents[0].expiryDate!), new Date()));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-2)" }}>

      {/* ── NAV ─────────────────────────────────────────────── */}
      <nav style={{
        height: 54, background: "var(--bg)", borderBottom: "1px solid var(--border)",
        padding: "0 1.5rem", display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <Link href="/dashboard" style={{ display: "flex", alignItems: "center", gap: "0.5rem", textDecoration: "none" }}>
            <div style={{ width: 24, height: 24, borderRadius: 5, background: "var(--bg-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <span style={{ fontWeight: 800, fontSize: "0.9375rem", letterSpacing: "-0.02em", color: "var(--text)" }}>Legitize</span>
          </Link>
          <span style={{ color: "var(--border-2)" }}>/</span>
          <Link href="/dashboard" style={{
            color: "var(--text-3)", textDecoration: "none", fontSize: "0.8125rem",
            display: "flex", gap: "0.3125rem", alignItems: "center", transition: "color 0.13s",
          }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-2)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-3)")}
          >
            <ArrowLeft size={12} /> All businesses
          </Link>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.375rem" }}>
          <button className="btn-ghost" onClick={() => setAlertsOpen((o) => !o)}
            style={{ position: "relative", padding: "0.4375rem 0.625rem" }}>
            <Bell size={15} />
            {unread > 0 && (
              <span style={{
                position: "absolute", top: 4, right: 4,
                width: 7, height: 7, borderRadius: "50%",
                background: "var(--red)", border: "2px solid var(--bg)",
              }} />
            )}
          </button>
          <button className="btn-ghost" onClick={load} style={{ fontSize: "0.8125rem", gap: "0.3125rem" }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      </nav>

      {/* ── ALERTS PANEL ────────────────────────────────────── */}
      {alertsOpen && (
        <div style={{
          position: "fixed", top: 54, right: 0, bottom: 0, width: 360,
          background: "var(--bg)", borderLeft: "1px solid var(--border)",
          zIndex: 40, overflowY: "auto", display: "flex", flexDirection: "column",
          boxShadow: "-8px 0 32px rgba(0,0,0,0.08)",
        }} className="anim-slide-l">
          <div style={{
            padding: "1rem 1.25rem", borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            position: "sticky", top: 0, background: "var(--bg)", zIndex: 1,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>Regulation alerts</span>
              {unread > 0 && <span className="badge badge-red">{unread} new</span>}
            </div>
            <div style={{ display: "flex", gap: "0.25rem" }}>
              {unread > 0 && <button className="btn-ghost" onClick={markAllRead} style={{ fontSize: "0.75rem" }}>Mark all read</button>}
              <button className="btn-ghost" onClick={() => setAlertsOpen(false)} style={{ padding: "0.375rem" }}><XIcon size={14} /></button>
            </div>
          </div>

          <div style={{ padding: "0.75rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {alerts.length === 0
              ? <div style={{ textAlign: "center", padding: "3rem 1rem", color: "var(--text-3)", fontSize: "0.875rem" }}>No regulation alerts.</div>
              : alerts.map((alert) => (
                <div key={alert.id} style={{
                  background: alert.isRead ? "var(--surface)" : "var(--bg-2)",
                  border: `1px solid ${alert.isRead ? "var(--border)" : "var(--amber-line)"}`,
                  borderRadius: "var(--r-sm)", padding: "1rem", transition: "border-color 0.15s",
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.4375rem" }}>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", lineHeight: 1.4 }}>{alert.title}</div>
                    {!alert.isRead && (
                      <button onClick={() => markAlertRead(alert.id)} style={{
                        flexShrink: 0, background: "none", border: "none", cursor: "pointer",
                        color: "var(--text-3)", fontSize: "0.6875rem", fontWeight: 500,
                        padding: "0.125rem 0.375rem", borderRadius: "var(--r-xs)",
                      }}>Dismiss</button>
                    )}
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-2)", lineHeight: 1.6, marginBottom: "0.625rem" }}>{alert.description}</div>
                  <div style={{
                    background: "var(--amber-subtle)", border: "1px solid var(--amber-line)",
                    borderRadius: "var(--r-xs)", padding: "0.5rem 0.625rem",
                    fontSize: "0.75rem", color: "var(--amber)", lineHeight: 1.5, marginBottom: "0.5rem",
                  }}>
                    <strong>Action:</strong> {alert.actionRequired}
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "0.6875rem", color: "var(--text-3)" }}>
                      {alert.businessProfile.name} · {format(new Date(alert.publishedAt), "MMM d, yyyy")}
                    </span>
                    <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap" }}>
                      {alert.affectedRules.map((r) => <span key={r} className="badge badge-gray">{r}</span>)}
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "1.75rem 1.5rem" }}>

        {/* ── SUMMARY CARDS ───────────────────────────────── */}
        <div className="anim-fade-up dash-summary-grid" style={{
          display: "grid", gridTemplateColumns: "auto 1fr 1fr 1fr 1fr",
          gap: "0.75rem", marginBottom: "1.75rem", alignItems: "stretch",
        }}>
          {/* Health ring card */}
          <div style={{
            background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
            padding: "1rem 1.25rem", display: "flex", flexDirection: "column",
            alignItems: "center", justifyContent: "center", gap: "0.375rem",
          }}>
            <HealthRing score={healthScore} />
            <div style={{ fontSize: "0.75rem", color: "var(--text-2)", fontWeight: 500 }}>Compliance score</div>
          </div>
          <StatCard label="Missing / expired"  value={String(missing)}   sub="Needs attention"           color="var(--red)"    />
          <StatCard label="Expiring soon"       value={String(expiring)}  sub="Within 30 days"           color="var(--amber)"  />
          <StatCard label="Compliant"           value={String(compliant)} sub={`of ${items.length} total`} color="var(--green)" />
          <StatCard label="Fine exposure"       value={usd(fineRisk)}     sub="If inspected today"       color="var(--accent)" />
        </div>

        {/* ── TABS ────────────────────────────────────────── */}
        <div style={{ display: "flex", borderBottom: "2px solid var(--border)", marginBottom: "1.5rem", gap: "0" }}>
          {([
            { key: "checklist", label: "Checklist",        icon: FileCheck    },
            { key: "calendar",  label: "Deadlines",        icon: Calendar     },
            { key: "vault",     label: "Document Vault",   icon: Lock         },
            { key: "fines",     label: "Fine Exposure",    icon: TrendingDown },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setTab(key)}
              className={`nav-tab${tab === key ? " active" : ""}`}>
              <Icon size={13} strokeWidth={2} />
              {label}
            </button>
          ))}
        </div>

        {/* ════════════ CHECKLIST ════════════ */}
        {tab === "checklist" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem" }}>
            {items.length === 0 && (
              <div style={{
                background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
                padding: "3rem", textAlign: "center",
              }}>
                <Building2 size={28} color="var(--text-3)" style={{ margin: "0 auto 0.75rem" }} strokeWidth={1.5} />
                <div style={{ color: "var(--text-3)", fontSize: "0.9375rem" }}>No compliance items found for this business.</div>
              </div>
            )}
            {items.map((item) => {
              const cfg  = STATUS_CFG[item.status];
              const Icon = cfg.icon;
              const open = expanded[item.id];
              const doc  = item.documents[0];
              const daysLeft = doc?.expiryDate ? differenceInDays(new Date(doc.expiryDate), new Date()) : null;
              const jcfg = JCFG[item.rule.jurisdictionLevel];
              return (
                <div key={item.id} style={{
                  background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
                  overflow: "hidden", transition: "border-color 0.18s, box-shadow 0.18s",
                }}
                  onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.boxShadow = "0 4px 14px rgba(0,0,0,0.05)"; }}
                  onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.boxShadow = ""; }}
                >
                  {/* Header row */}
                  <div onClick={() => setExpanded((p) => ({ ...p, [item.id]: !open }))}
                    style={{ display: "flex", alignItems: "center", gap: "0.875rem", padding: "0.9375rem 1.125rem", cursor: "pointer", transition: "background 0.13s" }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.background = "var(--bg-2)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.background = "transparent")}
                  >
                    {/* Status dot */}
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: cfg.color, flexShrink: 0 }} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem", flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                        <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
                        <span className="badge" style={{ background: `${jcfg.color}10`, border: `1px solid ${jcfg.color}30`, color: jcfg.color }}>{jcfg.label}</span>
                        {daysLeft !== null && daysLeft >= 0 && daysLeft <= 60 && <span className="badge badge-yellow">{daysLeft}d left</span>}
                        {daysLeft !== null && daysLeft < 0  && <span className="badge badge-red">expired {Math.abs(daysLeft)}d ago</span>}
                      </div>
                      <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.rule.issuingAuthority ?? item.rule.description}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", flexShrink: 0 }}>
                      {item.rule.penaltyAmount ? (
                        <span style={{ fontSize: "0.8125rem", color: "var(--red)", fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                          up to {usd(item.rule.penaltyAmount)}
                        </span>
                      ) : null}
                      {open ? <ChevronUp size={14} color="var(--text-3)" /> : <ChevronDown size={14} color="var(--text-3)" />}
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {open && (
                    <div style={{ borderTop: "1px solid var(--border)", background: "var(--bg-2)", padding: "1.25rem 1.375rem" }}>
                      <div className="detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.25rem" }}>
                        <div>
                          <div className="section-label" style={{ marginBottom: "0.3125rem" }}>Why required</div>
                          <p style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.65 }}>{item.rule.whyNeeded}</p>
                        </div>
                        <div>
                          <div className="section-label" style={{ marginBottom: "0.3125rem", color: "var(--red)" }}>Penalty</div>
                          <p style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.65 }}>{item.rule.penalty}</p>
                        </div>
                        {item.rule.estimatedCost && (
                          <div>
                            <div className="section-label" style={{ marginBottom: "0.3125rem" }}>Estimated cost</div>
                            <p style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>{item.rule.estimatedCost}</p>
                          </div>
                        )}
                        {item.rule.renewalPeriodDays && (
                          <div>
                            <div className="section-label" style={{ marginBottom: "0.3125rem" }}>Renewal</div>
                            <p style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                              Every {item.rule.renewalPeriodDays === 365 ? "year" : item.rule.renewalPeriodDays === 730 ? "2 years" : `${item.rule.renewalPeriodDays} days`}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Deadline bar */}
                      {doc?.expiryDate && (
                        <div style={{
                          background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r-sm)",
                          padding: "0.875rem 1rem", marginBottom: "1.25rem",
                        }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
                            <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{doc.name}</span>
                            <Lock size={12} color="var(--green)" />
                          </div>
                          <DeadlineBar expiryDate={doc.expiryDate} renewalDays={item.rule.renewalPeriodDays} />
                        </div>
                      )}

                      {/* Action buttons */}
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                        {item.rule.officialPortal && (
                          <a href={item.rule.officialPortal} target="_blank" rel="noopener noreferrer"
                            className="btn-primary" style={{ fontSize: "0.8125rem", padding: "0.4375rem 0.875rem" }}>
                            <ExternalLink size={12} />
                            {item.status === "MISSING" || item.status === "EXPIRED" ? "Apply now" : "Official portal"}
                          </a>
                        )}
                        <button className="btn-outline" onClick={() => setTab("vault")}
                          style={{ fontSize: "0.8125rem", padding: "0.4375rem 0.875rem" }}>
                          <Upload size={12} /> Upload document
                        </button>
                        {item.status !== "COMPLIANT" && item.status !== "NOT_REQUIRED" && (
                          <button className="btn-ghost" onClick={() => markStatus(item.id, "PENDING")}
                            style={{ fontSize: "0.8125rem" }}>Mark in progress</button>
                        )}
                        <button className="btn-ghost" onClick={() => markStatus(item.id, "NOT_REQUIRED")}
                          style={{ fontSize: "0.8125rem", color: "var(--text-3)" }}>Not applicable</button>
                      </div>

                      {item.rule.lastVerified && (
                        <div style={{ marginTop: "0.875rem", display: "flex", alignItems: "center", gap: "0.375rem" }}>
                          <Info size={11} color="var(--text-3)" />
                          <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
                            Last verified {format(new Date(item.rule.lastVerified), "MMMM yyyy")}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* ════════════ CALENDAR ════════════ */}
        {tab === "calendar" && (
          <div>
            <div style={{ marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.25rem" }}>Renewal deadline tracker</h2>
              <p style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                Licenses with expiry dates ordered by urgency. Upload a document with an expiry date to track it here.
              </p>
            </div>

            {calendarItems.length === 0 ? (
              <div style={{
                background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
                padding: "3rem", textAlign: "center", color: "var(--text-3)", fontSize: "0.9375rem",
              }}>
                No expiry dates tracked yet. Upload license documents with expiry dates to populate this view.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                {calendarItems.map((item) => {
                  const doc  = item.documents[0];
                  const days = differenceInDays(new Date(doc.expiryDate!), new Date());
                  const color = days < 0 ? "var(--red)" : days <= 7 ? "var(--red)" : days <= 30 ? "var(--amber)" : "var(--green)";
                  const jcfg = JCFG[item.rule.jurisdictionLevel];
                  return (
                    <div key={item.id} style={{
                      background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
                      padding: "1rem 1.25rem", display: "grid", gridTemplateColumns: "72px 1fr auto",
                      gap: "1.25rem", alignItems: "center", transition: "border-color 0.15s, box-shadow 0.15s",
                    }}
                      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border-2)"; el.style.boxShadow = "0 4px 14px rgba(0,0,0,0.05)"; }}
                      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.boxShadow = ""; }}
                    >
                      <div style={{
                        background: `${color}10`, border: `1px solid ${color}30`,
                        borderRadius: "var(--r-sm)", padding: "0.4375rem", textAlign: "center",
                      }}>
                        <div style={{ fontSize: "1.25rem", fontWeight: 900, color, letterSpacing: "-0.025em", lineHeight: 1 }}>
                          {format(new Date(doc.expiryDate!), "d")}
                        </div>
                        <div style={{ fontSize: "0.625rem", color, fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", fontFamily: "'DM Mono', monospace" }}>
                          {format(new Date(doc.expiryDate!), "MMM yy")}
                        </div>
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem", flexWrap: "wrap", marginBottom: "0.3125rem" }}>
                          <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                          <span className="badge" style={{ background: `${jcfg.color}10`, border: `1px solid ${jcfg.color}30`, color: jcfg.color }}>{jcfg.label}</span>
                        </div>
                        <div style={{ fontSize: "0.8125rem", color: "var(--text-3)" }}>{item.rule.issuingAuthority ?? item.rule.description}</div>
                        <div style={{ marginTop: "0.5rem" }}>
                          <DeadlineBar expiryDate={doc.expiryDate!} renewalDays={item.rule.renewalPeriodDays} />
                        </div>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.375rem", alignItems: "flex-end" }}>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color, fontFamily: "'DM Mono', monospace", whiteSpace: "nowrap" }}>
                          {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? "Due today" : `${days}d left`}
                        </span>
                        {item.rule.officialPortal && (
                          <a href={item.rule.officialPortal} target="_blank" rel="noopener noreferrer"
                            className="btn-outline" style={{ fontSize: "0.75rem", padding: "0.3125rem 0.625rem", whiteSpace: "nowrap" }}>
                            <ExternalLink size={11} /> Renew
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Missing items with renewal periods */}
            {items.some((i) => i.status === "MISSING" && i.rule.renewalPeriodDays) && (
              <div style={{ marginTop: "1.75rem" }}>
                <div className="section-label" style={{ marginBottom: "0.75rem" }}>Missing licenses with renewal periods</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem" }}>
                  {items.filter((i) => i.status === "MISSING" && i.rule.renewalPeriodDays).map((item) => (
                    <div key={item.id} style={{
                      background: "var(--red-subtle)", border: "1px solid var(--red-line)",
                      borderRadius: "var(--r-sm)", padding: "0.75rem 1rem",
                      display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem",
                    }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{item.rule.name}</span>
                        <span style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginLeft: "0.5rem" }}>
                          renews every {item.rule.renewalPeriodDays === 365 ? "year" : `${item.rule.renewalPeriodDays} days`}
                        </span>
                      </div>
                      {item.rule.officialPortal && (
                        <a href={item.rule.officialPortal} target="_blank" rel="noopener noreferrer"
                          className="btn-ghost" style={{ fontSize: "0.75rem", color: "var(--red)", whiteSpace: "nowrap" }}>
                          <ExternalLink size={11} /> Apply
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ════════════ VAULT ════════════ */}
        {tab === "vault" && <VaultTab businessProfileId={id} items={items} onUpload={load} />}

        {/* ════════════ FINES ════════════ */}
        {tab === "fines" && (
          <div>
            {/* Banner */}
            <div style={{
              background: "var(--bg)", border: "1px solid var(--border)",
              borderLeft: "3px solid var(--red)", borderRadius: "var(--r-lg)",
              padding: "2rem 2.25rem", marginBottom: "1.25rem",
              display: "flex", gap: "2rem", alignItems: "center", flexWrap: "wrap",
            }}>
              <TrendingDown size={36} color="var(--red)" strokeWidth={1.5} />
              <div style={{ flex: 1 }}>
                <div className="section-label" style={{ marginBottom: "0.4375rem" }}>Total fine exposure if inspected today</div>
                <div style={{
                  fontSize: "2.75rem", fontWeight: 900, letterSpacing: "-0.04em",
                  color: fineRisk > 0 ? "var(--red)" : "var(--green)", lineHeight: 1,
                  fontFamily: "'DM Mono', monospace",
                }}>
                  {fineRisk === 0 ? "$0" : usd(fineRisk)}
                </div>
                <div style={{ color: "var(--text-3)", fontSize: "0.875rem", marginTop: "0.4375rem" }}>
                  {fineRisk > 0
                    ? `Based on ${riskItems.length} missing or expired license${riskItems.length !== 1 ? "s" : ""}. Maximum statutory penalties shown.`
                    : "All tracked licenses are compliant."}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.025em", fontFamily: "'DM Mono', monospace" }}>
                  {compliant}/{items.length}
                </div>
                <div style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>licenses compliant</div>
              </div>
            </div>

            {riskItems.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {riskItems.map((item) => {
                  const jcfg = JCFG[item.rule.jurisdictionLevel];
                  return (
                    <div key={item.id} style={{
                      background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--r)",
                      display: "flex", gap: "1rem", alignItems: "center", padding: "1rem 1.25rem",
                      transition: "border-color 0.15s, box-shadow 0.15s",
                    }}
                      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--red-line)"; el.style.boxShadow = "0 4px 14px rgba(0,0,0,0.05)"; }}
                      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.boxShadow = ""; }}
                    >
                      <div style={{
                        width: 34, height: 34, borderRadius: "var(--r-sm)", flexShrink: 0,
                        background: "var(--red-subtle)", border: "1px solid var(--red-line)",
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <XCircle size={15} color="var(--red)" strokeWidth={1.5} />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem", flexWrap: "wrap" }}>
                          <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                          <span className="badge" style={{ background: `${jcfg.color}10`, border: `1px solid ${jcfg.color}30`, color: jcfg.color }}>{jcfg.label}</span>
                        </div>
                        <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 2 }}>
                          {item.rule.issuingAuthority ?? item.rule.penalty}
                        </div>
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontWeight: 800, color: "var(--red)", fontSize: "1rem", fontFamily: "'DM Mono', monospace" }}>
                          {item.rule.penaltyAmount ? usd(item.rule.penaltyAmount) : "—"}
                        </div>
                        <div style={{ marginTop: 4 }}>
                          <span className={`badge ${STATUS_CFG[item.status].badge}`}>{STATUS_CFG[item.status].label}</span>
                        </div>
                      </div>
                      {item.rule.officialPortal && (
                        <a href={item.rule.officialPortal} target="_blank" rel="noopener noreferrer"
                          className="btn-primary" style={{ fontSize: "0.75rem", padding: "0.375rem 0.625rem", flexShrink: 0 }}>
                          <ExternalLink size={11} /> Fix now
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div style={{
              marginTop: "1.5rem", background: "var(--amber-subtle)", border: "1px solid var(--amber-line)",
              borderRadius: "var(--r-sm)", padding: "0.875rem 1rem",
              fontSize: "0.8125rem", color: "var(--text-2)", lineHeight: 1.65,
            }}>
              Figures shown are maximum statutory penalties as of November 2026. Actual amounts depend on jurisdiction and
              enforcement discretion. This is not legal advice — consult a licensed attorney for your specific situation.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
