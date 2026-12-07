"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FileCheck, Lock, ExternalLink, Upload,
  ChevronDown, ChevronUp, CheckCircle2, Clock, XCircle,
  RefreshCw, TrendingDown, ArrowLeft, Loader2, Calendar,
  Shield, Info, Bell, X as XIcon,
} from "lucide-react";
import VaultTab from "./vault-tab";
import { format, differenceInDays } from "date-fns";

/* ── Types ───────────────────────────────────────────────────────────────── */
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
  items: ChecklistItem[];
  healthScore: number;
  fineRisk: number;
  riskItems: ChecklistItem[];
}

interface Alert {
  id: string;
  title: string;
  description: string;
  affectedRules: string[];
  actionRequired: string;
  isRead: boolean;
  publishedAt: string;
  businessProfile: { name: string };
}

/* ── Status config ───────────────────────────────────────────────────────── */
const STATUS_CFG: Record<Status, { label: string; badge: string; icon: React.ElementType; color: string }> = {
  COMPLIANT:     { label: "Compliant",      badge: "badge-green",  icon: CheckCircle2, color: "var(--green)" },
  EXPIRING_SOON: { label: "Expiring soon",  badge: "badge-yellow", icon: Clock,        color: "var(--amber)" },
  EXPIRED:       { label: "Expired",        badge: "badge-red",    icon: XCircle,      color: "var(--red)"   },
  MISSING:       { label: "Missing",        badge: "badge-red",    icon: XCircle,      color: "var(--red)"   },
  PENDING:       { label: "In progress",    badge: "badge-blue",   icon: Clock,        color: "var(--accent)" },
  NOT_REQUIRED:  { label: "Not required",   badge: "badge-gray",   icon: CheckCircle2, color: "var(--text-3)" },
};

