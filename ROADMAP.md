# Legitize — 4-Week MVP Build Roadmap

> **One-sentence goal:** Ship a working compliance calendar that generates a verified checklist, stores documents encrypted, and sends expiry alerts — in four weeks.

---

## Week 1 — Foundation (Days 1–7)

**Goal:** Working auth, business profile creation, and static checklist.

| Day | Task | Done? |
|-----|------|-------|
| 1 | ✅ Scaffold Next.js 16 + Prisma + Tailwind | |
| 1 | ✅ Full database schema (User, BusinessProfile, ComplianceRule, ChecklistItem, Document, Reminder) | |
| 2 | ✅ Landing page with full pitch and CTA | |
| 2 | ✅ Register + Login pages with NextAuth credentials | |
| 3 | ✅ Business profile onboarding wizard (4-step) | |
| 3 | ✅ Compliance rules seed data (15 rules across 5 business types, Pakistan) | |
| 4 | ✅ Checklist generation engine (`generateChecklist`) | |
| 4 | ✅ Dashboard — health score, missing count, fine exposure summary | |
| 5 | ✅ Checklist tab — expandable items with why/penalty/portal links | |
| 6 | ✅ Fine risk tab — total exposure + per-item breakdown | |
| 7 | Buffer: fix bugs, polish UI, write tests for the rules engine | |

**Milestone:** A user can register, describe their business, and see a checklist with real rules and penalties.

---

## Week 2 — Document Vault (Days 8–14)

**Goal:** Encrypted upload, document-to-checklist linking, and audit log.

| Day | Task |
|-----|------|
| 8  | Implement client-side AES-256-GCM encryption via Web Crypto API |
| 8  | Key derivation from user password using PBKDF2; store encrypted DEK |
| 9  | Vault upload UI: drag-and-drop, progress bar, encryption indicator |
| 9  | Link uploaded documents to checklist items; auto-update status to COMPLIANT |
| 10 | Document list UI with expiry date display and status badges |
| 10 | `DocumentAccessLog` writes on every view/download |
| 11 | Recovery key flow: generate 24-word mnemonic at registration, re-encrypt DEK |
| 12 | "Inspector-ready pack" — one-click export of all COMPLIANT documents as a zip |
| 13 | Time-limited share links with password protection |
| 14 | Buffer + end-to-end test of the vault flow |

**Milestone:** Upload any document, attach it to a checklist item, see the item go green, and export a pack.

---

## Week 3 — Reminders & Alerts (Days 15–21)

**Goal:** Automated expiry reminders via email and rule-change alerts.

| Day | Task |
|-----|------|
| 15 | Reminder scheduler: when a document is uploaded, create Reminder records at 60/30/7 days |
| 15 | Cron endpoint (`/api/cron/reminders`) — runs daily, finds due reminders, sends emails |
| 16 | Email templates (Nodemailer + React Email): expiry warning, rule change alert |
| 16 | Vercel Cron / external cron trigger for the reminder job |
| 17 | WhatsApp alerts via Twilio or Meta Cloud API (optional, bonus) |
| 18 | Rule-change alert system: admin can publish a RuleChangeAlert, users see it in dashboard |
| 18 | "Unread alerts" badge on nav |
| 19 | Reminder settings UI: let users choose channels (email/WhatsApp/SMS) and opt out |
| 20 | Compliance health score history (track score over time, show trend) |
| 21 | Buffer + test reminder delivery end-to-end |

**Milestone:** Upload a document, set an expiry date 29 days out, receive an expiry email that day.

---

## Week 4 — Polish, Trust & Launch Prep (Days 22–28)

**Goal:** Production-ready: security hardened, SEO'd, and in front of 10 real users.

| Day | Task |
|-----|------|
| 22 | Multi-business support (users can add multiple profiles, switch between them) |
| 22 | Responsive mobile layout for checklist and dashboard |
| 23 | Privacy page, Terms page, "not legal advice" disclaimer on all relevant screens |
| 23 | Rate limiting on auth endpoints; helmet.js / security headers |
| 24 | PostgreSQL production DB on Railway / Supabase / Neon; S3/R2 for file storage |
| 24 | Environment variable hardening; secrets rotation guide |
| 25 | SEO: metadata, Open Graph tags, sitemap.xml |
| 25 | Analytics: Plausible / PostHog (privacy-first) |
| 26 | Conduct 5 user interviews, demo the product, record feedback |
| 27 | Fix top 3 friction points from user interviews |
| 28 | Soft launch: share with 10 small business owners; set up waitlist |

**Milestone:** 10 real users have generated their checklist. At least 3 have uploaded a document.

---

## Post-MVP Backlog (Prioritised)

| Priority | Feature | Why |
|----------|---------|-----|
| P1 | Add more business types: Construction, Healthcare, Education | Expand TAM |
| P1 | More provinces: KPK, Balochistan rules | Depth |
| P1 | Subscription billing (Stripe) | Revenue |
| P2 | Team roles: owner, accountant, lawyer view-only | B2B |
| P2 | AI document scan: auto-detect document type, extract expiry date | Speed |
| P2 | Auto-filing links for FBR, SECP, PFSA forms | Premium |
| P3 | Multi-country: Bangladesh, Kenya, Nigeria (same system) | Scale |
| P3 | Mobile app (React Native) | Retention |
| P3 | Accountant / CA partner portal | B2B2B |

---

## Rules Database Maintenance Process

The rules database is Legitize's core moat. Keep it accurate:

1. **Assign ownership** — one team member (or partner CA/lawyer) owns each province.
2. **Quarterly review** — check official portals for changes every 3 months.
3. **Change log** — every update to a rule gets a `lastVerified` date and `verifiedBy` name.
4. **Alert pipeline** — when a rule changes, publish a `RuleChangeAlert` and push to affected users.
5. **Disclaimer** — always visible: "Rules last verified [date]. Not legal advice."

---

## Technical Decisions

| Decision | Choice | Reason |
|----------|--------|--------|
| Framework | Next.js 16 App Router | Full-stack, easy deployment, RSC |
| Database | PostgreSQL (Prisma) | Relational, good for compliance data |
| Auth | NextAuth v4 credentials | Simple, self-hosted |
| Encryption | Web Crypto AES-256-GCM | Browser-native, no library dependency |
| File storage | Local disk (MVP) → S3/R2 | Start simple, migrate to cloud |
| Email | Nodemailer → Resend/SendGrid | Control in dev, deliverability in prod |
| Styling | Tailwind v4 + inline styles | Speed, no build step for custom styles |
| Deployment | Vercel | Zero-config, cron jobs, edge functions |

---

*Document version: November 2026 · Maintainer: Legitize Engineering*
