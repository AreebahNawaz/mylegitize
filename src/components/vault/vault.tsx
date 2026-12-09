"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { useToast } from "@/components/overlay";
import { unwrapKey } from "@/lib/crypto";
import { formatBytes, pluralize } from "@/lib/format";
import type { ChecklistItemDTO, DocumentSummaryDTO } from "@/lib/types";
import { VaultDoor, type DoorState } from "@/components/vault/vault-door";
import { CertificateCard, docState, type DocState } from "@/components/vault/certificate-card";
import { DocumentViewer } from "@/components/vault/viewer";
import { Deposit } from "@/components/vault/deposit";
import { VaultShelf, VaultTimeline } from "@/components/vault/vault-views";
import { AUTO_LOCK_MS, cryptoAvailable, fetchWrappedKey, type VaultSession } from "@/components/vault/session";

type Filter = "all" | DocState | "unlinked";
type Sort = "recent" | "expiry" | "name";
type View = "shelf" | "grid" | "timeline";

const FILTERS: { key: Filter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "expiring", label: "Expiring" },
  { key: "expired", label: "Expired" },
  { key: "valid", label: "Valid" },
  { key: "permanent", label: "No expiry" },
  { key: "unlinked", label: "Unlinked" },
];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function LockTimer({ remaining }: { remaining: number }) {
  const mins = Math.floor(remaining / 60000);
  const secs = Math.floor((remaining % 60000) / 1000);
  const frac = Math.max(0, Math.min(1, remaining / AUTO_LOCK_MS));
  const r = 9;
  const c = 2 * Math.PI * r;
  return (
    <span className={`lock-timer${remaining < 60000 ? " is-low" : ""}`} title="The vault locks itself after 10 minutes without activity">
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <circle cx="12" cy="12" r={r} className="lock-timer__track" />
        <circle cx="12" cy="12" r={r} className="lock-timer__arc" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} transform="rotate(-90 12 12)" />
      </svg>
      <span className="mono">
        {mins}:{String(secs).padStart(2, "0")}
      </span>
    </span>
  );
}

