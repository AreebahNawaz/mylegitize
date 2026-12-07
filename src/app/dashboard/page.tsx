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
  id: string;
  name: string;
  businessType: string;
  legalStructure: string;
  city: string;
  state: string;
}

const TYPE_LABELS: Record<string, string> = {
  RESTAURANT: "Restaurant / Food", RETAIL: "Retail",
  SERVICES: "Professional Services", MANUFACTURING: "Manufacturing",
  IMPORT_EXPORT: "Import / Export", ECOMMERCE: "E-commerce",
  CONSTRUCTION: "Construction", HEALTHCARE: "Healthcare",
  EDUCATION: "Education", NONPROFIT: "Nonprofit", OTHER: "Other",
};

const STRUCTURE_LABELS: Record<string, string> = {
  SOLE_PROPRIETORSHIP: "Sole Proprietorship", PARTNERSHIP: "Partnership",
  LLC: "LLC", S_CORP: "S Corp", C_CORP: "C Corp",
  NONPROFIT_CORP: "Nonprofit Corp", OTHER: "Other",
};

function ProfileRow({
  profile,
  onRenamed,
  onDeleted,
}: {
  profile: Profile;
  onRenamed: (id: string, name: string) => void;
  onDeleted: (id: string) => void;
}) {
  const [menuOpen, setMenuOpen]   = useState(false);
  const [editing, setEditing]     = useState(false);
  const [draft, setDraft]         = useState(profile.name);
  const [saving, setSaving]       = useState(false);
  const [deleting, setDeleting]   = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setMenuOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [menuOpen]);

  useEffect(() => {
    if (editing) setTimeout(() => inputRef.current?.focus(), 50);
  }, [editing]);

  async function saveRename() {
    const trimmed = draft.trim();
    if (!trimmed || trimmed === profile.name) { setEditing(false); return; }
    setSaving(true);
    const res = await fetch(`/api/business-profiles/${profile.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: trimmed }),
    });
    setSaving(false);
    if (res.ok) { onRenamed(profile.id, trimmed); setEditing(false); }
  }

  async function deleteProfile() {
    setDeleting(true);
    await fetch(`/api/business-profiles/${profile.id}`, { method: "DELETE" });
    onDeleted(profile.id);
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "1.125rem",
        padding: "1.125rem 1.375rem",
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--r)",
        transition: "border-color 0.18s, background 0.18s",
        position: "relative",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border-2)";
        (e.currentTarget as HTMLDivElement).style.background = "var(--surface-2)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLDivElement).style.borderColor = "var(--border)";
        (e.currentTarget as HTMLDivElement).style.background = "var(--surface)";
      }}
    >
      {/* Icon */}
      <div style={{
        width: 38, height: 38, borderRadius: "var(--r-sm)", flexShrink: 0,
        background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Building2 size={16} color="var(--accent)" strokeWidth={1.75} />
      </div>

      {/* Name / edit field */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <div style={{ display: "flex", gap: "0.375rem", alignItems: "center" }}>
            <input
              ref={inputRef}
              className="input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveRename(); if (e.key === "Escape") setEditing(false); }}
              style={{ padding: "0.375rem 0.625rem", fontSize: "0.9375rem", height: "auto" }}
            />
            <button className="btn-ghost" onClick={saveRename} disabled={saving} style={{ padding: "0.375rem" }}>
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} color="var(--green)" />}
            </button>
            <button className="btn-ghost" onClick={() => { setEditing(false); setDraft(profile.name); }} style={{ padding: "0.375rem" }}>
              <X size={14} />
            </button>
          </div>
        ) : (
          <>
            <div style={{ fontWeight: 700, fontSize: "0.9375rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {profile.name}
            </div>
            <div style={{ fontSize: "0.8125rem", color: "var(--text-3)", marginTop: 2 }}>
              {TYPE_LABELS[profile.businessType] ?? profile.businessType}
              {profile.legalStructure && ` · ${STRUCTURE_LABELS[profile.legalStructure] ?? profile.legalStructure}`}
              {" · "}{profile.city}, {profile.state}
            </div>
          </>
        )}
      </div>

      {/* Action area */}
      {!editing && (
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
          {/* Open dashboard */}
          <Link
            href={`/dashboard/${profile.id}`}
            style={{
              display: "flex", alignItems: "center", gap: "0.3125rem",
              padding: "0.4375rem 0.75rem",
              background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
              borderRadius: "var(--r-sm)", textDecoration: "none",
              fontSize: "0.8125rem", fontWeight: 600, color: "var(--accent)",
              transition: "background 0.13s",
            }}
            onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "rgba(79,109,255,0.14)")}
            onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.background = "var(--accent-subtle)")}
          >
            Open <ChevronRight size={12} />
          </Link>

          {/* More menu */}
          <div ref={menuRef} style={{ position: "relative" }}>
            <button
              className="btn-ghost"
              onClick={() => setMenuOpen((o) => !o)}
              style={{ padding: "0.4375rem" }}
            >
              <MoreHorizontal size={15} />
            </button>

            {menuOpen && (
              <div
                style={{
                  position: "absolute", top: "calc(100% + 4px)", right: 0,
                  background: "var(--surface-2)", border: "1px solid var(--border-2)",
                  borderRadius: "var(--r-sm)", minWidth: 148, zIndex: 20,
                  boxShadow: "0 8px 24px rgba(0,0,0,0.4)",
                  overflow: "hidden",
                }}
              >
                <button
                  onClick={() => { setMenuOpen(false); setEditing(true); }}
                  style={{
                    display: "flex", alignItems: "center", gap: "0.5rem",
                    width: "100%", padding: "0.625rem 0.875rem",
                    background: "none", border: "none", cursor: "pointer",
                    fontSize: "0.875rem", fontWeight: 500, color: "var(--text-2)",
                    transition: "background 0.12s, color 0.12s", textAlign: "left",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.04)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = "none"; (e.currentTarget as HTMLButtonElement).style.color = "var(--text-2)"; }}
                >
                  <Pencil size={13} /> Rename
                </button>

                {!confirmDel ? (
                  <button
                    onClick={() => setConfirmDel(true)}
                    style={{
                      display: "flex", alignItems: "center", gap: "0.5rem",
                      width: "100%", padding: "0.625rem 0.875rem",
                      background: "none", border: "none", cursor: "pointer",
                      fontSize: "0.875rem", fontWeight: 500, color: "var(--red)",
                      transition: "background 0.12s", textAlign: "left",
                    }}
                    onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "var(--red-subtle)")}
                    onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.background = "none")}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                ) : (
                  <div style={{ padding: "0.625rem 0.875rem", borderTop: "1px solid var(--border)" }}>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginBottom: "0.5rem" }}>
                      Remove this business?
                    </div>
                    <div style={{ display: "flex", gap: "0.375rem" }}>
                      <button
                        onClick={deleteProfile}
                        disabled={deleting}
                        style={{
                          flex: 1, padding: "0.375rem", background: "var(--red-subtle)",
                          border: "1px solid var(--red-line)", borderRadius: "var(--r-xs)",
                          color: "var(--red)", fontSize: "0.75rem", fontWeight: 600,
                          cursor: "pointer",
                        }}
                      >
                        {deleting ? <Loader2 size={12} className="animate-spin" /> : "Yes, remove"}
                      </button>
                      <button
                        onClick={() => { setConfirmDel(false); setMenuOpen(false); }}
                        style={{
                          flex: 1, padding: "0.375rem", background: "none",
                          border: "1px solid var(--border)", borderRadius: "var(--r-xs)",
                          color: "var(--text-3)", fontSize: "0.75rem", cursor: "pointer",
                        }}
                      >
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
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    fetch("/api/business-profiles")
      .then((r) => { if (r.status === 401) { router.push("/login"); return null; } return r.json(); })
      .then((d) => { if (d) setProfiles(d.profiles ?? []); setLoading(false); });
  }, [router]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Loader2 size={26} color="var(--accent)" className="animate-spin" />
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <nav style={{
        height: 56, borderBottom: "1px solid var(--border)", padding: "0 1.75rem",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        background: "var(--bg-2)", position: "sticky", top: 0, zIndex: 50,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <span style={{ fontWeight: 800, fontSize: "0.9375rem", letterSpacing: "-0.02em" }}>Legitize</span>
        </div>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <Link href="/onboarding" className="btn-primary" style={{ fontSize: "0.8125rem", padding: "0.4375rem 0.875rem" }}>
            <Plus size={13} /> Add business
          </Link>
          <button className="btn-ghost" onClick={() => signOut({ callbackUrl: "/login" })} style={{ fontSize: "0.8125rem" }}>
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "2.5rem 1.5rem" }}>
        <div style={{ marginBottom: "2rem" }}>
          <h1 style={{ fontSize: "1.375rem", fontWeight: 800, letterSpacing: "-0.022em", marginBottom: "0.3125rem" }}>
            Your businesses
          </h1>
          <p style={{ color: "var(--text-2)", fontSize: "0.9375rem" }}>
            Select a business to open its compliance dashboard.
          </p>
        </div>

        {profiles.length === 0 ? (
          <div style={{
            background: "var(--surface)", border: "1px solid var(--border)",
            borderRadius: "var(--r-lg)", padding: "4rem 2rem", textAlign: "center",
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: "var(--r)",
              background: "var(--accent-subtle)", border: "1px solid var(--accent-line)",
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 1.25rem",
            }}>
              <Building2 size={22} color="var(--accent)" strokeWidth={1.5} />
            </div>
            <div style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "0.4375rem" }}>No businesses yet</div>
            <p style={{ color: "var(--text-2)", fontSize: "0.9375rem", marginBottom: "1.75rem", maxWidth: 340, margin: "0 auto 1.75rem" }}>
              Add your first business to generate your personalised compliance checklist.
            </p>
            <Link href="/onboarding" className="btn-primary">
              <Plus size={14} /> Add my first business
            </Link>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
            {profiles.map((p) => (
              <ProfileRow
                key={p.id}
                profile={p}
                onRenamed={(id, name) =>
                  setProfiles((ps) => ps.map((x) => x.id === id ? { ...x, name } : x))
                }
                onDeleted={(id) =>
                  setProfiles((ps) => ps.filter((x) => x.id !== id))
                }
              />
            ))}
            <Link
              href="/onboarding"
              style={{
                display: "flex", alignItems: "center", gap: "0.75rem",
                padding: "1rem 1.375rem", background: "transparent",
                border: "1px dashed var(--border-2)", borderRadius: "var(--r)",
                textDecoration: "none", color: "var(--text-3)",
                fontSize: "0.875rem", fontWeight: 500,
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
