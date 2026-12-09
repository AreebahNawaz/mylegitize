/**
 * DEMO MODE — in-memory database with a Prisma-compatible API.
 *
 * Legitize runs out of the box without PostgreSQL. This module implements the
 * subset of the Prisma Client API the app uses (where / select / include with
 * nested relations / orderBy / skip / take / create / createMany / update /
 * updateMany / upsert / delete / deleteMany / count / $transaction).
 *
 * All data lives on globalThis so every route module in the same Node.js
 * process shares one store (Turbopack isolates modules per route in dev).
 * Data resets when the server process restarts.
 *
 * To move to a real database, generate the Prisma client from
 * prisma/schema.prisma and replace the export at the bottom of this file
 * with a real PrismaClient instance — the call sites are API-compatible.
 */

import bcrypt from "bcryptjs";

// ─── Types ────────────────────────────────────────────────────────────────────

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

export type ModelName =
  | "user"
  | "account"
  | "session"
  | "verificationToken"
  | "businessProfile"
  | "complianceRule"
  | "checklistItem"
  | "document"
  | "documentAccessLog"
  | "reminder"
  | "ruleChangeAlert"
  | "auditLog";

const MODELS: ModelName[] = [
  "user",
  "account",
  "session",
  "verificationToken",
  "businessProfile",
  "complianceRule",
  "checklistItem",
  "document",
  "documentAccessLog",
  "reminder",
  "ruleChangeAlert",
  "auditLog",
];

type Store = Record<ModelName, Row[]>;

interface Relation {
  kind: "one" | "many";
  model: ModelName;
  /** field on the current row */
  local: string;
  /** field on the related row */
  foreign: string;
}

const RELATIONS: Partial<Record<ModelName, Record<string, Relation>>> = {
  user: {
    businessProfiles: { kind: "many", model: "businessProfile", local: "id", foreign: "userId" },
    auditLogs: { kind: "many", model: "auditLog", local: "id", foreign: "userId" },
    accounts: { kind: "many", model: "account", local: "id", foreign: "userId" },
    sessions: { kind: "many", model: "session", local: "id", foreign: "userId" },
  },
  account: { user: { kind: "one", model: "user", local: "userId", foreign: "id" } },
  session: { user: { kind: "one", model: "user", local: "userId", foreign: "id" } },
  businessProfile: {
    user: { kind: "one", model: "user", local: "userId", foreign: "id" },
    checklistItems: { kind: "many", model: "checklistItem", local: "id", foreign: "businessProfileId" },
    documents: { kind: "many", model: "document", local: "id", foreign: "businessProfileId" },
    ruleChangeAlerts: { kind: "many", model: "ruleChangeAlert", local: "id", foreign: "businessProfileId" },
  },
  complianceRule: {
    checklistItems: { kind: "many", model: "checklistItem", local: "id", foreign: "ruleId" },
  },
  checklistItem: {
    businessProfile: { kind: "one", model: "businessProfile", local: "businessProfileId", foreign: "id" },
    rule: { kind: "one", model: "complianceRule", local: "ruleId", foreign: "id" },
    documents: { kind: "many", model: "document", local: "id", foreign: "checklistItemId" },
    reminders: { kind: "many", model: "reminder", local: "id", foreign: "checklistItemId" },
  },
  document: {
    businessProfile: { kind: "one", model: "businessProfile", local: "businessProfileId", foreign: "id" },
    checklistItem: { kind: "one", model: "checklistItem", local: "checklistItemId", foreign: "id" },
    accessLogs: { kind: "many", model: "documentAccessLog", local: "id", foreign: "documentId" },
  },
  documentAccessLog: {
    document: { kind: "one", model: "document", local: "documentId", foreign: "id" },
  },
  reminder: {
    checklistItem: { kind: "one", model: "checklistItem", local: "checklistItemId", foreign: "id" },
  },
  ruleChangeAlert: {
    businessProfile: { kind: "one", model: "businessProfile", local: "businessProfileId", foreign: "id" },
  },
  auditLog: { user: { kind: "one", model: "user", local: "userId", foreign: "id" } },
};

/** Defaults applied on create (mirrors @default in schema.prisma). */
const DEFAULTS: Partial<Record<ModelName, () => Row>> = {
  user: () => ({ name: null, emailVerified: null, image: null, passwordHash: null }),
  businessProfile: () => ({
    legalStructure: "LLC",
    county: null,
    country: "US",
    employeeCount: 1,
    annualRevenue: null,
    activities: [],
    isActive: true,
  }),
  complianceRule: () => ({
    isActive: true,
    jurisdictionLevel: "STATE",
    applicableTo: [],
    applicableStates: [],
    applicableCities: [],
    requiredForActivities: [],
    requiredForStructures: [],
    renewalPeriodDays: null,
    lastVerified: new Date(),
  }),
  checklistItem: () => ({ status: "MISSING", notes: null }),
  document: () => ({
    checklistItemId: null,
    expiryDate: null,
    issuedDate: null,
    issuingAuthority: null,
    documentNumber: null,
    tags: [],
    uploadedAt: new Date(),
  }),
  documentAccessLog: () => ({ ip: null, userAgent: null, at: new Date() }),
  reminder: () => ({ sentAt: null, status: "PENDING" }),
  ruleChangeAlert: () => ({ isRead: false, publishedAt: new Date(), affectedRules: [] }),
  auditLog: () => ({ meta: null, at: new Date() }),
};

