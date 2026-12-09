"use client";

import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type FormEvent } from "react";
import { Icon } from "@/components/icons";
import { encryptFile, generateFileKey, toArrayBuffer, toHex, wrapKey } from "@/lib/crypto";
import { VAULT_ALLOWED_MIME_TYPES, VAULT_MAX_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/format";
import type { ChecklistItemDTO, DocumentSummaryDTO } from "@/lib/types";
import { uploadWithProgress, type VaultSession } from "@/components/vault/session";

const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.tif,.tiff,.doc,.docx";
const EXT_MIME: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  tif: "image/tiff",
  tiff: "image/tiff",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const HEX_CELLS = 64;

type Phase = "read" | "key" | "encrypt" | "wrap" | "upload" | "sealed";
const PHASES: { key: Phase; label: string }[] = [
  { key: "read", label: "Reading file" },
  { key: "key", label: "Generating a 256-bit file key" },
  { key: "encrypt", label: "Encrypting · AES-256-GCM" },
  { key: "wrap", label: "Wrapping key · PBKDF2 × 310,000" },
  { key: "upload", label: "Depositing ciphertext" },
];

function mimeFor(file: File): string {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const t = (file.type || "").toLowerCase().replace("image/jpg", "image/jpeg");
  if ((VAULT_ALLOWED_MIME_TYPES as readonly string[]).includes(t)) return t;
  return EXT_MIME[ext] ?? t;
}

function prettyName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[_\-.]+/g, " ").replace(/\s+/g, " ").trim();
  return base ? base.charAt(0).toUpperCase() + base.slice(1) : "Untitled document";
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Deposit({
  profileId,
  items,
  session,
  preselectItemId,
  onClose,
  onSealed,
}: {
  profileId: string;
  items: ChecklistItemDTO[];
  session: VaultSession;
  preselectItemId?: string | null;
  onClose: () => void;
  onSealed: (doc: DocumentSummaryDTO) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [itemId, setItemId] = useState(preselectItemId ?? "");
  const [issued, setIssued] = useState("");
  const [expiry, setExpiry] = useState("");
  const [authority, setAuthority] = useState("");
  const [number, setNumber] = useState("");

  const [phase, setPhase] = useState<Phase | null>(null);
  const [plainHex, setPlainHex] = useState<string[]>([]);
  const [cipherHex, setCipherHex] = useState<string[]>([]);
  const [revealed, setRevealed] = useState(0);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  useEffect(() => {
    if (preselectItemId) setItemId(preselectItemId);
  }, [preselectItemId]);

  // Fill the issuing authority from the linked requirement when it's empty.
  const linked = items.find((i) => i.id === itemId);
  useEffect(() => {
    if (linked?.rule.issuingAuthority) setAuthority((a) => a || linked.rule.issuingAuthority || "");
  }, [linked]);

  function pick(f: File | undefined | null) {
    setError("");
    if (!f) return;
    const mime = mimeFor(f);
    if (!(VAULT_ALLOWED_MIME_TYPES as readonly string[]).includes(mime)) {
      setError("That file type isn't accepted. Use PDF, JPG, PNG, WEBP, TIFF, DOC or DOCX.");
      return;
    }
    if (f.size > VAULT_MAX_BYTES) {
      setError(`That file is ${formatBytes(f.size)}. The vault accepts files up to 20 MB.`);
      return;
    }
    if (f.size === 0) {
      setError("That file is empty.");
      return;
    }
    setFile(f);
    setName((n) => n || prettyName(f.name));
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    dragDepth.current = 0;
    setDrag(false);
    pick(e.dataTransfer.files?.[0]);
  }

  async function seal(e: FormEvent) {
    e.preventDefault();
    if (!file) {
      setError("Choose a file to deposit.");
      return;
    }
    if (!name.trim()) {
      setError("Give the document a name.");
      return;
    }
    if (expiry && issued && expiry < issued) {
      setError("The expiry date can't be before the issue date.");
      return;
    }
    if (!session.passphrase) {
      setError("The vault locked. Unlock it again to deposit.");
      return;
    }
    setError("");
    session.touch();
    const passphrase = session.passphrase;

    try {
      setPhase("read");
      setRevealed(0);
      setCipherHex([]);
      setProgress(0);
      const bytes = new Uint8Array(await file.arrayBuffer());
      setPlainHex(toHex(bytes, HEX_CELLS));
      await sleep(450);

      setPhase("key");
      const key = await generateFileKey();
      await sleep(420);

      setPhase("encrypt");
      const ciphertext = await encryptFile(bytes, key);
      const hex = toHex(ciphertext, HEX_CELLS);
      setCipherHex(hex);
      for (let i = 1; i <= HEX_CELLS; i += 4) {
        setRevealed(i + 3);
        await sleep(18);
      }
      await sleep(200);

      setPhase("wrap");
      const wrapped = await wrapKey(key, passphrase);
      await sleep(250);

      setPhase("upload");
      const fd = new FormData();
      fd.append("file", new Blob([toArrayBuffer(ciphertext)], { type: "application/octet-stream" }), "sealed.enc");
      fd.append("encryptedKey", wrapped);
      fd.append("name", name.trim());
      fd.append("originalFileName", file.name);
      fd.append("mimeType", mimeFor(file));
      if (itemId) fd.append("checklistItemId", itemId);
      if (issued) fd.append("issuedDate", issued);
      if (expiry) fd.append("expiryDate", expiry);
      if (authority.trim()) fd.append("issuingAuthority", authority.trim());
      if (number.trim()) fd.append("documentNumber", number.trim());
      fd.append("tags", JSON.stringify([]));

      const res = await uploadWithProgress(`/api/business-profiles/${profileId}/documents`, fd, setProgress);
      const body = res.json as { document?: DocumentSummaryDTO; error?: string } | null;
      if (res.status !== 201 || !body?.document) {
        throw new Error(body?.error ?? (res.status === 401 ? "Your session expired. Sign in again." : "The upload failed."));
      }
      setProgress(1);
      setPhase("sealed");
      await sleep(1100);
      onSealed(body.document);
    } catch (err) {
      setPhase(null);
      setError(err instanceof Error ? err.message : "Something went wrong while sealing the document.");
    }
  }

  const busy = phase !== null;
  const phaseIndex = phase ? PHASES.findIndex((p) => p.key === phase) : -1;

  return (
    <div className="deposit">
      <div className="deposit__head">
        <div>
          <span className="eyebrow eyebrow--plain">New deposit</span>
          <h3 className="display">Seal a document</h3>
        </div>
        <button className="icon-btn" onClick={onClose} disabled={busy} aria-label="Close deposit panel">
          <Icon name="x" size={18} />
        </button>
      </div>

      {busy ? (
        <div className={`cipher-stage${phase === "sealed" ? " is-sealed" : ""}`} role="status" aria-live="polite">
          <div className="cipher-stage__hex" aria-hidden="true">
            {Array.from({ length: HEX_CELLS }, (_, i) => {
              const showCipher = i < revealed && cipherHex[i];
              return (
                <span key={i} className={showCipher ? "is-cipher" : plainHex[i] ? "is-plain" : ""} style={{ "--i": i } as CSSProperties}>
                  {showCipher ? cipherHex[i] : plainHex[i] ?? "··"}
                </span>
              );
            })}
            {phase === "sealed" && <span className="stamp stamp--ok stamp--animate cipher-stage__stamp">Sealed</span>}
          </div>
          <ol className="cipher-stage__steps">
            {PHASES.map((p, i) => {
              const done = phase === "sealed" || i < phaseIndex;
              const active = i === phaseIndex;
              return (
                <li key={p.key} className={done ? "is-done" : active ? "is-active" : ""}>
                  <span className="cipher-stage__tick">
                    {done ? <Icon name="check" size={12} strokeWidth={2.6} /> : active ? <Icon name="loader" size={12} className="spin" /> : null}
                  </span>
                  {p.label}
                  {p.key === "upload" && active && <em className="mono">{Math.round(progress * 100)}%</em>}
                </li>
              );
            })}
          </ol>
          <div className="cipher-stage__bar" aria-hidden="true">
            <span style={{ transform: `scaleX(${phase === "sealed" ? 1 : Math.max(0.04, (phaseIndex + (phase === "upload" ? progress : 0)) / PHASES.length)})` }} />
          </div>
        </div>
      ) : (
        <form className="deposit__form" onSubmit={seal} noValidate>
          <div
            className={`slot${drag ? " is-drag" : ""}${file ? " has-file" : ""}`}
            onDragEnter={(e) => {
              e.preventDefault();
              dragDepth.current++;
              setDrag(true);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={() => {
              dragDepth.current = Math.max(0, dragDepth.current - 1);
              if (dragDepth.current === 0) setDrag(false);
            }}
            onDrop={onDrop}
          >
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPT}
              className="sr-only"
              id="vault-file"
              onChange={(e) => {
                pick(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <div className="slot__mouth" aria-hidden="true">
              <span />
            </div>
            {file ? (
              <div className="slot__file">
                <span className="slot__file-icon">
                  <Icon name="file-text" size={20} />
                </span>
                <div>
                  <strong>{file.name}</strong>
                  <span className="mono">{formatBytes(file.size)} · ready to seal</span>
                </div>
                <button type="button" className="btn btn--ghost btn--sm slot__change" onClick={() => inputRef.current?.click()}>
                  Change
                </button>
              </div>
            ) : (
              <label htmlFor="vault-file" className="slot__empty">
                <Icon name="upload" size={22} />
                <strong>Drop a document into the slot</strong>
                <span>or click to choose · PDF, image or Word · up to 20 MB</span>
              </label>
            )}
          </div>

          <div className="deposit__fields">
            <div className="field deposit__span">
              <label className="field__label" htmlFor="doc-name">Document name</label>
              <input id="doc-name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Food Establishment Permit 2027" maxLength={160} />
            </div>
            <div className="field deposit__span">
              <label className="field__label" htmlFor="doc-link">
                Requirement <small>links expiry to your checklist</small>
              </label>
              <select id="doc-link" className="input" value={itemId} onChange={(e) => setItemId(e.target.value)}>
                <option value="">Not linked to a requirement</option>
                {items.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.rule.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="field__label" htmlFor="doc-issued">Issued</label>
              <input id="doc-issued" type="date" className="input" value={issued} onChange={(e) => setIssued(e.target.value)} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="doc-expiry">
                Expires <small>optional</small>
              </label>
              <input id="doc-expiry" type="date" className="input" value={expiry} onChange={(e) => setExpiry(e.target.value)} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="doc-auth">Issuing authority</label>
              <input id="doc-auth" className="input" value={authority} onChange={(e) => setAuthority(e.target.value)} placeholder="e.g. Austin Public Health" maxLength={160} />
            </div>
            <div className="field">
              <label className="field__label" htmlFor="doc-number">License / document no.</label>
              <input id="doc-number" className="input mono" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. FE-2027-0193" maxLength={80} />
            </div>
          </div>

          {error && (
            <div className="notice notice--danger" role="alert">
              <Icon name="alert-circle" size={16} /> {error}
            </div>
          )}

          <div className="deposit__foot">
            <span className="deposit__note">
              <Icon name="key" size={14} /> Encrypted with your vault passphrase before upload.
            </span>
            <button type="submit" className="btn btn--brass btn--lg" disabled={!file}>
              <Icon name="lock" size={16} /> Encrypt &amp; deposit
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
