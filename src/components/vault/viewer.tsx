"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icons";
import { Rosette } from "@/components/guilloche";
import { ConfirmDialog, Modal } from "@/components/overlay";
import { formatDate, daysUntil, relativeDays, timeAgo } from "@/lib/dates";
import { formatBytes } from "@/lib/format";
import type { DocumentSummaryDTO } from "@/lib/types";
import { docState, serialFor } from "@/components/vault/certificate-card";
import {
  decryptDocument,
  fileKind,
  WrongPassphraseError,
  type DecryptedDocument,
  type VaultSession,
} from "@/components/vault/session";

type Stage = "fetch" | "unwrap" | "decrypt" | "done" | "error";

const STAGES: { key: Exclude<Stage, "done" | "error">; label: string }[] = [
  { key: "fetch", label: "Fetching ciphertext" },
  { key: "unwrap", label: "Unwrapping key · PBKDF2" },
  { key: "decrypt", label: "Decrypting · AES-256-GCM" },
];

export function DocumentViewer({
  doc,
  profileId,
  ruleName,
  session,
  onClose,
  onDeleted,
  onRenew,
}: {
  doc: DocumentSummaryDTO | null;
  profileId: string;
  ruleName?: string;
  session: VaultSession;
  onClose: () => void;
  onDeleted: (doc: DocumentSummaryDTO) => void;
  onRenew: (doc: DocumentSummaryDTO) => void;
}) {
  const [pane, setPane] = useState<"details" | "security" | "activity">("details");
  const [activity, setActivity] = useState<{ id: string; at: string; action: string; device: string; ip: string | null }[] | null>(null);
  const [stage, setStage] = useState<Stage>("fetch");
  const [error, setError] = useState("");
  const [file, setFile] = useState<DecryptedDocument | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const urlRef = useRef<string | null>(null);
  const docId = doc?.id ?? null;
  const { touch } = session;
  const sessionRef = useRef(session);

  useEffect(() => {
    sessionRef.current = session;
  });

  useEffect(() => {
    if (!docId) return;
    let cancelled = false;
    setStage("fetch");
    setError("");
    setFile(null);
    touch();

    setPane("details");
    setActivity(null);
    decryptDocument(profileId, docId, sessionRef.current, (s) => !cancelled && setStage(s))
      .then((f) => {
        if (cancelled) {
          URL.revokeObjectURL(f.url);
          return;
        }
        urlRef.current = f.url;
        setFile(f);
        setStage("done");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setStage("error");
        setError(
          err instanceof WrongPassphraseError
            ? err.message
            : err instanceof Error
              ? err.message
              : "Decryption failed.",
        );
      });

    return () => {
      cancelled = true;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [docId, profileId, attempt, touch]);

  useEffect(() => {
    if (pane !== "activity" || !docId || activity) return;
    let cancelled = false;
    fetch(`/api/business-profiles/${profileId}/access-log`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { events: [] }))
      .then((b: { events?: { id: string; at: string; action: string; device: string; ip: string | null; documentId: string }[] }) => {
        if (!cancelled) setActivity((b.events ?? []).filter((e) => e.documentId === docId));
      })
      .catch(() => !cancelled && setActivity([]));
    return () => {
      cancelled = true;
    };
  }, [pane, docId, profileId, activity]);

  async function remove() {
    if (!doc) return;
    setDeleting(true);
    const res = await fetch(`/api/business-profiles/${profileId}/documents/${doc.id}`, { method: "DELETE" }).catch(() => null);
    setDeleting(false);
    if (res?.ok) {
      setConfirm(false);
      onDeleted(doc);
    } else {
      setError("Couldn't delete the document. Please try again.");
      setConfirm(false);
    }
  }

  const kind = file ? fileKind(file.mimeType) : doc ? fileKind(doc.mimeType) : "file";
  const state = doc ? docState(doc) : "permanent";
  const days = doc?.expiryDate ? daysUntil(doc.expiryDate) : null;
  const stageIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <>
      <Modal open={!!doc} onClose={onClose} label={doc ? `Document: ${doc.name}` : "Document"} className="viewer">
        {doc && (
          <div className="viewer__grid">
            <div className="viewer__stage">
              {stage === "done" && file ? (
                kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={file.url} alt={doc.name} className="viewer__img" />
                ) : kind === "pdf" ? (
                  <iframe src={file.url} title={doc.name} className="viewer__pdf" />
                ) : (
                  <div className="viewer__generic">
                    <Icon name="file-text" size={42} />
                    <p>Decrypted. This file type can&apos;t be previewed in the browser — download it to open.</p>
                  </div>
                )
              ) : stage === "error" ? (
                <div className="viewer__generic viewer__generic--error">
                  <Icon name="alert" size={38} />
                  <p>{error}</p>
                  {doc.isSample && <p className="muted">Sample documents open with the passphrase demo1234.</p>}
                  <button className="btn btn--brass btn--sm" onClick={() => setAttempt((a) => a + 1)}>
                    <Icon name="refresh" size={14} /> Try again
                  </button>
                </div>
              ) : (
                <div className="viewer__decrypting">
                  <div className="viewer__spinner" aria-hidden="true">
                    <Rosette seed={doc.id} size={140} rings={3} strokeWidth={0.7} />
                    <Icon name="unlock" size={26} />
                  </div>
                  <ol className="viewer__steps" aria-live="polite">
                    {STAGES.map((s, i) => (
                      <li key={s.key} className={i < stageIndex ? "is-done" : i === stageIndex ? "is-active" : ""}>
                        <span>
                          {i < stageIndex ? (
                            <Icon name="check" size={12} strokeWidth={2.6} />
                          ) : i === stageIndex ? (
                            <Icon name="loader" size={12} className="spin" />
                          ) : null}
                        </span>
                        {s.label}
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>

            <aside className="viewer__side">
              <div className="viewer__head">
                <span className="eyebrow eyebrow--plain">{doc.isSample ? "Sample document" : "Sealed document"}</span>
                <button className="icon-btn" onClick={onClose} aria-label="Close viewer">
                  <Icon name="x" size={18} />
                </button>
              </div>
              <h2 className="viewer__title display">{doc.name}</h2>
              <span className={`pill pill--${state === "expired" ? "bad" : state === "expiring" ? "warn" : state === "valid" ? "ok" : "sig"}`}>
                <span className="pill__dot" />
                {state === "expired"
                  ? `Expired ${relativeDays(days ?? 0)}`
                  : state === "expiring" || state === "valid"
                    ? `Expires ${relativeDays(days ?? 0)}`
                    : "No expiry date"}
              </span>

              <div className="viewer__tabs" role="tablist" aria-label="Document information">
                {(
                  [
                    ["details", "Details"],
                    ["security", "Security"],
                    ["activity", "Activity"],
                  ] as const
                ).map(([k, label]) => (
                  <button key={k} role="tab" aria-selected={pane === k} className={pane === k ? "is-on" : ""} onClick={() => setPane(k)}>
                    {label}
                  </button>
                ))}
              </div>

              {pane === "details" && (
                <dl className="viewer__facts">
                  <div>
                    <dt>Number</dt>
                    <dd className="mono">{serialFor(doc)}</dd>
                  </div>
                  <div>
                    <dt>Issued by</dt>
                    <dd>{doc.issuingAuthority ?? "—"}</dd>
                  </div>
                  <div>
                    <dt>Issued</dt>
                    <dd>{doc.issuedDate ? formatDate(doc.issuedDate) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Expires</dt>
                    <dd>{doc.expiryDate ? formatDate(doc.expiryDate) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Requirement</dt>
                    <dd>{ruleName ?? "Not linked"}</dd>
                  </div>
                  <div>
                    <dt>File</dt>
                    <dd className="viewer__file">
                      {doc.originalFileName} · {formatBytes(file?.blob.size ?? doc.sizeBytes)}
                    </dd>
                  </div>
                  <div>
                    <dt>Sealed</dt>
                    <dd>{formatDate(doc.uploadedAt)}</dd>
                  </div>
                </dl>
              )}

              {pane === "security" && (
                <div className="viewer__security">
                  <div className="sec-row">
                    <span>Cipher</span>
                    <b className="mono">AES-256-GCM</b>
                  </div>
                  <div className="sec-row">
                    <span>Key derivation</span>
                    <b className="mono">PBKDF2-SHA256 · 310,000</b>
                  </div>
                  <div className="sec-row">
                    <span>Where decrypted</span>
                    <b>This browser only</b>
                  </div>
                  <div className="sec-row">
                    <span>IV (public)</span>
                    <b className="mono">{file ? file.iv : "…"}</b>
                  </div>
                  <div className="sec-row">
                    <span>Ciphertext</span>
                    <b className="mono">{file ? formatBytes(file.cipherBytes) : "…"}</b>
                  </div>
                  <div className="sec-print">
                    <span>SHA-256 fingerprint of stored ciphertext</span>
                    <code className="mono">{file ? file.fingerprint.replace(/(.{8})/g, "$1 ").trim() : "Decrypt to compute…"}</code>
                    <small>Matches what&apos;s on our servers byte-for-byte. Any tampering would change it — and fail GCM authentication.</small>
                  </div>
                </div>
              )}

              {pane === "activity" && (
                <div className="viewer__activity">
                  {activity === null ? (
                    <p className="muted">Loading access history…</p>
                  ) : activity.length === 0 ? (
                    <p className="muted">No recorded access yet.</p>
                  ) : (
                    <ol>
                      {activity.map((e) => (
                        <li key={e.id}>
                          <Icon name={e.action === "upload" ? "upload" : "unlock"} size={13} />
                          <span>
                            <b>{e.action === "upload" ? "Sealed & uploaded" : "Fetched for decryption"}</b>
                            <em>
                              {e.device}
                              {e.ip ? ` · ${e.ip}` : ""}
                            </em>
                          </span>
                          <time className="mono">{timeAgo(e.at)}</time>
                        </li>
                      ))}
                    </ol>
                  )}
                  <p className="viewer__activity-note">Visible only to you. We never share access logs.</p>
                </div>
              )}

              <div className="viewer__actions">
                {stage === "done" && file ? (
                  <>
                    <a href={file.url} download={file.fileName} className="btn btn--brass btn--block">
                      <Icon name="download" size={16} /> Download original
                    </a>
                    {(kind === "pdf" || kind === "image") && (
                      <a href={file.url} target="_blank" rel="noopener noreferrer" className="btn btn--line btn--block viewer__ghost">
                        <Icon name="maximize" size={16} /> Open full screen
                      </a>
                    )}
                  </>
                ) : (
                  <button className="btn btn--brass btn--block" disabled>
                    <Icon name="lock" size={16} /> {stage === "error" ? "Unavailable" : "Decrypting…"}
                  </button>
                )}
                {doc.checklistItemId && (
                  <button className="btn btn--line btn--block viewer__ghost" onClick={() => onRenew(doc)}>
                    <Icon name="refresh" size={16} /> Seal a renewal
                  </button>
                )}
                <button className="btn btn--ghost btn--block viewer__delete" onClick={() => setConfirm(true)}>
                  <Icon name="trash" size={16} /> Delete from vault
                </button>
              </div>
            </aside>
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={confirm}
        title="Delete this document?"
        body={
          <>
            <strong>{doc?.name}</strong> will be permanently removed from the vault. This can&apos;t be undone.
          </>
        }
        confirmLabel="Delete"
        busy={deleting}
        onConfirm={() => void remove()}
        onClose={() => !deleting && setConfirm(false)}
      />
    </>
  );
}