/** Models that carry createdAt / updatedAt columns. */
const HAS_CREATED_AT = new Set<ModelName>(["user", "businessProfile", "complianceRule", "checklistItem", "reminder"]);
const HAS_UPDATED_AT = new Set<ModelName>(["user", "businessProfile", "complianceRule", "checklistItem", "document"]);
const UNIQUE_FIELDS: Partial<Record<ModelName, string[]>> = {
  user: ["email"],
  session: ["sessionToken"],
  verificationToken: ["token"],
};

export class DbError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "DbError";
    this.code = code;
  }
}

// ─── Seed data ────────────────────────────────────────────────────────────────

const DAY = 86_400_000;
/** A date `days` from today at 12:00 UTC (stable calendar day in every US time zone). */
function dayFromNow(days: number): Date {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12));
  return new Date(d.getTime() + days * DAY);
}

const ALL_TYPES = [
  "RESTAURANT", "RETAIL", "SERVICES", "MANUFACTURING", "IMPORT_EXPORT", "ECOMMERCE",
  "CONSTRUCTION", "HEALTHCARE", "EDUCATION", "NONPROFIT", "OTHER",
];
/** States that levy a statewide sales tax (all except AK, DE, MT, NH, OR). TX has its own rule. */
const SALES_TAX_STATES_EXCEPT_TX = [
  "AL","AZ","AR","CA","CO","CT","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD",
  "MA","MI","MN","MS","MO","NE","NV","NJ","NM","NY","NC","ND","OH","OK","PA","RI","SC","SD","TN",
  "UT","VT","VA","WA","WV","WI","WY",
];

