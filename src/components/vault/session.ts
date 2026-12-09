"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { decryptFile, toArrayBuffer, unwrapKey } from "@/lib/crypto";

/** Idle time before the vault locks itself. */
export const AUTO_LOCK_MS = 10 * 60 * 1000;

export interface VaultSession {
  /** Passphrase held in memory only while the vault is open. */
  passphrase: string | null;
  open: (passphrase: string) => void;
  lock: () => void;
  /** Milliseconds until auto-lock (null while locked). */
  remaining: number | null;
  touch: () => void;
  /** Unwraps (and caches) the file key for a document. */
  getKey: (docId: string, encryptedKey: string) => Promise<CryptoKey>;
}

/**
 * Vault session state lives at page level so switching tabs doesn't relock the
 * vault. Nothing here is persisted — closing the page forgets everything.
 */
export function useVaultSession(): VaultSession {
  const [passphrase, setPassphrase] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const lastActivity = useRef(0);
  const keys = useRef(new Map<string, CryptoKey>());

  const lock = useCallback(() => {
    keys.current.clear();
    setPassphrase(null);
    setRemaining(null);
  }, []);

  const open = useCallback((p: string) => {
    lastActivity.current = Date.now();
    setPassphrase(p);
    setRemaining(AUTO_LOCK_MS);
  }, []);

  const touch = useCallback(() => {
    lastActivity.current = Date.now();
  }, []);

  useEffect(() => {
    if (!passphrase) return;
    const tick = () => {
      const left = AUTO_LOCK_MS - (Date.now() - lastActivity.current);
      if (left <= 0) lock();
      else setRemaining(left);
    };
    const t = setInterval(tick, 1000);
    const onActivity = () => {
      lastActivity.current = Date.now();
    };
    window.addEventListener("pointerdown", onActivity, { passive: true });
    window.addEventListener("keydown", onActivity);
    return () => {
      clearInterval(t);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, [passphrase, lock]);

  const getKey = useCallback(
    async (docId: string, encryptedKey: string) => {
      const cached = keys.current.get(docId);
      if (cached) return cached;
      if (!passphrase) throw new Error("Vault is locked");
      const key = await unwrapKey(encryptedKey, passphrase);
      keys.current.set(docId, key);
      return key;
    },
    [passphrase],
  );

  return useMemo(
    () => ({ passphrase, open, lock, remaining, touch, getKey }),
    [passphrase, open, lock, remaining, touch, getKey],
  );
}

export function cryptoAvailable(): boolean {
  return typeof window !== "undefined" && !!window.crypto?.subtle && window.isSecureContext !== false;
}

/** Fetches only the wrapped key for a document (used to verify a passphrase). */
export async function fetchWrappedKey(profileId: string, docId: string): Promise<string> {
  const res = await fetch(`/api/business-profiles/${profileId}/documents/${docId}?part=key`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not reach the vault");
  const body = (await res.json()) as { encryptedKey?: string };
  if (!body.encryptedKey) throw new Error("Missing key");
  return body.encryptedKey;
}

export interface DecryptedDocument {
  blob: Blob;
  url: string;
  mimeType: string;
  fileName: string;
  /** SHA-256 of the stored ciphertext (hex) — lets you verify integrity. */
  fingerprint: string;
  /** The 96-bit IV used for this file (hex). Public by design. */
  iv: string;
  cipherBytes: number;
  wrappedKeyBytes: number;
}

/** Downloads ciphertext and decrypts it in the browser. */
export async function decryptDocument(
  profileId: string,
  docId: string,
  session: VaultSession,
  onStage?: (stage: "fetch" | "unwrap" | "decrypt") => void,
): Promise<DecryptedDocument> {
  onStage?.("fetch");
  const res = await fetch(`/api/business-profiles/${profileId}/documents/${docId}`, { cache: "no-store" });
  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Could not download the encrypted file");
  }
  const encryptedKey = res.headers.get("X-Encrypted-Key");
  const mimeType = res.headers.get("X-Mime-Type") || "application/octet-stream";
  const rawName = res.headers.get("X-Original-Name") || "document";
  let fileName = rawName;
  try {
    fileName = decodeURIComponent(rawName);
  } catch {
    /* keep raw */
  }
  if (!encryptedKey) throw new Error("The server did not return a key");
  const ciphertext = new Uint8Array(await res.arrayBuffer());

  onStage?.("unwrap");
  let key: CryptoKey;
  try {
    key = await session.getKey(docId, encryptedKey);
  } catch {
    throw new WrongPassphraseError();
  }

  onStage?.("decrypt");
  const plain = await decryptFile(ciphertext, key);
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", toArrayBuffer(ciphertext)));
  const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  const blob = new Blob([plain], { type: mimeType });
  return {
    blob,
    url: URL.createObjectURL(blob),
    mimeType,
    fileName,
    fingerprint: hex(digest),
    iv: hex(ciphertext.slice(0, 12)),
    cipherBytes: ciphertext.byteLength,
    wrappedKeyBytes: Math.round((encryptedKey.length * 3) / 4),
  };
}

export class WrongPassphraseError extends Error {
  constructor() {
    super("This document was sealed with a different passphrase.");
    this.name = "WrongPassphraseError";
  }
}

/** multipart POST with upload progress (fetch has no upload progress events). */
export function uploadWithProgress(
  url: string,
  body: FormData,
  onProgress: (fraction: number) => void,
): Promise<{ status: number; json: unknown }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    xhr.responseType = "text";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(e.loaded / e.total);
    };
    xhr.onload = () => {
      let json: unknown = null;
      try {
        json = JSON.parse(xhr.responseText);
      } catch {
        json = null;
      }
      resolve({ status: xhr.status, json });
    };
    xhr.onerror = () => reject(new Error("Network error while uploading"));
    xhr.onabort = () => reject(new Error("Upload cancelled"));
    xhr.send(body);
  });
}

export function fileKind(mime: string): "pdf" | "image" | "doc" | "file" {
  if (mime === "application/pdf") return "pdf";
  if (mime.startsWith("image/") && mime !== "image/tiff") return "image";
  if (mime.includes("word") || mime === "application/msword") return "doc";
  return "file";
}
