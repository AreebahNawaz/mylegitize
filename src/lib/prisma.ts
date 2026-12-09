/**
 * DEMO MODE — in-memory Prisma mock.
 * All data is stored on globalThis so it survives across API route modules
 * in Next.js Turbopack dev mode (which isolates modules per route).
 */

import bcrypt from "bcryptjs";

// ─── Global store anchor ──────────────────────────────────────────────────────
// Using globalThis ensures the same arrays are shared across every API route
// in the same Node.js process, even when Turbopack isolates modules.

const g = globalThis as any;

if (!g.__legitize_store__) {
  const DEMO_PASS_HASH = bcrypt.hashSync("demo1234", 10);

  g.__legitize_store__ = {
    users: [
      {
        id: "user_demo",
        name: "Alex Johnson",
        email: "demo@legitize.app",
        passwordHash: DEMO_PASS_HASH,
        emailVerified: new Date(),
        image: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    businessProfiles: [
      {
        id: "profile_1",
        userId: "user_demo",
        name: "Austin Eats LLC",
        businessType: "RESTAURANT",
        legalStructure: "LLC",
        city: "Austin",
        state: "TX",
        county: "Travis County",
        country: "US",
        employeeCount: 12,
        annualRevenue: "50k_250k",
        activities: ["food_service", "alcohol"],
        isActive: true,
        createdAt: new Date("2026-01-15"),
        updatedAt: new Date("2026-11-01"),
      },
      {
        id: "profile_2",
        userId: "user_demo",
        name: "TechVault Solutions",
        businessType: "SERVICES",
        legalStructure: "S_CORP",
        city: "Austin",
        state: "TX",
        county: "Travis County",
        country: "US",
        employeeCount: 5,
        annualRevenue: "under_50k",
        activities: ["software", "consulting"],
        isActive: true,
        createdAt: new Date("2026-03-10"),
        updatedAt: new Date("2026-10-20"),
      },
    ],
    complianceRules: [],
    checklistItems: [],
    documents: [],
    ruleChangeAlerts: [],
    auditLogs: [],
    reminders: [],
    accounts: [],
    sessions: [],
    verificationTokens: [],
    documentAccessLogs: [],
  };

  // Seed compliance rules
  g.__legitize_store__.complianceRules = [
    { id: "rule_1", shortName: "EIN", name: "Federal Employer Identification Number", description: "Federal tax ID required for all businesses with employees.", whyNeeded: "Required by IRS for payroll, banking, and tax filing.", penalty: "Cannot hire employees or file taxes without it.", penaltyAmount: 0, estimatedCost: "Free", officialPortal: "https://www.irs.gov/ein", issuingAuthority: "IRS", jurisdictionLevel: "FEDERAL", renewalPeriodDays: null, isActive: true, applicableTo: [], applicableStates: [], requiredForActivities: [], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
    { id: "rule_2", shortName: "TX_BUS_LICENSE", name: "Texas Business License", description: "State-level license to operate a business in Texas.", whyNeeded: "Required to legally conduct business in the state.", penalty: "Up to $10,000 fine and forced closure.", penaltyAmount: 10000, estimatedCost: "$300–$500", officialPortal: "https://www.sos.state.tx.us", issuingAuthority: "Texas Secretary of State", jurisdictionLevel: "STATE", renewalPeriodDays: 365, isActive: true, applicableTo: [], applicableStates: ["TX"], requiredForActivities: [], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
    { id: "rule_3", shortName: "TX_FOOD_PERMIT", name: "Texas Food Handler Permit", description: "Required for all food service establishments.", whyNeeded: "Public health requirement for restaurants and cafes.", penalty: "Immediate closure by health department.", penaltyAmount: 5000, estimatedCost: "$100–$300", officialPortal: "https://www.dshs.texas.gov/foodestablishments", issuingAuthority: "Texas DSHS", jurisdictionLevel: "STATE", renewalPeriodDays: 365, isActive: true, applicableTo: ["RESTAURANT"], applicableStates: ["TX"], requiredForActivities: ["food_service"], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
    { id: "rule_4", shortName: "TX_SALES_TAX", name: "Texas Sales Tax Permit", description: "Authorization to collect and remit sales tax.", whyNeeded: "Required if selling taxable goods or services in Texas.", penalty: "Back taxes, fines, and interest.", penaltyAmount: 25000, estimatedCost: "Free", officialPortal: "https://comptroller.texas.gov/taxes/sales", issuingAuthority: "Texas Comptroller", jurisdictionLevel: "STATE", renewalPeriodDays: null, isActive: true, applicableTo: ["RESTAURANT", "RETAIL", "ECOMMERCE", "SERVICES"], applicableStates: ["TX"], requiredForActivities: [], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
    { id: "rule_5", shortName: "TABC", name: "Texas Alcoholic Beverage License", description: "Required to sell or serve alcoholic beverages.", whyNeeded: "Legally required to serve beer, wine, or spirits.", penalty: "Criminal charges, fines up to $25,000.", penaltyAmount: 25000, estimatedCost: "$500–$5,000", officialPortal: "https://www.tabc.texas.gov", issuingAuthority: "Texas TABC", jurisdictionLevel: "STATE", renewalPeriodDays: 730, isActive: true, applicableTo: ["RESTAURANT", "RETAIL"], applicableStates: ["TX"], requiredForActivities: ["alcohol"], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
    { id: "rule_6", shortName: "AUSTIN_COO", name: "Austin Certificate of Occupancy", description: "City-issued certificate to legally occupy a commercial space.", whyNeeded: "Required before opening any business to the public in Austin.", penalty: "Stop-work order and fines.", penaltyAmount: 2000, estimatedCost: "$200–$800", officialPortal: "https://www.austintexas.gov/department/development-services", issuingAuthority: "City of Austin", jurisdictionLevel: "CITY", renewalPeriodDays: null, isActive: true, applicableTo: [], applicableStates: ["TX"], requiredForActivities: [], requiredForStructures: [], lastVerified: new Date(), verifiedBy: "seed", createdAt: new Date(), updatedAt: new Date() },
  ];

  // Seed checklist items
  g.__legitize_store__.checklistItems = [
    { id: "ci_1", businessProfileId: "profile_1", ruleId: "rule_1", status: "COMPLIANT",     notes: "EIN: 83-1234567", createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_2", businessProfileId: "profile_1", ruleId: "rule_2", status: "EXPIRING_SOON", notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_3", businessProfileId: "profile_1", ruleId: "rule_3", status: "COMPLIANT",     notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_4", businessProfileId: "profile_1", ruleId: "rule_4", status: "COMPLIANT",     notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_5", businessProfileId: "profile_1", ruleId: "rule_5", status: "EXPIRED",       notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_6", businessProfileId: "profile_1", ruleId: "rule_6", status: "MISSING",       notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_7", businessProfileId: "profile_2", ruleId: "rule_1", status: "COMPLIANT",     notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_8", businessProfileId: "profile_2", ruleId: "rule_2", status: "PENDING",       notes: null,              createdAt: new Date(), updatedAt: new Date() },
    { id: "ci_9", businessProfileId: "profile_2", ruleId: "rule_4", status: "COMPLIANT",     notes: null,              createdAt: new Date(), updatedAt: new Date() },
  ];

  // Seed documents
  g.__legitize_store__.documents = [
    { id: "doc_1", businessProfileId: "profile_1", checklistItemId: "ci_1", name: "Federal EIN Certificate", originalFileName: "ein-certificate.pdf", storagePath: "/uploads/ein-certificate.pdf", encryptedKey: "demo-key", mimeType: "application/pdf", sizeBytes: 204800, expiryDate: null, issuedDate: new Date("2024-01-10"), issuingAuthority: "IRS", documentNumber: "83-1234567", tags: ["federal","tax"], uploadedAt: new Date("2024-01-15"), updatedAt: new Date("2024-01-15") },
    { id: "doc_2", businessProfileId: "profile_1", checklistItemId: "ci_2", name: "Texas Business License 2026", originalFileName: "tx-biz-license-2026.pdf", storagePath: "/uploads/tx-biz-license-2026.pdf", encryptedKey: "demo-key", mimeType: "application/pdf", sizeBytes: 512000, expiryDate: new Date("2026-12-31"), issuedDate: new Date("2026-01-01"), issuingAuthority: "Texas Secretary of State", documentNumber: "TX-LLC-887654", tags: ["state","license"], uploadedAt: new Date("2026-01-05"), updatedAt: new Date("2026-01-05") },
  ];

  // Seed alerts
  g.__legitize_store__.ruleChangeAlerts = [
    { id: "alert_1", businessProfileId: "profile_1", title: "Texas TABC renewal fee increase effective Jan 2027", description: "The Texas Alcoholic Beverage Commission announced a 15% fee increase for restaurant license renewals starting January 2027.", affectedRules: ["TABC"], actionRequired: "Renew your TABC license before December 31, 2026 to lock in current pricing.", isRead: false, publishedAt: new Date("2026-11-20"), businessProfile: { name: "Austin Eats LLC" } },
    { id: "alert_2", businessProfileId: "profile_1", title: "New Austin food safety inspection requirements", description: "City of Austin updated food handler certification requirements. All permits issued before 2025 must be renewed.", affectedRules: ["TX_FOOD_PERMIT", "AUSTIN_COO"], actionRequired: "Schedule a re-inspection with Austin Public Health before March 2027.", isRead: true, publishedAt: new Date("2026-10-05"), businessProfile: { name: "Austin Eats LLC" } },
  ];
}

// Pull references from the global store
const store = g.__legitize_store__;
const users              = store.users;
const businessProfiles   = store.businessProfiles;
const complianceRules    = store.complianceRules;
const checklistItems     = store.checklistItems;
const documents          = store.documents;
const ruleChangeAlerts   = store.ruleChangeAlerts;
const auditLogs          = store.auditLogs;
const reminders          = store.reminders;
const accounts           = store.accounts;
const sessions           = store.sessions;
const verificationTokens = store.verificationTokens;
const documentAccessLogs = store.documentAccessLogs;

// ─── Helper ───────────────────────────────────────────────────────────────────

const complianceRules: any[] = [
  {
    id: "rule_1",
    shortName: "EIN",
    name: "Federal Employer Identification Number",
    description: "Federal tax ID required for all businesses with employees.",
    whyNeeded: "Required by IRS for payroll, banking, and tax filing.",
    penalty: "Cannot hire employees or file taxes without it.",
    penaltyAmount: 0,
    estimatedCost: "Free",
    officialPortal: "https://www.irs.gov/ein",
    issuingAuthority: "IRS",
    jurisdictionLevel: "FEDERAL",
    renewalPeriodDays: null,
    isActive: true,
    applicableTo: [],           // empty = all business types
    applicableStates: [],       // empty = all states (federal)
    requiredForActivities: [],  // empty = always required
    requiredForStructures: [],  // empty = all structures
  },
  {
    id: "rule_2",
    shortName: "TX_BUS_LICENSE",
    name: "Texas Business License",
    description: "State-level license to operate a business in Texas.",
    whyNeeded: "Required to legally conduct business in the state.",
    penalty: "Up to $10,000 fine and forced closure.",
    penaltyAmount: 10000,
    estimatedCost: "$300–$500",
    officialPortal: "https://www.sos.state.tx.us",
    issuingAuthority: "Texas Secretary of State",
    jurisdictionLevel: "STATE",
    renewalPeriodDays: 365,
    isActive: true,
    applicableTo: [],
    applicableStates: ["TX"],
    requiredForActivities: [],
    requiredForStructures: [],
  },
  {
    id: "rule_3",
    shortName: "TX_FOOD_PERMIT",
    name: "Texas Food Handler Permit",
    description: "Required for all food service establishments.",
    whyNeeded: "Public health requirement for restaurants and cafes.",
    penalty: "Immediate closure by health department.",
    penaltyAmount: 5000,
    estimatedCost: "$100–$300",
    officialPortal: "https://www.dshs.texas.gov/foodestablishments",
    issuingAuthority: "Texas DSHS",
    jurisdictionLevel: "STATE",
    renewalPeriodDays: 365,
    isActive: true,
    applicableTo: ["RESTAURANT"],
    applicableStates: ["TX"],
    requiredForActivities: ["food_service"],
    requiredForStructures: [],
  },
  {
    id: "rule_4",
    shortName: "TX_SALES_TAX",
    name: "Texas Sales Tax Permit",
    description: "Authorization to collect and remit sales tax.",
    whyNeeded: "Required if selling taxable goods or services in Texas.",
    penalty: "Back taxes, fines, and interest.",
    penaltyAmount: 25000,
    estimatedCost: "Free",
    officialPortal: "https://comptroller.texas.gov/taxes/sales",
    issuingAuthority: "Texas Comptroller",
    jurisdictionLevel: "STATE",
    renewalPeriodDays: null,
    isActive: true,
    applicableTo: ["RESTAURANT", "RETAIL", "ECOMMERCE", "SERVICES"],
    applicableStates: ["TX"],
    requiredForActivities: [],
    requiredForStructures: [],
  },
  {
    id: "rule_5",
    shortName: "TABC",
    name: "Texas Alcoholic Beverage License",
    description: "Required to sell or serve alcoholic beverages.",
    whyNeeded: "Legally required to serve beer, wine, or spirits.",
    penalty: "Criminal charges, fines up to $25,000.",
    penaltyAmount: 25000,
    estimatedCost: "$500–$5,000",
    officialPortal: "https://www.tabc.texas.gov",
    issuingAuthority: "Texas TABC",
    jurisdictionLevel: "STATE",
    renewalPeriodDays: 730,
    isActive: true,
    applicableTo: ["RESTAURANT", "RETAIL"],
    applicableStates: ["TX"],
    requiredForActivities: ["alcohol"],
    requiredForStructures: [],
  },
  {
    id: "rule_6",
    shortName: "AUSTIN_COO",
    name: "Austin Certificate of Occupancy",
    description: "City-issued certificate to legally occupy a commercial space.",
    whyNeeded: "Required before opening any business to the public in Austin.",
    penalty: "Stop-work order and fines.",
    penaltyAmount: 2000,
    estimatedCost: "$200–$800",
    officialPortal: "https://www.austintexas.gov/department/development-services",
    issuingAuthority: "City of Austin",
    jurisdictionLevel: "CITY",
    renewalPeriodDays: null,
    isActive: true,
    applicableTo: [],
    applicableStates: ["TX"],
    requiredForActivities: [],
    requiredForStructures: [],
  },
];

const checklistItems: any[] = [
  // Profile 1 — Austin Eats LLC
  { id: "ci_1", businessProfileId: "profile_1", ruleId: "rule_1", status: "COMPLIANT",      notes: "EIN: 83-1234567", createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_2", businessProfileId: "profile_1", ruleId: "rule_2", status: "EXPIRING_SOON",  notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_3", businessProfileId: "profile_1", ruleId: "rule_3", status: "COMPLIANT",      notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_4", businessProfileId: "profile_1", ruleId: "rule_4", status: "COMPLIANT",      notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_5", businessProfileId: "profile_1", ruleId: "rule_5", status: "EXPIRED",        notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_6", businessProfileId: "profile_1", ruleId: "rule_6", status: "MISSING",        notes: null,              createdAt: new Date(), updatedAt: new Date() },
  // Profile 2 — TechVault Solutions
  { id: "ci_7", businessProfileId: "profile_2", ruleId: "rule_1", status: "COMPLIANT",      notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_8", businessProfileId: "profile_2", ruleId: "rule_2", status: "PENDING",        notes: null,              createdAt: new Date(), updatedAt: new Date() },
  { id: "ci_9", businessProfileId: "profile_2", ruleId: "rule_4", status: "COMPLIANT",      notes: null,              createdAt: new Date(), updatedAt: new Date() },
];

const documents: any[] = [
  {
    id: "doc_1",
    businessProfileId: "profile_1",
    checklistItemId: "ci_1",
    name: "Federal EIN Certificate",
    originalFileName: "ein-certificate.pdf",
    storagePath: "/uploads/ein-certificate.pdf",
    encryptedKey: "demo-encrypted-key",
    mimeType: "application/pdf",
    sizeBytes: 204800,
    expiryDate: null,
    issuedDate: new Date("2024-01-10"),
    issuingAuthority: "IRS",
    documentNumber: "83-1234567",
    tags: ["federal", "tax"],
    uploadedAt: new Date("2024-01-15"),
    updatedAt: new Date("2024-01-15"),
  },
  {
    id: "doc_2",
    businessProfileId: "profile_1",
    checklistItemId: "ci_2",
    name: "Texas Business License 2026",
    originalFileName: "tx-biz-license-2026.pdf",
    storagePath: "/uploads/tx-biz-license-2026.pdf",
    encryptedKey: "demo-encrypted-key",
    mimeType: "application/pdf",
    sizeBytes: 512000,
    expiryDate: new Date("2026-12-31"),
    issuedDate: new Date("2026-01-01"),
    issuingAuthority: "Texas Secretary of State",
    documentNumber: "TX-LLC-887654",
    tags: ["state", "license"],
    uploadedAt: new Date("2026-01-05"),
    updatedAt: new Date("2026-01-05"),
  },
];

const ruleChangeAlerts: any[] = [
  {
    id: "alert_1",
    businessProfileId: "profile_1",
    title: "Texas TABC renewal fee increase effective Jan 2027",
    description: "The Texas Alcoholic Beverage Commission announced a 15% fee increase for restaurant license renewals starting January 2027.",
    affectedRules: ["TABC"],
    actionRequired: "Renew your TABC license before December 31, 2026 to lock in current pricing.",
    isRead: false,
    publishedAt: new Date("2026-11-20"),
    businessProfile: { name: "Austin Eats LLC" },
  },
  {
    id: "alert_2",
    businessProfileId: "profile_1",
    title: "New Austin food safety inspection requirements",
    description: "City of Austin updated food handler certification requirements. All permits issued before 2025 must be renewed.",
    affectedRules: ["TX_FOOD_PERMIT", "AUSTIN_COO"],
    actionRequired: "Schedule a re-inspection with Austin Public Health before March 2027.",
    isRead: true,
    publishedAt: new Date("2026-10-05"),
    businessProfile: { name: "Austin Eats LLC" },
  },
];

const auditLogs: any[] = [];
const reminders: any[] = [];

// ─── Helper ───────────────────────────────────────────────────────────────────

function matches(item: any, where: any): boolean {
  if (!where) return true;
  for (const [k, v] of Object.entries(where)) {
    if (k === "AND") { if (!(v as any[]).every((w) => matches(item, w))) return false; continue; }
    if (k === "OR")  { if (!(v as any[]).some((w)  => matches(item, w))) return false; continue; }
    if (k === "NOT") { if (matches(item, v)) return false; continue; }
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      const ops = v as any;
      if ("in"       in ops && !ops.in.includes(item[k]))                           return false;
      if ("notIn"    in ops &&  ops.notIn.includes(item[k]))                        return false;
      if ("contains" in ops && !String(item[k] ?? "").includes(ops.contains))       return false;
      if ("gte"      in ops && !(item[k] >= ops.gte))                               return false;
      if ("lte"      in ops && !(item[k] <= ops.lte))                               return false;
      if ("lt"       in ops && !(item[k] <  ops.lt))                                return false;
      if ("gt"       in ops && !(item[k] >  ops.gt))                                return false;
      if ("not"      in ops && item[k] === ops.not)                                 return false;
      // Prisma array operators (PostgreSQL-only in real Prisma)
      if ("has"      in ops && !Array.isArray(item[k]))                             return false;
      if ("has"      in ops &&  Array.isArray(item[k]) && !item[k].includes(ops.has)) return false;
      if ("isEmpty"  in ops && ops.isEmpty && Array.isArray(item[k]) && item[k].length !== 0) return false;
      if ("isEmpty"  in ops && !ops.isEmpty && Array.isArray(item[k]) && item[k].length === 0) return false;
      if ("hasSome"  in ops && Array.isArray(item[k]) && !ops.hasSome.some((x: any) => item[k].includes(x))) return false;
      if ("hasEvery" in ops && Array.isArray(item[k]) && !ops.hasEvery.every((x: any) => item[k].includes(x))) return false;
    } else {
      if (item[k] !== v) return false;
    }
  }
  return true;
}

function applySelect(item: any, select: any): any {
  if (!select) return item;
  const out: any = {};
  for (const k of Object.keys(select)) {
    if (select[k] === true) out[k] = item[k];
    else if (typeof select[k] === "object") out[k] = item[k]; // nested — keep as-is for demo
  }
  return out;
}

function applyInclude(item: any, include: any): any {
  if (!include) return item;
  const out = { ...item };
  for (const [k, v] of Object.entries(include)) {
    if (k === "rule")            out.rule = complianceRules.find((r) => r.id === item.ruleId) ?? null;
    if (k === "documents")       out.documents = documents.filter((d) => d.checklistItemId === item.id);
    if (k === "businessProfile") out.businessProfile = businessProfiles.find((p) => p.id === item.businessProfileId) ?? null;
    if (k === "checklistItems")  out.checklistItems = checklistItems.filter((c) => c.businessProfileId === item.id);
    if (k === "reminders")       out.reminders = reminders.filter((r) => r.checklistItemId === item.id);
    if (v && typeof v === "object" && "select" in (v as any)) {
      out[k] = applySelect(out[k], (v as any).select);
    }
  }
  return out;
}

function makeTable<T extends { id: string }>(store: T[]) {
  return {
    findUnique({ where, select }: any) {
      const item = store.find((x) => matches(x, where));
      return Promise.resolve(item ? applySelect(item, select) : null);
    },
    findUniqueOrThrow({ where, select, include }: any) {
      const item = store.find((x) => matches(x, where));
      if (!item) return Promise.reject(new Error("Record not found"));
      return Promise.resolve(applySelect(applyInclude(item, include), select));
    },
    findFirst({ where, select, include }: any = {}) {
      const item = store.find((x) => matches(x, where));
      if (!item) return Promise.resolve(null);
      return Promise.resolve(applySelect(applyInclude(item, include), select));
    },
    findMany({ where, select, include, orderBy, take, skip }: any = {}) {
      let result = store.filter((x) => matches(x, where));
      if (orderBy) {
        const entry = Array.isArray(orderBy) ? orderBy[0] : orderBy;
        const topKey = Object.keys(entry)[0];
        const topVal = Object.values(entry)[0];
        // relation sort: { rule: { penaltyAmount: "desc" } }
        if (typeof topVal === "object" && !["asc","desc"].includes(topVal as unknown as string)) {
          const relField = Object.keys(topVal as any)[0];
          const relDir   = Object.values(topVal as any)[0] as string;
          result = result.sort((a: any, b: any) => {
            const av = a[topKey]?.[relField] ?? 0;
            const bv = b[topKey]?.[relField] ?? 0;
            return relDir === "desc" ? (av < bv ? 1 : -1) : (av > bv ? 1 : -1);
          });
        } else {
          const field = topKey;
          const dir   = topVal as string;
          result = result.sort((a: any, b: any) =>
            dir === "desc" ? (a[field] < b[field] ? 1 : -1) : (a[field] > b[field] ? 1 : -1)
          );
        }
      }
      if (skip) result = result.slice(skip);
      if (take) result = result.slice(0, take);
      result = result.map((x) => applySelect(applyInclude(x, include), select));
      return Promise.resolve(result);
    },
    create({ data, select }: any) {
      const item = { id: `${Date.now()}_${Math.random().toString(36).slice(2)}`, createdAt: new Date(), updatedAt: new Date(), ...data };
      store.push(item as T);
      return Promise.resolve(applySelect(item, select));
    },
    update({ where, data, select }: any) {
      const idx = store.findIndex((x) => matches(x, where));
      if (idx === -1) throw new Error("Record not found");
      store[idx] = { ...store[idx], ...data, updatedAt: new Date() };
      return Promise.resolve(applySelect(store[idx], select));
    },
    updateMany({ where, data }: any) {
      let count = 0;
      store.forEach((x, i) => { if (matches(x, where)) { store[i] = { ...x, ...data }; count++; } });
      return Promise.resolve({ count });
    },
    delete({ where }: any) {
      const idx = store.findIndex((x) => matches(x, where));
      if (idx !== -1) store.splice(idx, 1);
      return Promise.resolve({});
    },
    deleteMany({ where }: any = {}) {
      const before = store.length;
      const keep = store.filter((x) => !matches(x, where));
      store.splice(0, store.length, ...keep);
      return Promise.resolve({ count: before - store.length });
    },
    count({ where }: any = {}) {
      return Promise.resolve(store.filter((x) => matches(x, where)).length);
    },
  };
}

// ─── Mock Prisma client ───────────────────────────────────────────────────────

const mockPrisma = {
  user:              makeTable(users),
  account:           makeTable([] as any[]),
  session:           makeTable([] as any[]),
  verificationToken: makeTable([] as any[]),
  businessProfile:   makeTable(businessProfiles),
  complianceRule:    makeTable(complianceRules),
  checklistItem:     makeTable(checklistItems),
  document:          makeTable(documents),
  documentAccessLog: makeTable([] as any[]),
  reminder:          makeTable(reminders),
  ruleChangeAlert:   makeTable(ruleChangeAlerts),
  auditLog:          makeTable(auditLogs),
  $disconnect:       () => Promise.resolve(),
  $connect:          () => Promise.resolve(),
  $transaction:      async (fns: any[]) => Promise.all(fns.map((f: any) => (typeof f === "function" ? f(mockPrisma) : f))),
};

export const prisma = mockPrisma as unknown as import("@prisma/client").PrismaClient;
