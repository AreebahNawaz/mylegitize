"use client";

import { useState } from "react";
import { Lock, Upload, Shield, Eye, EyeOff, Loader2 } from "lucide-react";
import { format } from "date-fns";
import {
  generateFileKey,
  wrapKey,
  encryptFile,
  bufToBase64,
} from "@/lib/crypto";

interface ChecklistItem {
  id: string;
  status: string;
  rule: { id: string; name: string; shortName: string };
  documents: { id: string; name: string; expiryDate: string | null; uploadedAt: string }[];
}

export default function VaultTab({
  businessProfileId,
  items,
  onUpload,
}: {
  businessProfileId: string;
  items: ChecklistItem[];
  onUpload: () => void;
}) {
  const [file, setFile]         = useState<File | null>(null);
  const [name, setName]         = useState("");
  const [linkId, setLinkId]     = useState("");
  const [expiry, setExpiry]     = useState("");
  const [issuer, setIssuer]     = useState("");
  const [docNum, setDocNum]     = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw]     = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress]   = useState("");
  const [success, setSuccess]     = useState(false);
  const [error, setError]         = useState("");

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || !password) return;

    setUploading(true);
    setError("");
    setSuccess(false);

    try {
      // 1 — Generate a fresh AES-256-GCM key for this file
      setProgress("Generating encryption key…");
      const fileKey = await generateFileKey();

      // 2 — Read the file bytes
      setProgress("Reading file…");
      const fileBytes = await file.arrayBuffer();

      // 3 — Encrypt the file bytes in the browser
      setProgress("Encrypting…");
      const encrypted = await encryptFile(fileBytes, fileKey);

      // 4 — Wrap the file key with the user's password (PBKDF2 + AES-GCM)
      setProgress("Wrapping key…");
      const wrappedKey = await wrapKey(fileKey, password);

      // 5 — Upload the ciphertext blob + wrapped key to the server
      setProgress("Uploading…");
      // Convert Uint8Array to ArrayBuffer to satisfy strict Blob typings
      const encryptedAb = encrypted.buffer.slice(
        encrypted.byteOffset,
        encrypted.byteOffset + encrypted.byteLength
      ) as ArrayBuffer;
      const encryptedBlob = new Blob([encryptedAb], { type: "application/octet-stream" });
      const encryptedFile = new File([encryptedBlob], file.name + ".enc", {
        type: "application/octet-stream",
      });

      const fd = new FormData();
      fd.append("file", encryptedFile);
      fd.append("encryptedKey", wrappedKey);         // base64 salt+iv+wrappedKey
      fd.append("name", name || file.name);
      if (linkId) fd.append("checklistItemId", linkId);
      if (expiry) fd.append("expiryDate", expiry);
      if (issuer) fd.append("issuingAuthority", issuer);
      if (docNum) fd.append("documentNumber", docNum);
      fd.append("tags", JSON.stringify([]));

      const res = await fetch(
        `/api/business-profiles/${businessProfileId}/documents`,
        { method: "POST", body: fd }
      );

      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw new Error(j.error ?? "Upload failed.");
      }

      setSuccess(true);
      setFile(null);
      setName("");
      setExpiry("");
      setIssuer("");
      setDocNum("");
      setLinkId("");
      setPassword("");
      onUpload();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setProgress("");
    }
  }

  const allDocs = items.flatMap((i) =>
    i.documents.map((d) => ({ ...d, ruleName: i.rule.shortName }))
  );

  return (
    <div
      className="vault-grid"
      style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.5rem", alignItems: "flex-start" }}
    >
      {/* ── Upload form ── */}
      <div
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          borderRadius: "var(--r-lg)",
          padding: "1.75rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
          <Lock size={15} color="var(--green)" />
          <span style={{ fontWeight: 700, fontSize: "0.9375rem" }}>Upload to vault</span>
        </div>
        <p style={{ color: "var(--text-3)", fontSize: "0.8125rem", marginBottom: "1.5rem" }}>
          AES-256-GCM encryption runs in your browser. We receive only ciphertext.
        </p>

        {success && (
          <div
            style={{
              background: "var(--green-subtle)",
              border: "1px solid var(--green-line)",
              borderRadius: "var(--r-sm)",
              padding: "0.75rem 1rem",
              marginBottom: "1rem",
              fontSize: "0.875rem",
              color: "var(--green)",
            }}
          >
            Document encrypted and uploaded.
          </div>
        )}
        {error && (
          <div
            style={{
              background: "var(--red-subtle)",
              border: "1px solid var(--red-line)",
              borderRadius: "var(--r-sm)",
              padding: "0.75rem 1rem",
              marginBottom: "1rem",
              fontSize: "0.875rem",
              color: "var(--red)",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={upload} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {/* File picker */}
          <div>
            <label className="field-label">File</label>
            <div
              className={`dropzone${file ? " has-file" : ""}`}
              onClick={() => document.getElementById("vault-file")?.click()}
            >
              <input
                id="vault-file"
                type="file"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) { setFile(f); if (!name) setName(f.name); }
                }}
              />
              <Upload
                size={18}
                color={file ? "var(--green)" : "var(--text-3)"}
                style={{ display: "block", margin: "0 auto 0.4375rem" }}
              />
              <div
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: file ? "var(--green)" : "var(--text-2)",
                  textAlign: "center",
                }}
              >
                {file ? file.name : "Click to choose file"}
              </div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-3)", marginTop: 2, textAlign: "center" }}>
                {file
                  ? `${(file.size / 1024).toFixed(1)} KB — will be encrypted before upload`
                  : "PDF, JPG, PNG — up to 20 MB"}
              </div>
            </div>
          </div>

          {/* Encryption password */}
          <div>
            <label className="field-label" htmlFor="vpw">
              Encryption password
              <span style={{ color: "var(--text-3)", fontWeight: 400, marginLeft: "0.375rem" }}>
                (required to decrypt later — we never store this)
              </span>
            </label>
            <div style={{ position: "relative" }}>
              <input
                id="vpw"
                type={showPw ? "text" : "password"}
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong passphrase"
                required
                style={{ paddingRight: "2.75rem" }}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                style={{
                  position: "absolute",
                  right: "0.75rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "var(--text-3)",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <div
              style={{
                fontSize: "0.75rem",
                color: "var(--red)",
                marginTop: "0.3125rem",
                lineHeight: 1.5,
              }}
            >
              Store this password somewhere safe. Without it, the file cannot be decrypted — not even by us.
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="vname">Document name</label>
            <input
              id="vname"
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Texas Food Service License 2026"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="vlink">Link to checklist item</label>
            <select
              id="vlink"
              className="input"
              value={linkId}
              onChange={(e) => setLinkId(e.target.value)}
            >
              <option value="">— optional —</option>
              {items
                .filter((i) => i.status !== "NOT_REQUIRED")
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.rule.name}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="field-label" htmlFor="vexpiry">Expiry / renewal date</label>
            <input
              id="vexpiry"
              type="date"
              className="input"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
            />
          </div>

          <div>
            <label className="field-label" htmlFor="vissuer">Issuing authority</label>
            <input
              id="vissuer"
              type="text"
              className="input"
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              placeholder="IRS, Texas TABC, City of Houston…"
            />
          </div>

          <div>
            <label className="field-label" htmlFor="vdocnum">License / document number</label>
            <input
              id="vdocnum"
              type="text"
              className="input"
              value={docNum}
              onChange={(e) => setDocNum(e.target.value)}
              placeholder="e.g. EIN 12-3456789"
            />
          </div>

          {uploading && progress && (
            <div
              style={{
                fontSize: "0.8125rem",
                color: "var(--accent)",
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
              }}
            >
              <Loader2 size={13} className="animate-spin" />
              {progress}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary"
            disabled={!file || !password || uploading}
            style={{ justifyContent: "center", padding: "0.6875rem" }}
          >
            {uploading ? (
              <>
                <Loader2 size={13} className="animate-spin" /> Encrypting &amp; uploading…
              </>
            ) : (
              <>
                <Lock size={13} /> Encrypt &amp; upload
              </>
            )}
          </button>
        </form>
      </div>

      {/* ── Right column ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {/* Zero-knowledge notice */}
        <div
          style={{
            background: "var(--green-subtle)",
            border: "1px solid var(--green-line)",
            borderRadius: "var(--r)",
            padding: "1.25rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.4375rem" }}>
            <Shield size={15} color="var(--green)" />
            <span style={{ fontWeight: 700, fontSize: "0.9375rem", color: "var(--green)" }}>
              Zero-knowledge storage
            </span>
          </div>
          <ul
            style={{
              fontSize: "0.8125rem",
              color: "var(--text-2)",
              lineHeight: 1.75,
              paddingLeft: "1rem",
              margin: 0,
            }}
          >
            <li>AES-256-GCM encryption runs entirely in your browser</li>
            <li>Your password is used to wrap the file key via PBKDF2-SHA256</li>
            <li>We store only ciphertext — the plaintext is never transmitted</li>
            <li>We cannot decrypt your files. No one can without your password</li>
          </ul>
        </div>

        {/* Stored documents */}
        <div
          style={{
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: "var(--r)",
            padding: "1.25rem",
          }}
        >
          <div
            style={{ fontWeight: 700, fontSize: "0.9375rem", marginBottom: "0.875rem" }}
          >
            Stored documents ({allDocs.length})
          </div>
          {allDocs.length === 0 ? (
            <p style={{ color: "var(--text-3)", fontSize: "0.875rem" }}>
              No documents uploaded yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4375rem" }}>
              {allDocs.map((d) => (
                <div
                  key={d.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.75rem",
                    background: "var(--bg-3)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--r-sm)",
                  }}
                >
                  <Lock size={12} color="var(--green)" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: "0.875rem",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {d.name}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>
                      {d.ruleName}
                      {d.expiryDate &&
                        ` · expires ${format(new Date(d.expiryDate), "MMM d, yyyy")}`}
                    </div>
                  </div>
                  <span
                    className="badge badge-green"
                    style={{ fontSize: "0.625rem", flexShrink: 0 }}
                  >
                    encrypted
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