function seedRules(): Row[] {
  const base = (r: Row): Row => ({
    ...DEFAULTS.complianceRule!(),
    lastVerified: dayFromNow(-24),
    verifiedBy: "seed",
    createdAt: dayFromNow(-300),
    updatedAt: dayFromNow(-24),
    ...r,
  });

  return [
    base({
      id: "rule_ein",
      shortName: "EIN",
      name: "Federal Employer Identification Number",
      description: "Federal tax ID for businesses with employees, partnerships and corporations.",
      whyNeeded: "Required by the IRS for payroll, business bank accounts and federal tax filings.",
      penalty: "You cannot legally run payroll or file business tax returns without one.",
      penaltyAmount: 0,
      estimatedCost: "Free",
      officialPortal: "https://www.irs.gov/businesses/small-businesses-self-employed/apply-for-an-employer-identification-number-ein-online",
      issuingAuthority: "Internal Revenue Service",
      jurisdictionLevel: "FEDERAL",
    }),
    base({
      id: "rule_tx_franchise",
      shortName: "TX_FRANCHISE",
      name: "Texas Franchise Tax Report",
      description: "Annual report filed with the Texas Comptroller by LLCs, partnerships and corporations.",
      whyNeeded: "Every taxable entity formed or doing business in Texas files yearly, even when no tax is due.",
      penalty: "$50 late-filing penalty, plus 5–10% of any tax due; the entity can lose its right to do business in Texas.",
      penaltyAmount: 1000,
      estimatedCost: "Free to file (tax may be due)",
      officialPortal: "https://comptroller.texas.gov/taxes/franchise/",
      issuingAuthority: "Texas Comptroller of Public Accounts",
      jurisdictionLevel: "STATE",
      applicableStates: ["TX"],
      requiredForStructures: ["LLC", "PARTNERSHIP", "S_CORP", "C_CORP", "NONPROFIT_CORP"],
      renewalPeriodDays: 365,
    }),
    base({
      id: "rule_tx_food",
      shortName: "TX_FOOD_PERMIT",
      name: "Retail Food Establishment Permit",
      description: "Permit from the local health authority to prepare and sell food to the public.",
      whyNeeded: "Restaurants, cafés, food trucks and caterers must hold a current permit and pass inspections.",
      penalty: "Health inspectors can close the establishment until a valid permit is issued.",
      penaltyAmount: 5000,
      estimatedCost: "$250–$900 per year",
      officialPortal: "https://www.dshs.texas.gov/retail-food-establishments",
      issuingAuthority: "Local health authority / Texas DSHS",
      jurisdictionLevel: "COUNTY",
      applicableTo: ["RESTAURANT", "RETAIL"],
      applicableStates: ["TX"],
      requiredForActivities: ["food_service"],
      renewalPeriodDays: 365,
    }),
    base({
      id: "rule_tx_sales",
      shortName: "TX_SALES_TAX",
      name: "Texas Sales and Use Tax Permit",
      description: "Authorization to collect and remit sales tax on taxable goods and services.",
      whyNeeded: "Required before selling taxable items in Texas, in person or online.",
      penalty: "Back taxes with penalties and interest, and possible criminal charges for collecting without a permit.",
      penaltyAmount: 25000,
      estimatedCost: "Free",
      officialPortal: "https://comptroller.texas.gov/taxes/permit/",
      issuingAuthority: "Texas Comptroller of Public Accounts",
      jurisdictionLevel: "STATE",
      applicableTo: ["RESTAURANT", "RETAIL", "ECOMMERCE", "SERVICES", "MANUFACTURING"],
      applicableStates: ["TX"],
    }),
    base({
      id: "rule_tabc",
      shortName: "TABC",
      name: "Texas Alcoholic Beverage Permit",
      description: "TABC permit to sell or serve beer, wine or spirits.",
      whyNeeded: "Selling alcohol without a current permit is a criminal offence in Texas.",
      penalty: "Criminal charges, fines and suspension of future permit eligibility.",
      penaltyAmount: 25000,
      estimatedCost: "$500–$6,000 per 2 years",
      officialPortal: "https://www.tabc.texas.gov/",
      issuingAuthority: "Texas Alcoholic Beverage Commission",
      jurisdictionLevel: "STATE",
      applicableTo: ["RESTAURANT", "RETAIL"],
      applicableStates: ["TX"],
      requiredForActivities: ["alcohol"],
      renewalPeriodDays: 730,
    }),
    base({
      id: "rule_austin_co",
      shortName: "AUSTIN_COO",
      name: "Austin Certificate of Occupancy",
      description: "City certificate confirming a commercial space is safe and zoned for your use.",
      whyNeeded: "Required before opening a business location to the public in Austin.",
      penalty: "Stop-work orders and daily fines until the certificate is issued.",
      penaltyAmount: 2000,
      estimatedCost: "$200–$800",
      officialPortal: "https://www.austintexas.gov/department/development-services",
      issuingAuthority: "City of Austin Development Services",
      jurisdictionLevel: "CITY",
      applicableStates: ["TX"],
      applicableCities: ["austin"],
      applicableTo: ["RESTAURANT", "RETAIL", "MANUFACTURING", "HEALTHCARE", "EDUCATION", "CONSTRUCTION"],
    }),
    base({
      id: "rule_sellers_permit",
      shortName: "SELLERS_PERMIT",
      name: "State Sales Tax Permit",
      description: "State registration to collect sales tax (often called a seller's permit).",
      whyNeeded: "Required before selling taxable goods in a state that levies sales tax.",
      penalty: "Back taxes, interest and penalties on uncollected tax.",
      penaltyAmount: 10000,
      estimatedCost: "Usually free",
      officialPortal: "https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits",
      issuingAuthority: "State department of revenue",
      jurisdictionLevel: "STATE",
      applicableTo: ["RESTAURANT", "RETAIL", "ECOMMERCE", "MANUFACTURING"],
      applicableStates: SALES_TAX_STATES_EXCEPT_TX,
    }),
    base({
      id: "rule_local_license",
      shortName: "LOCAL_LICENSE",
      name: "Local Business License",
      description: "General business license or tax certificate from your city or county.",
      whyNeeded: "Most US cities and counties require one to operate within their limits.",
      penalty: "Fines and back fees; the city may order you to stop operating.",
      penaltyAmount: 1000,
      estimatedCost: "$50–$500 per year",
      officialPortal: "https://www.sba.gov/business-guide/launch-your-business/apply-licenses-permits",
      issuingAuthority: "City or county clerk",
      jurisdictionLevel: "CITY",
      applicableStates: US_STATES_WITHOUT_TX(),
      renewalPeriodDays: 365,
    }),
    base({
      id: "rule_ffl",
      shortName: "FFL",
      name: "Federal Firearms License",
      description: "ATF license to deal in, manufacture or import firearms.",
      whyNeeded: "Engaging in the business of dealing firearms without an FFL is a federal crime.",
      penalty: "Federal felony charges and forfeiture.",
      penaltyAmount: 250000,
      estimatedCost: "$30–$3,000 per 3 years",
      officialPortal: "https://www.atf.gov/firearms/apply-license",
      issuingAuthority: "Bureau of Alcohol, Tobacco, Firearms and Explosives",
      jurisdictionLevel: "FEDERAL",
      requiredForActivities: ["firearms"],
      renewalPeriodDays: 1095,
    }),
    base({
      id: "rule_fda_food",
      shortName: "FDA_FFR",
      name: "FDA Food Facility Registration",
      description: "Registration for facilities that manufacture, process, pack or hold food.",
      whyNeeded: "Required by the Food, Drug, and Cosmetic Act; renewed every even-numbered year.",
      penalty: "Food can be refused entry or detained; civil and criminal penalties.",
      penaltyAmount: 15000,
      estimatedCost: "Free",
      officialPortal: "https://www.fda.gov/food/guidance-regulation-food-and-dietary-supplements/registration-food-facilities-and-other-submissions",
      issuingAuthority: "U.S. Food and Drug Administration",
      jurisdictionLevel: "FEDERAL",
      applicableTo: ["MANUFACTURING", "IMPORT_EXPORT"],
      requiredForActivities: ["food_service", "agriculture"],
      renewalPeriodDays: 730,
    }),
    base({
      id: "rule_cbp",
      shortName: "CBP_5106",
      name: "CBP Importer Identity (Form 5106)",
      description: "Importer of record number with U.S. Customs and Border Protection.",
      whyNeeded: "Needed to clear commercial imports through U.S. customs.",
      penalty: "Shipments are held at the border until an importer number is on file.",
      penaltyAmount: 5000,
      estimatedCost: "Free (bond costs extra)",
      officialPortal: "https://www.cbp.gov/trade/programs-administration/entry-summary/importer-id-input-record",
      issuingAuthority: "U.S. Customs and Border Protection",
      jurisdictionLevel: "FEDERAL",
      requiredForActivities: ["import_export"],
    }),
    base({
      id: "rule_usdot",
      shortName: "USDOT",
      name: "USDOT Number",
      description: "Federal registration for commercial vehicles operating interstate.",
      whyNeeded: "Required for commercial vehicles that cross state lines or meet weight thresholds.",
      penalty: "Vehicles placed out of service and civil penalties per violation.",
      penaltyAmount: 16000,
      estimatedCost: "Free",
      officialPortal: "https://www.fmcsa.dot.gov/registration",
      issuingAuthority: "Federal Motor Carrier Safety Administration",
      jurisdictionLevel: "FEDERAL",
      requiredForActivities: ["transportation"],
      renewalPeriodDays: 730,
    }),
  ].map((r) => ({ ...r, applicableTo: r.applicableTo.length === ALL_TYPES.length ? [] : r.applicableTo }));
}

