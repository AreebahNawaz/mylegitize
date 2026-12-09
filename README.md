# Legitize — Business License & Compliance Tracker

Know exactly which federal, state, county and city licenses a US business needs, track every renewal, and keep the documents in a zero-knowledge vault.

## Run it

Requires **Node.js 20.9+**.

```bash
npm install
npm run dev
```

Open http://localhost:3000 and click **Explore the demo** (or sign in with `demo@legitize.app` / `demo1234`).
In the **Vault** tab, the sample documents open with the vault passphrase **`demo1234`**.

`.env.local` ships with a generated `NEXTAUTH_SECRET`. Copy `.env.example` for the optional settings (email reminders, admin alerts).

## Demo mode (in-memory data)

The app runs without a database: `src/lib/prisma.ts` is an in-memory store with a Prisma-compatible API, seeded with a demo account and two businesses. Accounts and changes **reset when the server restarts**. Uploaded ciphertext is written to `./uploads/`.

To move to PostgreSQL, set `DATABASE_URL`, run `npx prisma generate && npx prisma migrate dev`, and replace the export at the bottom of `src/lib/prisma.ts` with a real `PrismaClient` (the call sites use the same API).

## What's inside

- **Landing** — a scroll-driven "cinema": thousands of particles re-form into each chapter (paper storm → checklist → clock → dollars → padlock → shield), a privacy manifesto that lights up word by word, a pinned horizontal rail of official government portals, a draggable 3D vault carousel and a live encryption demo.
- **Mission control** (per business) — protection score with tiers, a *next best action* card that links straight to the official agency site, live ticking countdowns, milestones, and confetti when your score goes up.
- **Fines** — exposure ranked by penalty with a simulator: toggle a fix to see the dollars and score change.
- **Official portals** — every relevant .gov page grouped by federal / state / county / city.
- **Vault** — locked steel door, 3D shelf / grid / timeline views, search, live sealing animation, in-browser decryption, SHA-256 fingerprints, per-document access history, `Shift + L` panic lock, auto-lock.
- **Privacy Center** — guarantees, a full access ledger, one-click JSON export of everything we hold, and permanent account erasure.

## Privacy guarantees (enforced in code)

- No AI processing of any kind; no third-party APIs are called with your data.
- No analytics, ad pixels or external scripts; fonts are self-hosted by `next/font`; a strict Content-Security-Policy blocks outside origins.
- Documents are encrypted client-side; the server only stores ciphertext and the passphrase-wrapped key.
- `GET /api/account` exports everything; `DELETE /api/account` wipes the account, all businesses, files and logs.

## How the vault works

1. You pick a file. The browser generates a random AES-256-GCM key and encrypts the file.
2. That key is wrapped with a key derived from your vault passphrase (PBKDF2-SHA256, 310,000 rounds).
3. Only the ciphertext and the wrapped key are uploaded. The passphrase never leaves the browser.
4. To view a document, the ciphertext is downloaded and decrypted locally. The vault auto-locks after 10 idle minutes and clears keys from memory.

The Web Crypto API needs a secure context: use `localhost` or HTTPS (not a plain-HTTP LAN IP).

## Project layout

```
src/app/                 pages (landing, auth, onboarding, dashboard) + API routes
src/app/styles/          landing.css, app.css, vault.css   (globals.css = design tokens)
src/components/          shared UI (icons, guilloche patterns, overlays, motion)
src/components/dashboard checklist, deadlines timeline, fine exposure, score seal
src/components/vault/    vault door, deposit + cipher stage, certificate cards, viewer
src/lib/                 domain constants, in-memory DB, compliance engine, crypto
```

Compliance data and penalty figures are illustrative. Not legal advice.
