"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Plus, ChevronRight, Building2, Loader2, LogOut,
  MoreHorizontal, Pencil, Trash2, Check, X,
} from "lucide-react";
import { signOut } from "next-auth/react";

interface Profile {
  id: string; name: string; businessType: string;
  legalStructure: string; city: string; state: string;
}

const TYPE_LABELS: Record<string, string> = {
  RESTAURANT: "Restaurant / Food", RETAIL: "Retail",
  SERVICES: "Professional Services", MANUFACTURING: "Manufacturing",
  IMPORT_EXPORT: "Import / Export", ECOMMERCE: "E-commerce",
  CONSTRUCTION: "Construction", HEALTHCARE: "Healthcare",
  EDUCATION: "Education", NONPROFIT: "Nonprofit", OTHER: "Other",
};

const STRUCTURE_LABELS: Record<string, string> = {
  SOLE_PROPRIETORSHIP: "Sole Prop.", PARTNERSHIP: "Partnership",
  LLC: "LLC", S_CORP: "S Corp", C_CORP: "C Corp",
  NONPROFIT_CORP: "Nonprofit Corp", OTHER: "Other",
};

function ProfileRow({ profile, onRenamed, onDeleted }: {
  profile: Profile;
  onRenamed: (id: string, name: string) => void;
  onDeleted: (id: string) => void;
}) {
  const [menuOpen,    setMenuOpen]    = useState(false);
  const [editing,     setEditing]     = useState(false);
  const [draft,       setDraft]       = useState(profile.name);
  const [saving,      setSaving]      = useState(false);
  const [deleting,    setDeleting]    = useState(false);
  const [confirmDel,  setConfirmDel]  = useState(false);
  const menuRef  = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const h = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [menuOpen]);

  useEffect(() => { if (editing) setTimeout(() => inputRef.current?.focus(), 50); }, [editing]);

  async function saveRename() {
    const t = draft.trim();
    if (!t || t === profile.name) { setEditing(false); return; }
    setSaving(true);
    const res = await fetch(`/api/business-profiles/${profile.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: t }),
    });
    setSaving(false);
    if (res.ok) { onRenamed(profile.id, t); setEditing(false); }
  }

  async function deleteProfile() {
    setDeleting(true);
    await fetch(`/api/business-profiles/${profile.id}`, { method: "DELETE" });
    onDeleted(profile.id);
  }

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "1rem",
      padding: "1rem 1.25rem",
      background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--r)",
      transition: "border-color 0.18s, box-shadow 0.18s, transform 0.2s var(--ease-out)",
      position: "relative",
    }}
      onMouseEnter={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--accent-line)"; el.style.boxShadow = "0 4px 16px rgba(0,0,0,0.06)"; el.style.transform = "translateX(3px)"; }}
      onMouseLeave={(e) => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = "var(--border)"; el.style.boxShadow = ""; el.style.transform = ""; }}
    >
      {/* Left accent bar */}
      <div style={{ position: "absolute", left: 0, top: "20%", bottom: "20%", width: 2, background: "var(--accent)", borderRadius: "0 2px 2px 0", opacity: 0, transition: "opacity 0.18s" }}
        ref={(el) => { if (el) { const parent = el.parentElement; if (parent) { parent.addEventListener("mouseenter", () => el.style.opacity = "1"); parent.addEventListener("mouseleave", () => el.style.opacity = "0"); } } }}
      />

      {/* Icon */}
      <div style={{
        width: 36, height: 36, flexShrink: 0, borderRadius: "var(--r-sm)",
        background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Building2 size={15} color="var(--accent)" strokeWidth={1.75} />
      </div>

      {/* Name */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <div style={{ display: "flex", gap: "0.375rem", alignItems: "center" }}>
            <input ref={inputRef} className="input"
              value={draft} onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveRename(); if (e.key === "Escape") setEditing(false); }}
              style={{ padding: "0.3125rem 0.625rem", fontSize: "0.9375rem", height: "auto" }} />
            <button className="btn-ghost" onClick={saveRename} disabled={saving} style={{ padding: "0.3125rem" }}>
              {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} color="var(--green)" />}
            </button>
            <button className="btn-ghost" onClick={() => { setEditing(false); setDraft(profile.name); }} style={{ padding: "0.3125rem" }}>
              <X size={13} />
            </button>
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 700, fontSize: "0.9375rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {profile.name}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 1 }}>
              {TYPE_LABELS[profile.businessType] ?? profile.businessType}
              {" · "}{STRUCTURE_LABELS[profile.legalStructure] ?? profile.legalStructure}
              {" · "}{profile.city}, {profile.state}
            </div>
          </>
        )}
      </div>

      {!editing && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
          <Link href={`/dashboard/${profile.id}`} style={{
            display: "flex", alignItems: "center", gap: "0.3125rem",
            padding: "0.375rem 0.75rem",
            background: "var(--bg-dark)", color: "white",
            borderRadius: "var(--r-sm)", textDecoration: "none",
            fontSize: "0.8125rem", fontWeight: 600,
            transition: "background 0.13s, transform 0.13s var(--ease-spring)",
          }}
            onMouseEnter={(e) => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = "var(--bg-dark-2)"; el.style.transform = "translateY(-1px)"; }}
            onMouseLeave={(e) => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = "var(--bg-dark)"; el.style.transform = ""; }}
          >
            Open <ChevronRight size={11} />
          </Link>

          <div ref={menuRef} style={{ position: "relative" }}>
            <button className="btn-ghost" onClick={() => setMenuOpen((o) => !o)} style={{ padding: "0.375rem" }}>
              <MoreHorizontal size={14} />
            </button>
            {menuOpen && (
              <div style={{
                position: "absolute", top: "calc(100% + 4px)", right: 0,
                background: "var(--surface)", border: "1px solid var(--border)",
                borderRadius: "var(--r-sm)", minWidth: 148, zIndex: 20,
                boxShadow: "0 8px 24px rgba(0,0,0,0.1)", overflow: "hidden",
              }}>
                <button onClick={() => { setMenuOpen(false); setEditing(true); }} style={{
                  display: "flex", alignItems: "center", gap: "0.5rem",
                  width: "100%", padding: "0.5625rem 0.875rem",
                  background: "none", border: "none", cursor: "pointer",
                  fontSize: "0.875rem", fontWeight: 500, color: "var(--text-2)", textAlign: "left",
                  transition: "background 0.1s",
                }}
                  onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "var(--bg-2)")}
                  onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "none")}
                >
                  <Pencil size={12} /> Rename
                </button>
                {!confirmDel ? (
                  <button onClick={() => setConfirmDel(true)} style={{
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    width: "100%", padding: "0.5625rem 0.875rem",
                    background: "none", border: "none", cursor: "pointer",
                    fontSize: "0.875rem", fontWeight: 500, color: "var(--red)", textAlign: "left",
                    transition: "background 0.1s",
                  }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "var(--red-subtle)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "none")}
                  >
                    <Trash2 size={12} /> Remove
                  </button>
                ) : (
                  <div style={{ padding: "0.625rem 0.875rem", borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginBottom: "0.4375rem" }}>Remove this business?</div>
                    <div style={{ display: "flex", gap: "0.375rem" }}>
                      <button onClick={deleteProfile} disabled={deleting} style={{
                        flex: 1, padding: "0.3125rem", background: "var(--red-subtle)",
                        border: "1px solid var(--red-line)", borderRadius: "var(--r-xs)",
                        color: "var(--red)", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer",
                      }}>
                        {deleting ? <Loader2 size={11} className="animate-spin" /> : "Remove"}
                      </button>
                      <button onClick={() => { setConfirmDel(false); setMenuOpen(false); }} style={{
                        flex: 1, padding: "0.3125rem", background: "none",
                        border: "1px solid var(--border)", borderRadius: "var(--r-xs)",
                        color: "var(--text-3)", fontSize: "0.75rem", cursor: "pointer",
                      }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function DashboardIndexPage() {
  const router = useRouter();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading,  setLoading]  = useState(true);

  useEffect(() => {
    fetch("/api/business-profiles")
      .then((r) => { if (r.status === 401) { router.push("/login"); return null; } return r.json(); })
      .then((d) => { if (d) setProfiles(d.profiles ?? []); setLoading(false); });
  }, [router]);

  if (loading) return (
    <div suppressHydrationWarning style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)" }}>
      <Loader2 size={24} color="var(--accent)" className="animate-spin" />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-2)" }}>

      {/* Nav */}
      <nav style={{
        height: 54, background: "var(--bg)", borderBottom: "1px solid var(--border)",
        padding: "0 1.75rem", display: "flex", alignItems: "center", justifyContent: "space-between",
        position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5625rem" }}>
          <div style={{ width: 24, height: 24, borderRadius: 5, background: "var(--bg-dark)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            </svg>
          </div>
          <span style={{ fontWeight: 800, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Link href="/onboarding" className="btn-primary" style={{ fontSize: "0.875rem", padding: "0.4375rem 0.875rem" }}>
            <Plus size={13} /> Add business
          </Link>
          <button className="btn-ghost" onClick={() => signOut({ callbackUrl: "/login" })} style={{ fontSize: "0.875rem" }}>
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 820, margin: "0 auto", padding: "2.5rem 1.5rem" }}>

        {/* Header */}
        <div className="anim-fade-up" style={{ marginBottom: "1.75rem" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, letterSpacing: "-0.025em", marginBottom: "0.25rem" }}>
            Your businesses
          </h1>
          <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>
            Select a business to open its compliance dashboard.
          </p>
        </div>

        {profiles.length === 0 ? (
          <div className="anim-scale-in" style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "4rem 2rem", textAlign: "center",
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: "var(--r)",
              background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
              display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 1.25rem",
            }}>
              <Building2 size={22} color="var(--accent)" strokeWidth={1.5} />
            </div>
            <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.4375rem" }}>No businesses yet</div>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem", maxWidth: 340, margin: "0 auto 1.75rem" }}>
              Add your first business to generate your compliance checklist.
            </p>
            <Link href="/onboarding" className="btn-primary">
              <Plus size={14} /> Add my first business
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            {profiles.map((p, i) => (
              <div key={p.id} className={`anim-fade-up d-${Math.min(i + 1, 6)}`}>
                <ProfileRow
                  profile={p}
                  onRenamed={(id, name) => setProfiles((ps) => ps.map((x) => x.id === id ? { ...x, name } : x))}
                  onDeleted={(id) => setProfiles((ps) => ps.filter((x) => x.id !== id))}
                />
              </div>
            ))}
            <Link href="/onboarding" style={{
              display: "flex", alignItems: "center", gap: "0.75rem",
              padding: "0.9375rem 1.25rem", background: "transparent",
              border: "1.5px dashed var(--border-2)", borderRadius: "var(--r)",
              textDecoration: "none", color: "var(--text-3)", fontSize: "0.875rem", fontWeight: 500,
              transition: "border-color 0.15s, color 0.15s, background 0.15s",
            }}
              onMouseEnter={(e) => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = "var(--accent-line)"; el.style.color = "var(--accent)"; el.style.background = "var(--accent-subtle)"; }}
              onMouseLeave={(e) => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = "var(--border-2)"; el.style.color = "var(--text-3)"; el.style.background = "transparent"; }}
            >
              <Plus size={15} /> Add another business
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