const JURISDICTION_CFG: Record<JurisdictionLevel, { label: string; color: string }> = {
  FEDERAL: { label: "Federal", color: "var(--accent)" },
  STATE:   { label: "State",   color: "var(--sky)"    },
  COUNTY:  { label: "County",  color: "var(--amber)"  },
  CITY:    { label: "City",    color: "var(--green)"  },
};

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function usd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000)     return `$${(n / 1_000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

/* ── Health ring ─────────────────────────────────────────────────────────── */
function HealthRing({ score }: { score: number }) {
  const r = 46, c = 2 * Math.PI * r;
  const fill = c - (score / 100) * c;
  const color = score >= 80 ? "var(--green)" : score >= 50 ? "var(--amber)" : "var(--red)";
  return (
    <svg width={108} height={108} viewBox="0 0 108 108" style={{ display: "block" }}>
      <circle cx={54} cy={54} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={7} />
      <circle
        cx={54} cy={54} r={r} fill="none"
        stroke={color} strokeWidth={7}
        strokeDasharray={c} strokeDashoffset={fill}
        strokeLinecap="round"
        transform="rotate(-90 54 54)"
        style={{ transition: "stroke-dashoffset 0.9s var(--ease-snap), stroke 0.4s" }}
      />
      <text x={54} y={58} textAnchor="middle" dominantBaseline="middle"
        style={{ fontSize: 19, fontWeight: 800, fill: color, fontFamily: "Inter, sans-serif" }}>
        {score}
      </text>
    </svg>
  );
}

/* ── Stat card ───────────────────────────────────────────────────────────── */
function StatCard({ label, value, sub, accentColor }: { label: string; value: string; sub: string; accentColor: string }) {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r)",
        padding: "1.125rem 1.375rem",
        borderLeft: `3px solid ${accentColor}`,
        transition: "transform 0.18s, box-shadow 0.18s",
      }}
      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = "translateY(-2px)"; el.style.boxShadow = "0 8px 24px rgba(0,0,0,0.3)"; }}
      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.transform = ""; el.style.boxShadow = ""; }}
    >
      <div style={{ fontSize: "1.75rem", fontWeight: 800, letterSpacing: "-0.03em", color: accentColor, lineHeight: 1 }}>{value}</div>
      <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: "0.3125rem" }}>{label}</div>
      <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginTop: "0.1875rem" }}>{sub}</div>
    </div>
  );
}

/* ── Deadline progress bar ───────────────────────────────────────────────── */
function DeadlineBar({ expiryDate, renewalDays }: { expiryDate: string; renewalDays: number | null }) {
  const days = differenceInDays(new Date(expiryDate), new Date());
  const total = renewalDays ?? 365;
  const pct = Math.max(0, Math.min(100, (days / total) * 100));
  const color = days < 0 ? "var(--red)" : days <= 30 ? "var(--amber)" : "var(--green)";
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3125rem" }}>
        <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
          {days < 0 ? `Expired ${Math.abs(days)}d ago` : `Expires in ${days}d`}
        </span>
        <span style={{ fontSize: "0.75rem", color }}>
          {format(new Date(expiryDate), "MMM d, yyyy")}
        </span>
      </div>
      <div style={{ height: 3, background: "var(--surface-2)", borderRadius: 3, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 3, transition: "width 0.6s var(--ease-snap)" }} />
      </div>
    </div>
  );
}

/* ── Main ────────────────────────────────────────────────────────────────── */
export default function DashboardPage() {
  const { id }   = useParams<{ id: string }>();
  const router   = useRouter();
  const [data, setData]           = useState<DashboardData | null>(null);
  const [loading, setLoading]     = useState(true);
  const [expanded, setExpanded]   = useState<Record<string, boolean>>({});
  const [tab, setTab]             = useState<"checklist" | "calendar" | "vault" | "fines">("checklist");
  const [alerts, setAlerts]       = useState<Alert[]>([]);
  const [unreadCount, setUnread]  = useState(0);
  const [alertsOpen, setAlertsOpen] = useState(false);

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
    setAlerts(a ?? []);
    setUnread(u ?? 0);
  }, []);

  useEffect(() => { load(); loadAlerts(); }, [load, loadAlerts]);

  async function markAlertRead(alertId: string) {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ alertId }),
    });
    setAlerts((as) => as.map((a) => a.id === alertId ? { ...a, isRead: true } : a));
    setUnread((n) => Math.max(0, n - 1));
  }

  async function markAllAlertsRead() {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllRead: true }),
    });
    setAlerts((as) => as.map((a) => ({ ...a, isRead: true })));
    setUnread(0);
  }

  async function markStatus(itemId: string, status: Status) {
    await fetch(`/api/business-profiles/${id}/checklist`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ itemId, status }),
    });
    load();
  }

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center" }}>
          <Loader2 size={30} color="var(--accent)" className="animate-spin" style={{ margin: "0 auto 0.75rem" }} />
          <div style={{ color: "var(--text-3)", fontSize: "0.875rem" }}>Loading compliance data...</div>
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { items, healthScore, fineRisk, riskItems } = data;
  const missing   = items.filter((i) => i.status === "MISSING" || i.status === "EXPIRED").length;
  const expiring  = items.filter((i) => i.status === "EXPIRING_SOON").length;
  const compliant = items.filter((i) => i.status === "COMPLIANT").length;

  /* Items with expiry dates, sorted by urgency */
  const calendarItems = items
    .filter((i) => i.documents[0]?.expiryDate)
    .sort((a, b) => {
      const da = differenceInDays(new Date(a.documents[0].expiryDate!), new Date());
      const db = differenceInDays(new Date(b.documents[0].expiryDate!), new Date());
      return da - db;
    });

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>

      {/* ── Sticky nav ── */}
      <nav
        style={{
          height: 52,
          borderBottom: "1px solid var(--border)",
          background: "var(--bg-2)",
          padding: "0 1.5rem",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          position: "sticky",
          top: 0,
          zIndex: 50,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.4375rem" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
            <span style={{ fontWeight: 800, fontSize: "0.875rem", letterSpacing: "-0.02em" }}>Legitize</span>
          </div>
          <span style={{ color: "var(--border-2)" }}>|</span>
          <Link
            href="/dashboard"
            style={{
              color: "var(--text-3)", textDecoration: "none", fontSize: "0.8125rem",
              display: "flex", gap: "0.3125rem", alignItems: "center",
              transition: "color 0.13s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-2)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--text-3)")}
          >
            <ArrowLeft size={12} /> All businesses
          </Link>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          {/* Alerts bell */}
          <button
            className="btn-ghost"
            onClick={() => setAlertsOpen((o) => !o)}
            style={{ fontSize: "0.8125rem", position: "relative" }}
          >
            <Bell size={14} />
            {unreadCount > 0 && (
              <span style={{
                position: "absolute", top: 2, right: 2,
                width: 7, height: 7, borderRadius: "50%",
                background: "var(--red)", border: "2px solid var(--bg-2)",
              }} />
            )}
          </button>
          <button className="btn-ghost" onClick={load} style={{ fontSize: "0.8125rem" }}>
            <RefreshCw size={12} /> Refresh
          </button>
        </div>
      </nav>

      {/* ── Alerts slide-in panel ── */}
      {alertsOpen && (
        <div
          style={{
            position: "fixed", top: 52, right: 0, bottom: 0, width: 360,
            background: "var(--bg-2)", borderLeft: "1px solid var(--border)",
            zIndex: 40, overflowY: "auto", display: "flex", flexDirection: "column",
          }}
        >
          <div style={{
            padding: "1.125rem 1.375rem",
            borderBottom: "1px solid var(--border)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
            position: "sticky", top: 0, background: "var(--bg-2)", zIndex: 1,
          }}>
            <div>
              <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>Regulation alerts</span>
              {unreadCount > 0 && (
                <span className="badge badge-red" style={{ marginLeft: "0.5rem" }}>{unreadCount} new</span>
              )}
            </div>
            <div style={{ display: "flex", gap: "0.375rem" }}>
              {unreadCount > 0 && (
                <button className="btn-ghost" onClick={markAllAlertsRead} style={{ fontSize: "0.75rem" }}>
                  Mark all read
                </button>
              )}
              <button className="btn-ghost" onClick={() => setAlertsOpen(false)} style={{ padding: "0.375rem" }}>
                <XIcon size={14} />
              </button>
            </div>
          </div>

          <div style={{ padding: "0.875rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {alerts.length === 0 ? (
              <div style={{
                textAlign: "center", padding: "3rem 1rem",
                color: "var(--text-3)", fontSize: "0.875rem",
              }}>
                No regulation alerts for your businesses.
              </div>
            ) : alerts.map((alert) => (
              <div
                key={alert.id}
                style={{
                  background: alert.isRead ? "var(--surface)" : "var(--surface-2)",
                  border: `1px solid ${alert.isRead ? "var(--border)" : "var(--amber-line)"}`,
                  borderRadius: "var(--r-sm)",
                  padding: "1rem",
                  transition: "border-color 0.15s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", marginBottom: "0.4375rem" }}>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem", lineHeight: 1.4 }}>
                    {alert.title}
                  </div>
                  {!alert.isRead && (
                    <button
                      onClick={() => markAlertRead(alert.id)}
                      style={{
                        flexShrink: 0, background: "none", border: "none",
                        cursor: "pointer", color: "var(--text-3)", fontSize: "0.6875rem",
                        fontWeight: 500, padding: "0.125rem 0.375rem",
                        borderRadius: "var(--r-xs)",
                        transition: "color 0.12s",
                      }}
                    >
                      Dismiss
                    </button>
                  )}
                </div>
                <div style={{ fontSize: "0.8125rem", color: "var(--text-2)", lineHeight: 1.6, marginBottom: "0.625rem" }}>
                  {alert.description}
                </div>
                <div style={{
                  background: "var(--amber-subtle)", border: "1px solid var(--amber-line)",
                  borderRadius: "var(--r-xs)", padding: "0.5rem 0.625rem",
                  fontSize: "0.75rem", color: "var(--amber)", lineHeight: 1.5,
                  marginBottom: "0.5rem",
                }}>
                  <strong>Action required:</strong> {alert.actionRequired}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: "0.6875rem", color: "var(--text-3)" }}>
                    {alert.businessProfile.name} · {format(new Date(alert.publishedAt), "MMM d, yyyy")}
                  </span>
                  {alert.affectedRules.length > 0 && (
                    <div style={{ display: "flex", gap: "0.25rem", flexWrap: "wrap", justifyContent: "flex-end" }}>
                      {alert.affectedRules.map((r) => (
                        <span key={r} className="badge badge-gray">{r}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "1.75rem 1.5rem" }}>

        {/* ── Summary row ── */}
        <div
          className="dash-summary-grid"
          style={{
            display: "grid",
            gridTemplateColumns: "auto 1fr 1fr 1fr 1fr",
            gap: "0.875rem",
            marginBottom: "1.75rem",
            alignItems: "stretch",
          }}
        >
          {/* Health ring */}
          <div
            style={{
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "var(--r)",
              padding: "1.125rem 1.25rem",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: "0.4375rem",
            }}
          >
            <HealthRing score={healthScore} />
            <div style={{ fontSize: "0.75rem", color: "var(--text-2)", fontWeight: 500 }}>Compliance score</div>
          </div>

          <StatCard label="Missing / expired"  value={String(missing)}   sub="Needs attention"    accentColor="var(--red)"    />
          <StatCard label="Expiring soon"       value={String(expiring)}  sub="Within 30 days"    accentColor="var(--amber)"  />
          <StatCard label="Compliant"           value={String(compliant)} sub={`of ${items.length} total`} accentColor="var(--green)" />
          <StatCard label="Fine exposure"       value={usd(fineRisk)}     sub="If inspected today" accentColor="var(--accent)" />
        </div>

        {/* ── Tabs ── */}
        <div style={{ display: "flex", borderBottom: "1px solid var(--border)", marginBottom: "1.5rem" }}>
          {([
            { key: "checklist", label: "Checklist",       icon: FileCheck   },
            { key: "calendar",  label: "Deadline Calendar", icon: Calendar  },
            { key: "vault",     label: "Document Vault",  icon: Lock        },
            { key: "fines",     label: "Fine Exposure",   icon: TrendingDown },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`nav-tab${tab === key ? " active" : ""}`}
            >
              <Icon size={14} strokeWidth={2} />
              {label}
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════
            CHECKLIST TAB
        ════════════════════════════════════════════ */}
        {tab === "checklist" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {items.length === 0 && (
              <div style={{ textAlign: "center", color: "var(--text-3)", padding: "3rem" }}>
                No compliance items found. Run the seed script to populate the rules database.
              </div>
            )}
            {items.map((item) => {
              const cfg  = STATUS_CFG[item.status];
              const Icon = cfg.icon;
              const open = expanded[item.id];
              const doc  = item.documents[0];
              const daysLeft = doc?.expiryDate
                ? differenceInDays(new Date(doc.expiryDate), new Date())
                : null;
              const jCfg = JURISDICTION_CFG[item.rule.jurisdictionLevel];

              return (
                <div
                  key={item.id}
                  className="checklist-row"
                >
                  {/* Row header */}
                  <div
                    className="checklist-row-header"
                    onClick={() => setExpanded((e) => ({ ...e, [item.id]: !open }))}
                  >
                    <Icon size={16} color={cfg.color} style={{ flexShrink: 0 }} />

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                        <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                        <span className={`badge ${cfg.badge}`}>{cfg.label}</span>
                        <span
                          className="badge"
                          style={{
                            background: "transparent",
                            border: `1px solid ${jCfg.color}22`,
                            color: jCfg.color,
                          }}
                        >
                          {jCfg.label}
                        </span>
                        {daysLeft !== null && daysLeft >= 0 && daysLeft <= 60 && (
                          <span className="badge badge-yellow">{daysLeft}d left</span>
                        )}
                        {daysLeft !== null && daysLeft < 0 && (
                          <span className="badge badge-red">expired {Math.abs(daysLeft)}d ago</span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {item.rule.issuingAuthority ?? item.rule.description}
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", flexShrink: 0 }}>
                      {item.rule.penaltyAmount ? (
                        <span style={{ fontSize: "0.8125rem", color: "var(--red)", fontWeight: 600, fontFamily: "'JetBrains Mono', monospace" }}>
                          up to {usd(item.rule.penaltyAmount)}
                        </span>
                      ) : null}
                      {open ? <ChevronUp size={14} color="var(--text-3)" /> : <ChevronDown size={14} color="var(--text-3)" />}
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {open && (
                    <div
                      style={{
                        borderTop: "1px solid var(--border)",
                        padding: "1.25rem",
                        background: "var(--bg-3)",
                      }}
                    >
                      <div className="detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.25rem" }}>
                        <div>
                          <div className="section-label" style={{ marginBottom: "0.3125rem" }}>Why this is required</div>
                          <p style={{ fontSize: "0.875rem", color: "var(--text-2)", lineHeight: 1.65 }}>{item.rule.whyNeeded}</p>
                        </div>
                        <div>
                          <div className="section-label" style={{ marginBottom: "0.3125rem", color: "var(--red)" }}>Penalty for non-compliance</div>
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
                            <div className="section-label" style={{ marginBottom: "0.3125rem" }}>Renewal frequency</div>
                            <p style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                              Every {item.rule.renewalPeriodDays === 365 ? "year" : item.rule.renewalPeriodDays === 730 ? "2 years" : `${item.rule.renewalPeriodDays} days`}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Deadline bar */}
                      {doc?.expiryDate && (
                        <div
                          style={{
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            borderRadius: "var(--r-sm)",
                            padding: "0.875rem 1rem",
                            marginBottom: "1.25rem",
                          }}
                        >
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                            <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{doc.name}</span>
                            <Lock size={12} color="var(--green)" />
                          </div>
                          <DeadlineBar expiryDate={doc.expiryDate} renewalDays={item.rule.renewalPeriodDays} />
                        </div>
                      )}

                      {/* Actions */}
                      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                        {item.rule.officialPortal && (
                          <a
                            href={item.rule.officialPortal}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-primary"
                            style={{ fontSize: "0.8125rem", padding: "0.4375rem 0.875rem" }}
                          >
                            <ExternalLink size={12} />
                            {item.status === "MISSING" || item.status === "EXPIRED" ? "Apply now" : "Official portal"}
                          </a>
                        )}
                        <button
                          className="btn-outline"
                          onClick={() => setTab("vault")}
                          style={{ fontSize: "0.8125rem", padding: "0.4375rem 0.875rem" }}
                        >
                          <Upload size={12} /> Upload document
                        </button>
                        {item.status !== "COMPLIANT" && item.status !== "NOT_REQUIRED" && (
                          <button
                            className="btn-ghost"
                            onClick={() => markStatus(item.id, "PENDING")}
                            style={{ fontSize: "0.8125rem" }}
                          >
                            Mark in progress
                          </button>
                        )}
                        <button
                          className="btn-ghost"
                          onClick={() => markStatus(item.id, "NOT_REQUIRED")}
                          style={{ fontSize: "0.8125rem", color: "var(--text-3)" }}
                        >
                          Not applicable
                        </button>
                      </div>

                      {item.rule.lastVerified && (
                        <div style={{ marginTop: "0.875rem", display: "flex", alignItems: "center", gap: "0.375rem" }}>
                          <Info size={11} color="var(--text-3)" />
                          <span style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
                            Requirement last verified {format(new Date(item.rule.lastVerified), "MMMM yyyy")}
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

        {/* ════════════════════════════════════════════
            CALENDAR TAB
        ════════════════════════════════════════════ */}
        {tab === "calendar" && (
          <div>
            <div style={{ marginBottom: "1.25rem" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, marginBottom: "0.25rem" }}>Renewal deadline tracker</h2>
              <p style={{ fontSize: "0.875rem", color: "var(--text-2)" }}>
                All licenses with expiry dates, ordered by urgency. Upload a document with an expiry date to track it here.
              </p>
            </div>

            {calendarItems.length === 0 ? (
              <div
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r)",
                  padding: "3rem",
                  textAlign: "center",
                  color: "var(--text-3)",
                  fontSize: "0.9375rem",
                }}
              >
                No expiry dates tracked yet. Upload your license documents with expiry dates to populate this calendar.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
                {calendarItems.map((item) => {
                  const doc = item.documents[0];
                  const days = differenceInDays(new Date(doc.expiryDate!), new Date());
                  const color = days < 0 ? "var(--red)" : days <= 7 ? "var(--red)" : days <= 30 ? "var(--amber)" : "var(--green)";
                  const jCfg = JURISDICTION_CFG[item.rule.jurisdictionLevel];

                  return (
                    <div
                      key={item.id}
                      style={{
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--r)",
                        padding: "1.125rem 1.375rem",
                        display: "grid",
                        gridTemplateColumns: "80px 1fr auto",
                        gap: "1.25rem",
                        alignItems: "center",
                        transition: "border-color 0.18s",
                      }}
                      onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-2)")}
                      onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)")}
                    >
                      {/* Date block */}
                      <div
                        style={{
                          background: `${color}11`,
                          border: `1px solid ${color}33`,
                          borderRadius: "var(--r-sm)",
                          padding: "0.5rem",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ fontSize: "1.25rem", fontWeight: 800, color, letterSpacing: "-0.02em", lineHeight: 1 }}>
                          {format(new Date(doc.expiryDate!), "d")}
                        </div>
                        <div style={{ fontSize: "0.6875rem", color, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase", fontFamily: "'JetBrains Mono', monospace" }}>
                          {format(new Date(doc.expiryDate!), "MMM yy")}
                        </div>
                      </div>

                      {/* Info */}
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.3125rem" }}>
                          <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                          <span className="badge" style={{ background: "transparent", border: `1px solid ${jCfg.color}22`, color: jCfg.color }}>
                            {jCfg.label}
                          </span>
                        </div>
                        <div style={{ fontSize: "0.8125rem", color: "var(--text-3)" }}>
                          {item.rule.issuingAuthority ?? item.rule.description}
                        </div>
                        <div style={{ marginTop: "0.5rem" }}>
                          <DeadlineBar expiryDate={doc.expiryDate!} renewalDays={item.rule.renewalPeriodDays} />
                        </div>
                      </div>

                      {/* Action */}
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem", alignItems: "flex-end" }}>
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color, fontFamily: "'JetBrains Mono', monospace" }}>
                          {days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? "Due today" : `${days}d left`}
                        </span>
                        {item.rule.officialPortal && (
                          <a
                            href={item.rule.officialPortal}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-outline"
                            style={{ fontSize: "0.75rem", padding: "0.3125rem 0.625rem", whiteSpace: "nowrap" }}
                          >
                            <ExternalLink size={11} /> Renew
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Upcoming 90-day preview for non-uploaded items */}
            {items.some((i) => i.status === "MISSING" && i.rule.renewalPeriodDays) && (
              <div style={{ marginTop: "1.75rem" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: 600, color: "var(--text-3)", textTransform: "uppercase", letterSpacing: "0.08em", fontFamily: "'JetBrains Mono', monospace", marginBottom: "0.75rem" }}>
                  Missing licenses with renewal periods
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem" }}>
                  {items
                    .filter((i) => i.status === "MISSING" && i.rule.renewalPeriodDays)
                    .map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: "var(--red-subtle)",
                          border: "1px solid var(--red-line)",
                          borderRadius: "var(--r-sm)",
                          padding: "0.75rem 1rem",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "1rem",
                        }}
                      >
                        <div>
                          <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{item.rule.name}</span>
                          <span style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginLeft: "0.5rem" }}>
                            renews every {item.rule.renewalPeriodDays === 365 ? "year" : `${item.rule.renewalPeriodDays} days`}
                          </span>
                        </div>
                        {item.rule.officialPortal && (
                          <a
                            href={item.rule.officialPortal}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ghost"
                            style={{ fontSize: "0.75rem", color: "var(--red)", whiteSpace: "nowrap" }}
                          >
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

        {/* ════════════════════════════════════════════
            VAULT TAB
        ════════════════════════════════════════════ */}
        {tab === "vault" && (
          <VaultTab businessProfileId={id} items={items} onUpload={load} />
        )}

        {/* ════════════════════════════════════════════
            FINES TAB
        ════════════════════════════════════════════ */}
        {tab === "fines" && (
          <FinesTab fineRisk={fineRisk} riskItems={riskItems} compliant={compliant} total={items.length} />
        )}
      </div>
    </div>
  );
}

/* ── Fines tab ───────────────────────────────────────────────────────────── */
function FinesTab({
  fineRisk, riskItems, compliant, total,
}: {
  fineRisk: number; riskItems: ChecklistItem[]; compliant: number; total: number;
}) {
  return (
    <div>
      {/* Banner */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderLeft: "3px solid var(--red)",
          borderRadius: "var(--r-lg)",
          padding: "2rem 2.25rem",
          marginBottom: "1.25rem",
          display: "flex",
          gap: "2rem",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <TrendingDown size={36} color="var(--red)" strokeWidth={1.5} />
        <div style={{ flex: 1 }}>
          <div className="section-label" style={{ marginBottom: "0.4375rem" }}>
            Total fine exposure if inspected today
          </div>
          <div
            style={{
              fontSize: "2.75rem",
              fontWeight: 900,
              letterSpacing: "-0.04em",
              color: fineRisk > 0 ? "var(--red)" : "var(--green)",
              lineHeight: 1,
              fontFamily: "'JetBrains Mono', monospace",
            }}
          >
            {fineRisk === 0 ? "$0" : usd(fineRisk)}
          </div>
          <div style={{ color: "var(--text-3)", fontSize: "0.875rem", marginTop: "0.4375rem" }}>
            {fineRisk > 0
              ? `Based on ${riskItems.length} missing or expired license${riskItems.length !== 1 ? "s" : ""}. Maximum statutory penalties shown.`
              : "All tracked licenses are compliant."}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "1.625rem", fontWeight: 800, letterSpacing: "-0.025em", fontFamily: "'JetBrains Mono', monospace" }}>
            {compliant}/{total}
          </div>
          <div style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>licenses compliant</div>
        </div>
      </div>

      {/* Breakdown */}
      {riskItems.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {riskItems.map((item) => {
            const jCfg = JURISDICTION_CFG[item.rule.jurisdictionLevel];
            return (
              <div
                key={item.id}
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--r)",
                  display: "flex",
                  gap: "1rem",
                  alignItems: "center",
                  padding: "1rem 1.25rem",
                  transition: "border-color 0.15s",
                }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-2)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)")}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: "var(--r-sm)",
                    flexShrink: 0,
                    background: "var(--red-subtle)",
                    border: "1px solid var(--red-line)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <XCircle size={15} color="var(--red)" strokeWidth={1.5} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9375rem" }}>{item.rule.name}</span>
                    <span className="badge" style={{ background: "transparent", border: `1px solid ${jCfg.color}22`, color: jCfg.color }}>
                      {jCfg.label}
                    </span>
                  </div>
                  <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 2 }}>
                    {item.rule.issuingAuthority ?? item.rule.penalty}
                  </div>
                </div>
                <div style={{ textAlign: "right", flexShrink: 0 }}>
                  <div style={{ fontWeight: 800, color: "var(--red)", fontSize: "1rem", fontFamily: "'JetBrains Mono', monospace" }}>
                    {item.rule.penaltyAmount ? usd(item.rule.penaltyAmount) : "—"}
                  </div>
                  <div style={{ marginTop: 4 }}>
                    <span className={`badge ${STATUS_CFG[item.status].badge}`}>
                      {STATUS_CFG[item.status].label}
                    </span>
                  </div>
                </div>
                {item.rule.officialPortal && (
                  <a
                    href={item.rule.officialPortal}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary"
                    style={{ fontSize: "0.75rem", padding: "0.375rem 0.625rem", flexShrink: 0 }}
                  >
                    <ExternalLink size={11} /> Fix now
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div
        style={{
          marginTop: "1.5rem",
          background: "var(--amber-subtle)",
          border: "1px solid var(--amber-line)",
          borderRadius: "var(--r-sm)",
          padding: "0.875rem 1rem",
          fontSize: "0.8125rem",
          color: "var(--text-3)",
          lineHeight: 1.65,
        }}
      >
        Figures shown are maximum statutory penalties as of November 2026. Actual amounts depend on jurisdiction and
        enforcement discretion. This is not legal advice — consult a licensed attorney for your specific situation.
      </div>
    </div>
  );
}