function US_STATES_WITHOUT_TX(): string[] {
  return [...SALES_TAX_STATES_EXCEPT_TX, "AK", "DE", "MT", "NH", "OR"].sort();
}

function seed(): Store {
  const store = Object.fromEntries(MODELS.map((m) => [m, [] as Row[]])) as Store;
  const now = new Date();

  store.user.push({
    id: "user_demo",
    name: "Alex Johnson",
    email: "demo@legitize.app",
    passwordHash: bcrypt.hashSync("demo1234", 10),
    emailVerified: now,
    image: null,
    createdAt: dayFromNow(-330),
    updatedAt: dayFromNow(-30),
  });

  store.businessProfile.push(
    {
      ...DEFAULTS.businessProfile!(),
      id: "profile_austin_eats",
      userId: "user_demo",
      name: "Austin Eats LLC",
      businessType: "RESTAURANT",
      legalStructure: "LLC",
      city: "Austin",
      state: "TX",
      county: "Travis County",
      employeeCount: 12,
      annualRevenue: "50k_250k",
      activities: ["food_service", "alcohol", "retail_sales"],
      createdAt: dayFromNow(-320),
      updatedAt: dayFromNow(-38),
    },
    {
      ...DEFAULTS.businessProfile!(),
      id: "profile_techvault",
      userId: "user_demo",
      name: "TechVault Solutions",
      businessType: "SERVICES",
      legalStructure: "S_CORP",
      city: "Round Rock",
      state: "TX",
      county: "Williamson County",
      employeeCount: 5,
      annualRevenue: "under_50k",
      activities: ["online_sales"],
      createdAt: dayFromNow(-260),
      updatedAt: dayFromNow(-50),
    },
  );

  store.complianceRule.push(...seedRules());

  const item = (id: string, businessProfileId: string, ruleId: string, status: string, notes: string | null = null): Row => ({
    id, businessProfileId, ruleId, status, notes, createdAt: dayFromNow(-300), updatedAt: dayFromNow(-20),
  });

  store.checklistItem.push(
    item("ci_ae_ein", "profile_austin_eats", "rule_ein", "COMPLIANT", "EIN on file with the IRS."),
    item("ci_ae_franchise", "profile_austin_eats", "rule_tx_franchise", "EXPIRING_SOON"),
    item("ci_ae_food", "profile_austin_eats", "rule_tx_food", "COMPLIANT"),
    item("ci_ae_sales", "profile_austin_eats", "rule_tx_sales", "COMPLIANT"),
    item("ci_ae_tabc", "profile_austin_eats", "rule_tabc", "EXPIRED"),
    item("ci_ae_coo", "profile_austin_eats", "rule_austin_co", "MISSING"),
    item("ci_tv_ein", "profile_techvault", "rule_ein", "COMPLIANT"),
    item("ci_tv_franchise", "profile_techvault", "rule_tx_franchise", "PENDING", "Accountant is preparing the report."),
    item("ci_tv_sales", "profile_techvault", "rule_tx_sales", "COMPLIANT"),
  );

  const doc = (r: Row): Row => ({
    ...DEFAULTS.document!(),
    encryptedKey: "sample",
    mimeType: "application/pdf",
    updatedAt: r.uploadedAt,
    ...r,
  });

  // Sample documents. Their encrypted PDFs are generated on first access
  // (see src/lib/sample-vault.ts) and open with the passphrase "demo1234".
  store.document.push(
    doc({
      id: "doc_ae_ein",
      businessProfileId: "profile_austin_eats",
      checklistItemId: "ci_ae_ein",
      name: "IRS EIN Confirmation Letter",
      originalFileName: "irs-cp575-ein-letter.pdf",
      storagePath: "sample://doc_ae_ein",
      sizeBytes: 0,
      issuedDate: dayFromNow(-318),
      issuingAuthority: "Internal Revenue Service",
      documentNumber: "83-1234567",
      tags: ["federal", "tax"],
      uploadedAt: dayFromNow(-316),
    }),
    doc({
      id: "doc_ae_franchise",
      businessProfileId: "profile_austin_eats",
      checklistItemId: "ci_ae_franchise",
      name: "Franchise Tax Report — prior year",
      originalFileName: "tx-franchise-report.pdf",
      storagePath: "sample://doc_ae_franchise",
      sizeBytes: 0,
      issuedDate: dayFromNow(-343),
      expiryDate: dayFromNow(22),
      issuingAuthority: "Texas Comptroller of Public Accounts",
      documentNumber: "32087741665",
      tags: ["state", "tax"],
      uploadedAt: dayFromNow(-340),
    }),
    doc({
      id: "doc_ae_food",
      businessProfileId: "profile_austin_eats",
      checklistItemId: "ci_ae_food",
      name: "Food Establishment Permit",
      originalFileName: "food-establishment-permit.pdf",
      storagePath: "sample://doc_ae_food",
      sizeBytes: 0,
      issuedDate: dayFromNow(-225),
      expiryDate: dayFromNow(140),
      issuingAuthority: "Austin Public Health",
      documentNumber: "FE-2026-04417",
      tags: ["county", "health"],
      uploadedAt: dayFromNow(-224),
    }),
    doc({
      id: "doc_ae_sales",
      businessProfileId: "profile_austin_eats",
      checklistItemId: "ci_ae_sales",
      name: "Sales and Use Tax Permit",
      originalFileName: "tx-sales-tax-permit.pdf",
      storagePath: "sample://doc_ae_sales",
      sizeBytes: 0,
      issuedDate: dayFromNow(-310),
      issuingAuthority: "Texas Comptroller of Public Accounts",
      documentNumber: "1-83-1234567-8",
      tags: ["state", "tax"],
      uploadedAt: dayFromNow(-309),
    }),
    doc({
      id: "doc_ae_tabc",
      businessProfileId: "profile_austin_eats",
      checklistItemId: "ci_ae_tabc",
      name: "TABC Mixed Beverage Permit",
      originalFileName: "tabc-mb-permit.pdf",
      storagePath: "sample://doc_ae_tabc",
      sizeBytes: 0,
      issuedDate: dayFromNow(-739),
      expiryDate: dayFromNow(-9),
      issuingAuthority: "Texas Alcoholic Beverage Commission",
      documentNumber: "MB-1092235",
      tags: ["state", "alcohol"],
      uploadedAt: dayFromNow(-736),
    }),
  );

  store.ruleChangeAlert.push(
    {
      id: "alert_tabc_fee",
      businessProfileId: "profile_austin_eats",
      title: "TABC permit renewal fees rise next year",
      description: "The Texas Alcoholic Beverage Commission has announced higher renewal fees for mixed beverage permits starting next calendar year.",
      affectedRules: ["TABC"],
      actionRequired: "Renew your TABC permit before year-end to lock in the current fee.",
      isRead: false,
      publishedAt: dayFromNow(-3),
    },
    {
      id: "alert_food_inspection",
      businessProfileId: "profile_austin_eats",
      title: "Austin updates food establishment inspection schedule",
      description: "Austin Public Health is moving to risk-based inspections. High-risk establishments may be inspected more often.",
      affectedRules: ["TX_FOOD_PERMIT", "AUSTIN_COO"],
      actionRequired: "Keep your permit and Certificate of Occupancy on site and current.",
      isRead: true,
      publishedAt: dayFromNow(-29),
    },
  );

  return store;
}