export function Vault({
  profileId,
  items,
  session,
  preselectItemId,
  onPreselectHandled,
  onChanged,
  onRequestUpload,
}: {
  profileId: string;
  items: ChecklistItemDTO[];
  session: VaultSession;
  preselectItemId: string | null;
  onPreselectHandled: () => void;
  onChanged: () => void;
  onRequestUpload: (itemId: string) => void;
}) {
  const { toast } = useToast();
  const [docs, setDocs] = useState<DocumentSummaryDTO[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [door, setDoor] = useState<DoorState>("idle");
  const [showArchive, setShowArchive] = useState(!!session.passphrase);
  const [pass, setPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [unlockError, setUnlockError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [viewing, setViewing] = useState<DocumentSummaryDTO | null>(null);
  const [depositOpen, setDepositOpen] = useState(false);
  const [freshId, setFreshId] = useState<string | null>(null);
  const [secure, setSecure] = useState(true);
  const [view, setView] = useState<View>("shelf");
  const [query, setQuery] = useState("");
  const passRef = useRef<HTMLInputElement>(null);

  const ruleNameByItem = useMemo(() => new Map(items.map((i) => [i.id, i.rule.name])), [items]);
  const isOpen = !!session.passphrase;

  const loadDocs = useCallback(async () => {
    setLoadError(false);
    try {
      const res = await fetch(`/api/business-profiles/${profileId}/documents`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const body = (await res.json()) as { documents?: DocumentSummaryDTO[] };
      setDocs(body.documents ?? []);
    } catch {
      setLoadError(true);
      setDocs((d) => d ?? []);
    }
  }, [profileId]);

  useEffect(() => {
    setSecure(cryptoAvailable());
    void loadDocs();
  }, [loadDocs]);

  // Locking from elsewhere (auto-lock) closes the archive and any open panels.
  useEffect(() => {
    if (!isOpen) {
      setShowArchive(false);
      setDoor("idle");
      setViewing(null);
      setDepositOpen(false);
    }
  }, [isOpen]);

  // Shift + L locks the vault instantly from anywhere on the page.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return;
      if (e.shiftKey && e.key.toLowerCase() === "l") {
        session.lock();
        toast({ title: "Vault locked", description: "Keys were cleared from memory.", tone: "neutral" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, session, toast]);

  // Arriving from "Upload document" on the checklist opens the deposit panel.
  useEffect(() => {
    if (preselectItemId && isOpen && showArchive) {
      setDepositOpen(true);
    }
  }, [preselectItemId, isOpen, showArchive]);

  const hasDocs = (docs?.length ?? 0) > 0;
  const preselectName = preselectItemId ? ruleNameByItem.get(preselectItemId) : undefined;

  async function unlock(e: FormEvent) {
    e.preventDefault();
    setUnlockError("");
    if (!secure) return;
    if (pass.length < 8) {
      setUnlockError("Vault passphrases are at least 8 characters.");
      setDoor("denied");
      return;
    }
    if (!hasDocs && pass !== confirmPass) {
      setUnlockError("The two passphrases don't match.");
      setDoor("denied");
      return;
    }

    setDoor("checking");
    const started = Date.now();
    try {
      if (hasDocs && docs) {
        // Prefer the user's own documents; try up to three distinct ones.
        const candidates = [...docs.filter((d) => !d.isSample), ...docs.filter((d) => d.isSample)].slice(0, 3);
        let ok = false;
        for (const d of candidates) {
          try {
            const wrapped = await fetchWrappedKey(profileId, d.id);
            await unwrapKey(wrapped, pass);
            ok = true;
            break;
          } catch {
            /* try the next document */
          }
        }
        if (!ok) {
          await sleep(Math.max(0, 900 - (Date.now() - started)));
          setDoor("denied");
          setUnlockError(
            docs.some((d) => d.isSample) && docs.every((d) => d.isSample)
              ? "Wrong passphrase. The sample documents open with demo1234."
              : "That passphrase doesn't open these documents.",
          );
          passRef.current?.select();
          return;
        }
      }
      await sleep(Math.max(0, 1100 - (Date.now() - started)));
      setDoor("opening");
      session.open(pass);
      setPass("");
      setConfirmPass("");
      await sleep(1500);
      setShowArchive(true);
    } catch {
      setDoor("denied");
      setUnlockError("We couldn't reach the vault. Check your connection and try again.");
    }
  }

  function lockNow() {
    session.lock();
    toast({ title: "Vault locked", description: "Keys were cleared from memory.", tone: "neutral" });
  }

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (docs ?? []).filter((d) => {
      if (
        q &&
        ![d.name, d.issuingAuthority ?? "", d.documentNumber ?? "", d.originalFileName].some((v) => v.toLowerCase().includes(q))
      )
        return false;
      if (filter === "all") return true;
      if (filter === "unlinked") return !d.checklistItemId;
      return docState(d) === filter;
    });
    return [...list].sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "expiry") {
        const ax = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
        const bx = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
        return ax - bx;
      }
      return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
    });
  }, [docs, filter, sort, query]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: 0, expiring: 0, expired: 0, valid: 0, permanent: 0, unlinked: 0 };
    for (const d of docs ?? []) {
      c.all++;
      c[docState(d)]++;
      if (!d.checklistItemId) c.unlinked++;
    }
    return c;
  }, [docs]);

  const totalBytes = (docs ?? []).reduce((sum, d) => sum + (d.sizeBytes || 0), 0);
  const linkedPct = docs && docs.length ? Math.round(((docs.length - counts.unlinked) / docs.length) * 100) : 0;
  const reqCovered = items.filter((i) => i.status !== "NOT_REQUIRED" && i.documents.length > 0).length;
  const reqTotal = items.filter((i) => i.status !== "NOT_REQUIRED").length;

  /* ─── Locked view ─────────────────────────────────────────────────────── */

  if (!showArchive) {
    return (
      <section className="vault vault--locked" aria-label="Document vault (locked)">
        <div className="vault__noise" aria-hidden="true" />
        <div className="vault__locked-grid">
          <div className={`vault__door-wrap${door === "denied" ? " shake" : ""}`} onAnimationEnd={(e) => e.target === e.currentTarget && door === "denied" && setDoor("idle")}>
            <VaultDoor state={door === "denied" ? "denied" : door} />
          </div>

          <div className="vault__lockpanel">
            <span className="eyebrow">The Vault</span>
            <h2 className="vault__title display">
              {docs === null ? (
                "Checking the vault…"
              ) : hasDocs ? (
                <>
                  {pluralize(docs.length, "document")} <em>sealed.</em>
                </>
              ) : (
                <>
                  Set your vault <em>passphrase.</em>
                </>
              )}
            </h2>
            <p className="vault__lede">
              {hasDocs
                ? "Enter your vault passphrase to decrypt. It never leaves this browser — we only store ciphertext."
                : "This passphrase encrypts every document you deposit. We never see it and can't recover it, so keep it somewhere safe."}
            </p>

            {hasDocs && docs && (
              <div className="vault__ledger" aria-label="Vault contents summary">
                <span>
                  <strong>{counts.valid + counts.permanent}</strong> current
                </span>
                <span className={counts.expiring ? "is-warn" : ""}>
                  <strong>{counts.expiring}</strong> expiring
                </span>
                <span className={counts.expired ? "is-bad" : ""}>
                  <strong>{counts.expired}</strong> expired
                </span>
              </div>
            )}

            {preselectName && (
              <div className="notice notice--info vault__preselect">
                <Icon name="upload" size={15} /> Unlock to upload a document for <strong>{preselectName}</strong>.
              </div>
            )}

            {!secure ? (
              <div className="notice notice--warning">
                <Icon name="alert" size={16} /> The vault needs a secure connection. Open Legitize over HTTPS or on localhost to
                use encryption.
              </div>
            ) : (
              <form className="vault__form" onSubmit={unlock} noValidate>
                <div className="vault__field">
                  <Icon name="key" size={17} />
                  <input
                    ref={passRef}
                    type={showPass ? "text" : "password"}
                    className="vault__input"
                    placeholder={hasDocs ? "Vault passphrase" : "Create a passphrase (8+ characters)"}
                    value={pass}
                    onChange={(e) => {
                      setPass(e.target.value);
                      if (unlockError) setUnlockError("");
                    }}
                    autoComplete={hasDocs ? "current-password" : "new-password"}
                    aria-label="Vault passphrase"
                    aria-invalid={unlockError ? true : undefined}
                    disabled={door === "checking" || door === "opening" || docs === null}
                  />
                  <button
                    type="button"
                    className="vault__eye"
                    onClick={() => setShowPass((s) => !s)}
                    aria-label={showPass ? "Hide passphrase" : "Show passphrase"}
                  >
                    <Icon name={showPass ? "eye-off" : "eye"} size={16} />
                  </button>
                </div>
                {!hasDocs && docs !== null && (
                  <div className="vault__field">
                    <Icon name="check" size={17} />
                    <input
                      type={showPass ? "text" : "password"}
                      className="vault__input"
                      placeholder="Repeat passphrase"
                      value={confirmPass}
                      onChange={(e) => setConfirmPass(e.target.value)}
                      autoComplete="new-password"
                      aria-label="Repeat vault passphrase"
                      disabled={door === "checking" || door === "opening"}
                    />
                  </div>
                )}
                {unlockError && (
                  <p className="vault__error" role="alert">
                    <Icon name="alert-circle" size={14} /> {unlockError}
                  </p>
                )}
                <button
                  type="submit"
                  className="btn btn--brass btn--lg btn--block"
                  disabled={door === "checking" || door === "opening" || docs === null}
                >
                  {door === "checking" ? (
                    <>
                      <Icon name="loader" size={17} className="spin" /> Turning the dial…
                    </>
                  ) : door === "opening" ? (
                    <>
                      <Icon name="unlock" size={17} /> Opening…
                    </>
                  ) : (
                    <>
                      <Icon name="unlock" size={17} /> {hasDocs ? "Unlock vault" : "Create vault"}
                    </>
                  )}
                </button>
                {docs?.some((d) => d.isSample) && (
                  <p className="vault__hint mono">
                    <Icon name="sparkle" size={13} /> Demo vault passphrase: <strong>demo1234</strong>
                  </p>
                )}
              </form>
            )}

            <ul className="vault__specs mono">
              <li>AES-256-GCM</li>
              <li>PBKDF2 · 310k</li>
              <li>Zero-knowledge</li>
            </ul>
            {loadError && (
              <p className="vault__error">
                <Icon name="alert-circle" size={14} /> Couldn&apos;t load the vault contents.{" "}
                <button className="link" onClick={() => void loadDocs()}>
                  Retry
                </button>
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }

  /* ─── Open archive ────────────────────────────────────────────────────── */

  return (
    <section className="vault vault--open" aria-label="Document vault">
      <div className="vault__noise" aria-hidden="true" />
      <header className="vault__bar">
        <div>
          <span className="vault__status mono">
            <span className="vault__status-led" /> Vault open
          </span>
          <h2 className="vault__title display">
            {docs && docs.length > 0 ? (
              <>
                {pluralize(docs.length, "document")} <em>in the archive.</em>
              </>
            ) : (
              <>
                An empty vault, <em>ready.</em>
              </>
            )}
          </h2>
        </div>
        <div className="vault__bar-actions">
          {session.remaining !== null && <LockTimer remaining={session.remaining} />}
          <button className="btn btn--line btn--sm vault__btn-ghost" onClick={lockNow}>
            <Icon name="lock" size={14} /> Lock
          </button>
          <button className="btn btn--brass btn--sm" onClick={() => setDepositOpen((o) => !o)} aria-expanded={depositOpen}>
            <Icon name={depositOpen ? "x" : "plus"} size={15} /> {depositOpen ? "Close" : "Deposit"}
          </button>
        </div>
      </header>

      {docs && docs.length > 0 && (
        <div className="vault__stats">
          <div>
            <span className="mono">Sealed</span>
            <strong>{docs.length}</strong>
            <small>{totalBytes ? formatBytes(totalBytes) + " of ciphertext" : "encrypted documents"}</small>
          </div>
          <div>
            <span className="mono">Coverage</span>
            <strong>
              {reqCovered}
              <em>/{reqTotal}</em>
            </strong>
            <small>requirements with proof on file</small>
            <i className="vault__meter">
              <b style={{ transform: `scaleX(${reqTotal ? reqCovered / reqTotal : 0})` }} />
            </i>
          </div>
          <div className={counts.expiring ? "is-warn" : ""}>
            <span className="mono">Expiring ≤ 30d</span>
            <strong>{counts.expiring}</strong>
            <small>renew before they lapse</small>
          </div>
          <div className={counts.expired ? "is-bad" : ""}>
            <span className="mono">Expired</span>
            <strong>{counts.expired}</strong>
            <small>{linkedPct}% of files linked to a requirement</small>
          </div>
        </div>
      )}

      <div className={`vault__deposit${depositOpen ? " is-open" : ""}`}>
        <div className="vault__deposit-inner">
          {depositOpen && (
            <Deposit
              profileId={profileId}
              items={items}
              session={session}
              preselectItemId={preselectItemId}
              onClose={() => {
                setDepositOpen(false);
                onPreselectHandled();
              }}
              onSealed={(doc) => {
                setDepositOpen(false);
                onPreselectHandled();
                setDocs((list) => [doc, ...(list ?? []).filter((d) => d.id !== doc.id)]);
                setFreshId(doc.id);
                setFilter("all");
                setSort("recent");
                toast({ title: "Document sealed", description: doc.name, tone: "success" });
                onChanged();
              }}
            />
          )}
        </div>
      </div>

      {docs && docs.length > 0 ? (
        <>
          <div className="vault__toolbar">
            <div className="seg seg--dark seg--scroll" role="radiogroup" aria-label="Filter documents">
              {FILTERS.filter((f) => f.key === "all" || counts[f.key] > 0).map((f) => (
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
            <div className="vault__tools">
            <label className="vault__search">
              <Icon name="search" size={15} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search the archive" aria-label="Search documents" />
            </label>
            <div className="vault__views" role="radiogroup" aria-label="Vault view">
              {(
                [
                  ["shelf", "shelf", "Shelf"],
                  ["grid", "grid", "Grid"],
                  ["timeline", "timeline", "Timeline"],
                ] as const
              ).map(([key, icon, label]) => (
                <button key={key} role="radio" aria-checked={view === key} className={view === key ? "is-on" : ""} onClick={() => setView(key)} title={label}>
                  <Icon name={icon} size={15} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
            <label className="vault__sort">
              <span className="sr-only">Sort documents</span>
              <Icon name="list" size={15} />
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="recent">Recently sealed</option>
                <option value="expiry">Expiry date</option>
                <option value="name">Name</option>
              </select>
            </label>
            </div>
          </div>
          {visible.length === 0 ? (
            <div className="vault__empty">
              <Icon name="filter" size={24} />
              <p>No documents match this filter.</p>
            </div>
          ) : view === "shelf" ? (
            <VaultShelf
              docs={visible}
              ruleNames={ruleNameByItem}
              freshId={freshId}
              onOpen={(d) => {
                session.touch();
                setViewing(d);
              }}
            />
          ) : view === "timeline" ? (
            <VaultTimeline
              docs={visible}
              onOpen={(d) => {
                session.touch();
                setViewing(d);
              }}
            />
          ) : (
            <div className="vault__grid">
              {visible.map((d, i) => (
                <CertificateCard
                  key={d.id}
                  doc={d}
                  index={i}
                  fresh={d.id === freshId}
                  ruleName={d.checklistItemId ? ruleNameByItem.get(d.checklistItemId) : undefined}
                  onOpen={() => {
                    session.touch();
                    setViewing(d);
                  }}
                />
              ))}
            </div>
          )}
        </>
      ) : (
        !depositOpen && (
          <div className="vault__empty vault__empty--big">
            <div className="vault__empty-slot" aria-hidden="true">
              <span />
            </div>
            <h3 className="display">Nothing deposited yet.</h3>
            <p>Licenses, permits, EIN letters, certificates — seal them here and Legitize tracks their expiry for you.</p>
            <button className="btn btn--brass btn--lg" onClick={() => setDepositOpen(true)}>
              <Icon name="plus" size={16} /> Make the first deposit
            </button>
          </div>
        )
      )}

      <p className="vault__footnote mono" style={{ "--i": 0 } as CSSProperties}>
        <Icon name="shield-check" size={13} /> Files are decrypted only in this browser. Locks after 10 idle minutes · press <kbd>Shift</kbd>+<kbd>L</kbd> to lock now.
      </p>

      <DocumentViewer
        doc={viewing}
        profileId={profileId}
        ruleName={viewing?.checklistItemId ? ruleNameByItem.get(viewing.checklistItemId) : undefined}
        session={session}
        onClose={() => setViewing(null)}
        onRenew={(doc) => {
          setViewing(null);
          if (doc.checklistItemId) onRequestUpload(doc.checklistItemId);
          setDepositOpen(true);
        }}
        onDeleted={(doc) => {
          setViewing(null);
          setDocs((list) => (list ?? []).filter((d) => d.id !== doc.id));
          toast({ title: "Document deleted", description: doc.name, tone: "success" });
          onChanged();
        }}
      />
    </section>
  );
}
