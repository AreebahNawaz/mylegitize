/**
 * Client-side AES-256-GCM encryption utilities.
 * Runs entirely in the browser via the Web Crypto API — the plaintext key
 * never leaves the device.
 *
 * Key derivation: PBKDF2-SHA256, 310 000 iterations (OWASP 2024 minimum).
 * Encryption:     AES-256-GCM with a random 96-bit IV per file.
 *
 * Wire format for the stored "encryptedKey" field:
 *   base64( salt[16] || iv_key[12] || wrappedKey[32+16] )
 *
 * Wire format for the encrypted file blob:
 *   iv[12] || ciphertext
 */

const PBKDF2_ITERATIONS = 310_000;
const KEY_USAGE_ENCRYPT: KeyUsage[] = ["encrypt"];
const KEY_USAGE_DECRYPT: KeyUsage[] = ["decrypt"];
const KEY_USAGE_WRAP: KeyUsage[]    = ["wrapKey", "unwrapKey"];

function buf(b: ArrayBuffer): Uint8Array {
  return new Uint8Array(b);
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) { out.set(a, offset); offset += a.length; }
  return out;
}

export function bufToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export function base64ToBuf(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Derive a wrapping key from the user's password + a random salt. */
async function deriveWrappingKey(
  password: string,
  salt: Uint8Array
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  // Slice to ArrayBuffer to satisfy strict lib.dom typings
  const saltBuf = salt.buffer.slice(salt.byteOffset, salt.byteOffset + salt.byteLength) as ArrayBuffer;
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: saltBuf, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    keyMaterial,
    { name: "AES-GCM", length: 256 },
    false,
    KEY_USAGE_WRAP
  );
}

/** Generate a fresh AES-256-GCM file encryption key. */
export async function generateFileKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    [...KEY_USAGE_ENCRYPT, ...KEY_USAGE_DECRYPT]
  );
}

/**
 * Wrap (encrypt) the file key with the user's password.
 * Returns a base64-encoded blob: salt[16] || iv[12] || wrappedKey[48]
 */
export async function wrapKey(fileKey: CryptoKey, password: string): Promise<string> {
  const salt  = crypto.getRandomValues(new Uint8Array(16));
  const iv    = crypto.getRandomValues(new Uint8Array(12));
  const wKey  = await deriveWrappingKey(password, salt);
  const rawExport = await crypto.subtle.exportKey("raw", fileKey);
  const wrapped = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    wKey,
    rawExport
  );
  return bufToBase64(concat(salt, iv, buf(wrapped)));
}

/**
 * Unwrap (decrypt) the file key using the user's password.
 */
export async function unwrapKey(
  wrappedB64: string,
  password: string
): Promise<CryptoKey> {
  const blob     = base64ToBuf(wrappedB64);
  const salt     = blob.slice(0, 16);
  const iv       = blob.slice(16, 28);
  const wrapped  = blob.slice(28);
  const wKey     = await deriveWrappingKey(password, salt);
  const rawKey   = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, wKey, wrapped);
  return crypto.subtle.importKey(
    "raw",
    rawKey,
    { name: "AES-GCM", length: 256 },
    false,
    [...KEY_USAGE_ENCRYPT, ...KEY_USAGE_DECRYPT]
  );
}

/**
 * Encrypt a file's bytes.
 * Returns: iv[12] || ciphertext
 */
export async function encryptFile(
  fileBytes: ArrayBuffer,
  fileKey: CryptoKey
): Promise<Uint8Array> {
  const iv         = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    fileKey,
    fileBytes
  );
  return concat(iv, buf(ciphertext));
}

/**
 * Decrypt an encrypted file blob.
 * Input: iv[12] || ciphertext
 */
export async function decryptFile(
  encryptedBytes: Uint8Array,
  fileKey: CryptoKey
): Promise<ArrayBuffer> {
  const iv         = encryptedBytes.slice(0, 12);
  const ciphertext = encryptedBytes.slice(12);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv }, fileKey, ciphertext);
}
