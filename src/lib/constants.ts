/**
 * Shared domain constants — safe to import from both server and client code.
 *
 * These mirror the enums in prisma/schema.prisma. They are defined here as
 * plain values so the app never needs a generated Prisma client at runtime
 * (the app runs on the in-memory demo database in src/lib/prisma.ts).
 */

export const BUSINESS_TYPES = [
  "RESTAURANT",
  "RETAIL",
  "SERVICES",
  "MANUFACTURING",
  "IMPORT_EXPORT",
  "ECOMMERCE",
  "CONSTRUCTION",
  "HEALTHCARE",
  "EDUCATION",
  "NONPROFIT",
  "OTHER",
] as const;
export type BusinessType = (typeof BUSINESS_TYPES)[number];

export const LEGAL_STRUCTURES = [
  "SOLE_PROPRIETORSHIP",
  "PARTNERSHIP",
  "LLC",
  "S_CORP",
  "C_CORP",
  "NONPROFIT_CORP",
  "OTHER",
] as const;
export type LegalStructure = (typeof LEGAL_STRUCTURES)[number];

export const CHECKLIST_STATUSES = [
  "MISSING",
  "PENDING",
  "COMPLIANT",
  "EXPIRING_SOON",
  "EXPIRED",
  "NOT_REQUIRED",
] as const;
export type ChecklistStatus = (typeof CHECKLIST_STATUSES)[number];

export const JURISDICTION_LEVELS = ["FEDERAL", "STATE", "COUNTY", "CITY"] as const;
export type JurisdictionLevel = (typeof JURISDICTION_LEVELS)[number];

/** Days before expiry at which a license counts as "expiring soon". */
export const EXPIRING_SOON_DAYS = 30;

/** Days before expiry at which reminder e-mails are scheduled. */
export const REMINDER_DAYS = [60, 30, 7] as const;

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  RESTAURANT: "Restaurant / Food",
  RETAIL: "Retail",
  SERVICES: "Professional Services",
  MANUFACTURING: "Manufacturing",
  IMPORT_EXPORT: "Import / Export",
  ECOMMERCE: "E-commerce",
  CONSTRUCTION: "Construction",
  HEALTHCARE: "Healthcare",
  EDUCATION: "Education",
  NONPROFIT: "Nonprofit",
  OTHER: "Other",
};

export const LEGAL_STRUCTURE_LABELS: Record<LegalStructure, string> = {
  SOLE_PROPRIETORSHIP: "Sole Proprietorship",
  PARTNERSHIP: "Partnership",
  LLC: "LLC",
  S_CORP: "S-Corp",
  C_CORP: "C-Corp",
  NONPROFIT_CORP: "Nonprofit Corp",
  OTHER: "Other",
};

export const STATUS_LABELS: Record<ChecklistStatus, string> = {
  COMPLIANT: "Compliant",
  EXPIRING_SOON: "Expiring soon",
  EXPIRED: "Expired",
  MISSING: "Missing",
  PENDING: "In progress",
  NOT_REQUIRED: "Not required",
};

export const JURISDICTION_LABELS: Record<JurisdictionLevel, string> = {
  FEDERAL: "Federal",
  STATE: "State",
  COUNTY: "County",
  CITY: "City",
};

export const ACTIVITIES: { value: string; label: string }[] = [
  { value: "food_service", label: "Food service / preparation" },
  { value: "alcohol", label: "Sells or serves alcohol" },
  { value: "retail_sales", label: "Retail / in-person sales" },
  { value: "online_sales", label: "Online / e-commerce sales" },
  { value: "healthcare", label: "Medical / healthcare services" },
  { value: "childcare", label: "Childcare / education services" },
  { value: "construction", label: "Construction / contracting" },
  { value: "import_export", label: "Import or export goods" },
  { value: "firearms", label: "Firearms or ammunition" },
  { value: "transportation", label: "Transportation / logistics" },
  { value: "agriculture", label: "Agriculture / farming" },
  { value: "real_estate", label: "Real estate services" },
];

export const US_STATES: { code: string; name: string }[] = [
  { code: "AL", name: "Alabama" }, { code: "AK", name: "Alaska" },
  { code: "AZ", name: "Arizona" }, { code: "AR", name: "Arkansas" },
  { code: "CA", name: "California" }, { code: "CO", name: "Colorado" },
  { code: "CT", name: "Connecticut" }, { code: "DE", name: "Delaware" },
  { code: "DC", name: "District of Columbia" }, { code: "FL", name: "Florida" },
  { code: "GA", name: "Georgia" }, { code: "HI", name: "Hawaii" },
  { code: "ID", name: "Idaho" }, { code: "IL", name: "Illinois" },
  { code: "IN", name: "Indiana" }, { code: "IA", name: "Iowa" },
  { code: "KS", name: "Kansas" }, { code: "KY", name: "Kentucky" },
  { code: "LA", name: "Louisiana" }, { code: "ME", name: "Maine" },
  { code: "MD", name: "Maryland" }, { code: "MA", name: "Massachusetts" },
  { code: "MI", name: "Michigan" }, { code: "MN", name: "Minnesota" },
  { code: "MS", name: "Mississippi" }, { code: "MO", name: "Missouri" },
  { code: "MT", name: "Montana" }, { code: "NE", name: "Nebraska" },
  { code: "NV", name: "Nevada" }, { code: "NH", name: "New Hampshire" },
  { code: "NJ", name: "New Jersey" }, { code: "NM", name: "New Mexico" },
  { code: "NY", name: "New York" }, { code: "NC", name: "North Carolina" },
  { code: "ND", name: "North Dakota" }, { code: "OH", name: "Ohio" },
  { code: "OK", name: "Oklahoma" }, { code: "OR", name: "Oregon" },
  { code: "PA", name: "Pennsylvania" }, { code: "RI", name: "Rhode Island" },
  { code: "SC", name: "South Carolina" }, { code: "SD", name: "South Dakota" },
  { code: "TN", name: "Tennessee" }, { code: "TX", name: "Texas" },
  { code: "UT", name: "Utah" }, { code: "VT", name: "Vermont" },
  { code: "VA", name: "Virginia" }, { code: "WA", name: "Washington" },
  { code: "WV", name: "West Virginia" }, { code: "WI", name: "Wisconsin" },
  { code: "WY", name: "Wyoming" },
];

export const US_STATE_CODES = US_STATES.map((s) => s.code);

/** MIME types accepted by the document vault (validated on the server). */
export const VAULT_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/tiff",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const VAULT_MAX_BYTES = 20 * 1024 * 1024; // 20 MB plaintext

export function isBusinessType(v: unknown): v is BusinessType {
  return typeof v === "string" && (BUSINESS_TYPES as readonly string[]).includes(v);
}

export function isLegalStructure(v: unknown): v is LegalStructure {
  return typeof v === "string" && (LEGAL_STRUCTURES as readonly string[]).includes(v);
}