// ─── Global store ─────────────────────────────────────────────────────────────

const STORE_KEY = "__legitize_db_v2__";
const g = globalThis as unknown as Record<string, Store | undefined>;
if (!g[STORE_KEY]) g[STORE_KEY] = seed();
const store = g[STORE_KEY]!;

// ─── Query engine ─────────────────────────────────────────────────────────────

let idCounter = 0;
function newId(model: ModelName): string {
  idCounter = (idCounter + 1) % 1_000_000;
  return `${model.slice(0, 3)}_${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

function isPlainObject(v: unknown): v is Row {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date);
}

function comparable(v: unknown): unknown {
  return v instanceof Date ? v.getTime() : v;
}

function equals(a: unknown, b: unknown): boolean {
  return comparable(a) === comparable(b);
}

const SCALAR_OPS = new Set([
  "equals", "in", "notIn", "not", "lt", "lte", "gt", "gte", "contains", "startsWith", "endsWith",
  "mode", "has", "hasSome", "hasEvery", "isEmpty",
]);

function matchScalar(value: unknown, cond: unknown): boolean {
  if (!isPlainObject(cond)) return equals(value, cond);

  const insensitive = cond.mode === "insensitive";
  const norm = (s: unknown) => (insensitive ? String(s ?? "").toLowerCase() : String(s ?? ""));

  for (const [op, arg] of Object.entries(cond)) {
    switch (op) {
      case "equals": if (!equals(value, arg)) return false; break;
      case "in": if (!(arg as unknown[]).some((x) => equals(value, x))) return false; break;
      case "notIn": if ((arg as unknown[]).some((x) => equals(value, x))) return false; break;
      case "not":
        if (isPlainObject(arg) ? matchScalar(value, arg) : equals(value, arg)) return false;
        break;
      case "lt": if (value == null || !((comparable(value) as number) < (comparable(arg) as number))) return false; break;
      case "lte": if (value == null || !((comparable(value) as number) <= (comparable(arg) as number))) return false; break;
      case "gt": if (value == null || !((comparable(value) as number) > (comparable(arg) as number))) return false; break;
      case "gte": if (value == null || !((comparable(value) as number) >= (comparable(arg) as number))) return false; break;
      case "contains": if (!norm(value).includes(norm(arg))) return false; break;
      case "startsWith": if (!norm(value).startsWith(norm(arg))) return false; break;
      case "endsWith": if (!norm(value).endsWith(norm(arg))) return false; break;
      case "mode": break;
      case "has": if (!Array.isArray(value) || !value.some((x) => equals(x, arg))) return false; break;
      case "hasSome": if (!Array.isArray(value) || !(arg as unknown[]).some((a) => value.some((x) => equals(x, a)))) return false; break;
      case "hasEvery": if (!Array.isArray(value) || !(arg as unknown[]).every((a) => value.some((x) => equals(x, a)))) return false; break;
      case "isEmpty": if (!Array.isArray(value) || (value.length === 0) !== Boolean(arg)) return false; break;
      default: break;
    }
  }
  return true;
}

function related(model: ModelName, row: Row, field: string): { rel: Relation; rows: Row[] } | null {
  const rel = RELATIONS[model]?.[field];
  if (!rel) return null;
  const key = row[rel.local];
  const rows = key == null ? [] : store[rel.model].filter((r) => equals(r[rel.foreign], key));
  return { rel, rows };
}

function matchWhere(model: ModelName, row: Row, where: Row | undefined): boolean {
  if (!where) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === "AND") {
      const list = Array.isArray(cond) ? cond : [cond];
      if (!list.every((w: Row) => matchWhere(model, row, w))) return false;
      continue;
    }
    if (key === "OR") {
      if (!(cond as Row[]).some((w) => matchWhere(model, row, w))) return false;
      continue;
    }
    if (key === "NOT") {
      const list = Array.isArray(cond) ? cond : [cond];
      if (list.some((w: Row) => matchWhere(model, row, w))) return false;
      continue;
    }

    const rel = related(model, row, key);
    if (rel) {
      const c = (cond ?? {}) as Row;
      if (rel.rel.kind === "one") {
        if (cond === null) { if (rel.rows.length) return false; continue; }
        const inner = "is" in c ? c.is : c;
        if (inner === null) { if (rel.rows.length) return false; continue; }
        if (!rel.rows.some((r) => matchWhere(rel.rel.model, r, inner))) return false;
      } else {
        if ("some" in c && !rel.rows.some((r) => matchWhere(rel.rel.model, r, c.some))) return false;
        if ("every" in c && !rel.rows.every((r) => matchWhere(rel.rel.model, r, c.every))) return false;
        if ("none" in c && rel.rows.some((r) => matchWhere(rel.rel.model, r, c.none))) return false;
      }
      continue;
    }

    if (isPlainObject(cond) && Object.keys(cond).some((k) => !SCALAR_OPS.has(k))) {
      // Compound unique input, e.g. { provider_providerAccountId: { provider, providerAccountId } }
      if (!Object.entries(cond).every(([k, v]) => matchScalar(row[k], v))) return false;
      continue;
    }

    if (!matchScalar(row[key], cond)) return false;
  }
  return true;
}

function compareValues(a: unknown, b: unknown, dir: "asc" | "desc"): number {
  // Nulls always sort last regardless of direction.
  const aNull = a === null || a === undefined;
  const bNull = b === null || b === undefined;
  if (aNull && bNull) return 0;
  if (aNull) return 1;
  if (bNull) return -1;
  const av = comparable(a) as number | string;
  const bv = comparable(b) as number | string;
  const r = av < bv ? -1 : av > bv ? 1 : 0;
  return dir === "desc" ? -r : r;
}

function sortRows(model: ModelName, rows: Row[], orderBy: Row | Row[] | undefined): Row[] {
  if (!orderBy) return rows;
  const entries = (Array.isArray(orderBy) ? orderBy : [orderBy]).flatMap((o) => Object.entries(o));
  if (entries.length === 0) return rows;

  return [...rows].sort((a, b) => {
    for (const [field, spec] of entries) {
      let r = 0;
      if (typeof spec === "string") {
        r = compareValues(a[field], b[field], spec as "asc" | "desc");
      } else if (isPlainObject(spec)) {
        if ("sort" in spec) {
          r = compareValues(a[field], b[field], spec.sort);
        } else {
          // relation order: { rule: { penaltyAmount: "desc" } }
          const [[subField, subDir]] = Object.entries(spec);
          const ra = related(model, a, field)?.rows[0];
          const rb = related(model, b, field)?.rows[0];
          r = compareValues(ra?.[subField], rb?.[subField], subDir as "asc" | "desc");
        }
      }
      if (r !== 0) return r;
    }
    return 0;
  });
}

function cloneScalar(v: unknown): unknown {
  if (Array.isArray(v)) return [...v];
  if (v instanceof Date) return new Date(v.getTime());
  if (isPlainObject(v)) return JSON.parse(JSON.stringify(v));
  return v;
}

interface QueryArgs {
  where?: Row;
  select?: Row;
  include?: Row;
  orderBy?: Row | Row[];
  skip?: number;
  take?: number;
}

function resolveRelation(model: ModelName, row: Row, field: string, arg: true | QueryArgs): unknown {
  const found = related(model, row, field);
  if (!found) return undefined;
  const args: QueryArgs = arg === true ? {} : arg;
  if (found.rel.kind === "one") {
    const target = found.rows[0];
    return target ? project(found.rel.model, target, args) : null;
  }
  let rows = found.rows.filter((r) => matchWhere(found.rel.model, r, args.where));
  rows = sortRows(found.rel.model, rows, args.orderBy);
  if (args.skip) rows = rows.slice(args.skip);
  if (args.take !== undefined) rows = rows.slice(0, args.take);
  return rows.map((r) => project(found.rel.model, r, args));
}

function project(model: ModelName, row: Row, args: QueryArgs = {}): Row {
  const out: Row = {};
  if (args.select) {
    for (const [key, val] of Object.entries(args.select)) {
      if (!val) continue;
      if (RELATIONS[model]?.[key]) out[key] = resolveRelation(model, row, key, val === true ? true : (val as QueryArgs));
      else if (key === "_count") out._count = countRelations(model, row, val);
      else out[key] = cloneScalar(row[key]);
    }
    return out;
  }
  for (const [key, val] of Object.entries(row)) out[key] = cloneScalar(val);
  if (args.include) {
    for (const [key, val] of Object.entries(args.include)) {
      if (!val) continue;
      if (key === "_count") out._count = countRelations(model, row, val);
      else if (RELATIONS[model]?.[key]) out[key] = resolveRelation(model, row, key, val === true ? true : (val as QueryArgs));
    }
  }
  return out;
}

function countRelations(model: ModelName, row: Row, spec: true | Row): Row {
  const fields = spec === true ? Object.keys(RELATIONS[model] ?? {}) : Object.keys((spec as Row).select ?? {});
  const out: Row = {};
  for (const f of fields) {
    const rel = related(model, row, f);
    if (rel && rel.rel.kind === "many") out[f] = rel.rows.length;
  }
  return out;
}

function stripRelations(model: ModelName, data: Row): Row {
  const out: Row = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    if (RELATIONS[model]?.[k]) continue; // nested writes are not supported in demo mode
    out[k] = cloneScalar(v);
  }
  return out;
}

function applyUpdate(row: Row, data: Row): Row {
  const next = { ...row };
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    if (isPlainObject(v) && ("increment" in v || "decrement" in v || "multiply" in v || "divide" in v || "set" in v)) {
      if ("set" in v) next[k] = cloneScalar(v.set);
      if ("increment" in v) next[k] = (Number(next[k]) || 0) + v.increment;
      if ("decrement" in v) next[k] = (Number(next[k]) || 0) - v.decrement;
      if ("multiply" in v) next[k] = (Number(next[k]) || 0) * v.multiply;
      if ("divide" in v) next[k] = (Number(next[k]) || 0) / v.divide;
    } else {
      next[k] = cloneScalar(v);
    }
  }
  return next;
}

function assertUnique(model: ModelName, row: Row, ignoreIndex = -1) {
  for (const field of UNIQUE_FIELDS[model] ?? []) {
    if (row[field] == null) continue;
    const clash = store[model].findIndex((r, i) => i !== ignoreIndex && equals(r[field], row[field]));
    if (clash !== -1) throw new DbError("P2002", `Unique constraint failed on the field: ${field}`);
  }
}

function buildRow(model: ModelName, data: Row): Row {
  const now = new Date();
  const row: Row = {
    id: newId(model),
    ...(DEFAULTS[model]?.() ?? {}),
    ...(HAS_CREATED_AT.has(model) ? { createdAt: now } : {}),
    ...(HAS_UPDATED_AT.has(model) ? { updatedAt: now } : {}),
    ...stripRelations(model, data),
  };
  return row;
}

function makeTable(model: ModelName) {
  const rows = () => store[model];

  const findIndex = (where: Row | undefined) => rows().findIndex((r) => matchWhere(model, r, where));

  return {
    async findUnique(args: QueryArgs = {}): Promise<any> {
      const row = rows().find((r) => matchWhere(model, r, args.where));
      return row ? project(model, row, args) : null;
    },
    async findUniqueOrThrow(args: QueryArgs = {}): Promise<any> {
      const row = rows().find((r) => matchWhere(model, r, args.where));
      if (!row) throw new DbError("P2025", `No ${model} found`);
      return project(model, row, args);
    },
    async findFirst(args: QueryArgs = {}): Promise<any> {
      const list = sortRows(model, rows().filter((r) => matchWhere(model, r, args.where)), args.orderBy);
      const row = list[args.skip ?? 0];
      return row ? project(model, row, args) : null;
    },
    async findFirstOrThrow(args: QueryArgs = {}): Promise<any> {
      const list = sortRows(model, rows().filter((r) => matchWhere(model, r, args.where)), args.orderBy);
      const row = list[args.skip ?? 0];
      if (!row) throw new DbError("P2025", `No ${model} found`);
      return project(model, row, args);
    },
    async findMany(args: QueryArgs = {}): Promise<any[]> {
      let list = sortRows(model, rows().filter((r) => matchWhere(model, r, args.where)), args.orderBy);
      if (args.skip) list = list.slice(args.skip);
      if (args.take !== undefined) list = list.slice(0, args.take);
      return list.map((r) => project(model, r, args));
    },
    async count(args: { where?: Row } = {}): Promise<number> {
      return rows().filter((r) => matchWhere(model, r, args.where)).length;
    },
    async create(args: { data: Row; select?: Row; include?: Row }): Promise<any> {
      const row = buildRow(model, args.data);
      assertUnique(model, row);
      rows().push(row);
      return project(model, row, args);
    },
    async createMany(args: { data: Row | Row[]; skipDuplicates?: boolean }): Promise<{ count: number }> {
      const list = Array.isArray(args.data) ? args.data : [args.data];
      let count = 0;
      for (const data of list) {
        const row = buildRow(model, data);
        try {
          assertUnique(model, row);
        } catch (err) {
          if (args.skipDuplicates) continue;
          throw err;
        }
        rows().push(row);
        count++;
      }
      return { count };
    },
    async update(args: { where: Row; data: Row; select?: Row; include?: Row }): Promise<any> {
      const idx = findIndex(args.where);
      if (idx === -1) throw new DbError("P2025", `Record to update not found (${model})`);
      let next = applyUpdate(rows()[idx], stripRelations(model, args.data));
      if (HAS_UPDATED_AT.has(model) && !("updatedAt" in args.data)) next = { ...next, updatedAt: new Date() };
      assertUnique(model, next, idx);
      rows()[idx] = next;
      return project(model, next, args);
    },
    async updateMany(args: { where?: Row; data: Row }): Promise<{ count: number }> {
      let count = 0;
      const data = stripRelations(model, args.data);
      rows().forEach((r, i) => {
        if (!matchWhere(model, r, args.where)) return;
        let next = applyUpdate(r, data);
        if (HAS_UPDATED_AT.has(model) && !("updatedAt" in data)) next = { ...next, updatedAt: new Date() };
        rows()[i] = next;
        count++;
      });
      return { count };
    },
    async upsert(args: { where: Row; create: Row; update: Row; select?: Row; include?: Row }): Promise<any> {
      const idx = findIndex(args.where);
      if (idx === -1) {
        const row = buildRow(model, args.create);
        assertUnique(model, row);
        rows().push(row);
        return project(model, row, args);
      }
      let next = applyUpdate(rows()[idx], stripRelations(model, args.update));
      if (HAS_UPDATED_AT.has(model)) next = { ...next, updatedAt: new Date() };
      rows()[idx] = next;
      return project(model, next, args);
    },
    async delete(args: { where: Row; select?: Row; include?: Row }): Promise<any> {
      const idx = findIndex(args.where);
      if (idx === -1) throw new DbError("P2025", `Record to delete does not exist (${model})`);
      const result = project(model, rows()[idx], args);
      rows().splice(idx, 1);
      return result;
    },
    async deleteMany(args: { where?: Row } = {}): Promise<{ count: number }> {
      const before = rows().length;
      const keep = rows().filter((r) => !matchWhere(model, r, args.where));
      rows().splice(0, rows().length, ...keep);
      return { count: before - keep.length };
    },
  };
}

type Table = ReturnType<typeof makeTable>;

export type Db = Record<ModelName, Table> & {
  $connect: () => Promise<void>;
  $disconnect: () => Promise<void>;
  $transaction: <T>(input: Promise<T>[] | ((tx: Db) => Promise<T>)) => Promise<any>;
};

const db = Object.fromEntries(MODELS.map((m) => [m, makeTable(m)])) as Record<ModelName, Table>;

export const prisma: Db = {
  ...db,
  $connect: async () => {},
  $disconnect: async () => {},
  $transaction: async (input: any) => (typeof input === "function" ? input(prisma) : Promise.all(input)),
};

/** True when a document's ciphertext is generated on demand (seeded sample). */
export function isSampleStoragePath(storagePath: unknown): boolean {
  return typeof storagePath === "string" && storagePath.startsWith("sample://");
}
