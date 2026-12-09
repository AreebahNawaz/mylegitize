/**
 * AES-256-GCM document encryption via the Web Crypto API.
 *
 * Runs in the browser (and in Node.js 20+, which exposes the same API on
 * globalThis.crypto — used only to seal the demo sample documents).
 *
 * Key derivation: PBKDF2-SHA256, 310 000 iterations (OWASP recommendation).
 * Encryption:     AES-256-GCM with a random 96-bit IV per file.
 *
 * Stored "encryptedKey" field:  base64( salt[16] || iv[12] || wrappedKey[32+16] )
 * Stored file blob:             iv[12] || ciphertext
 *
 * The vault passphrase never leaves the device; the server only ever sees
 * ciphertext and the wrapped (encrypted) file key.
 */

export const PBKDF2_ITERATIONS = 310_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;

/** Copies bytes into a fresh, exactly-sized ArrayBuffer (satisfies strict BufferSource typings). */
export function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const out = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(out).set(bytes);
  return out;
}

function concat(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

function randomBytes(n: number): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(n));
}

export function bufToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

export function base64ToBuf(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Hex string of the first `limit` bytes — used by the vault's cipher visualiser. */
export function toHex(bytes: Uint8Array, limit = bytes.length): string[] {
  const out: string[] = [];
  const n = Math.min(limit, bytes.length);
  for (let i = 0; i < n; i++) out.push(bytes[i].toString(16).padStart(2, "0"));
  return out;
}

async function deriveWrappingKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    toArrayBuffer(new TextEncoder().encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: toArrayBuffer(salt), iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Generate a fresh AES-256-GCM file key. */
export async function generateFileKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}

/** Wrap (encrypt) a file key with the vault passphrase. */
export async function wrapKey(fileKey: CryptoKey, passphrase: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const wrappingKey = await deriveWrappingKey(passphrase, salt);
  const raw = await crypto.subtle.exportKey("raw", fileKey);
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, wrappingKey, raw);
  return bufToBase64(concat(salt, iv, new Uint8Array(wrapped)));
}

/**
 * Unwrap a file key with the vault passphrase.
 * Rejects (OperationError) when the passphrase is wrong — GCM authentication fails.
 */
export async function unwrapKey(wrappedB64: string, passphrase: string): Promise<CryptoKey> {
  const blob = base64ToBuf(wrappedB64);
  if (blob.length <= SALT_BYTES + IV_BYTES) throw new Error("Malformed key");
  const salt = blob.slice(0, SALT_BYTES);
  const iv = blob.slice(SALT_BYTES, SALT_BYTES + IV_BYTES);
  const wrapped = blob.slice(SALT_BYTES + IV_BYTES);
  const wrappingKey = await deriveWrappingKey(passphrase, salt);
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, wrappingKey, toArrayBuffer(wrapped));
  return crypto.subtle.importKey("raw", raw, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

/** Encrypt file bytes. Returns iv[12] || ciphertext. */
export async function encryptFile(fileBytes: ArrayBuffer | Uint8Array, fileKey: CryptoKey): Promise<Uint8Array> {
  const iv = randomBytes(IV_BYTES);
  const plain = fileBytes instanceof Uint8Array ? toArrayBuffer(fileBytes) : fileBytes;
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, fileKey, plain);
  return concat(iv, new Uint8Array(ciphertext));
}

/** Decrypt an iv[12] || ciphertext blob. */
export async function decryptFile(encrypted: Uint8Array, fileKey: CryptoKey): Promise<ArrayBuffer> {
  if (encrypted.length <= IV_BYTES) throw new Error("Malformed ciphertext");
  const iv = encrypted.slice(0, IV_BYTES);
  const ciphertext = encrypted.slice(IV_BYTES);
  return crypto.subtle.decrypt({ name: "AES-GCM", iv: toArrayBuffer(iv) }, fileKey, toArrayBuffer(ciphertext));
}
