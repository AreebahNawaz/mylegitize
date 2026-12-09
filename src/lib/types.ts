/**
 * JSON shapes returned by the API routes and consumed by the client.
 * Dates arrive as ISO strings.
 */

import type {
  BusinessType,
  ChecklistStatus,
  JurisdictionLevel,
  LegalStructure,
} from "@/lib/constants";

export interface RuleDTO {
  id: string;
  name: string;
  shortName: string;
  description: string;
  whyNeeded: string;
  penalty: string;
  penaltyAmount: number | null;
  estimatedCost: string | null;
  officialPortal: string | null;
  issuingAuthority: string | null;
  jurisdictionLevel: JurisdictionLevel;
  renewalPeriodDays: number | null;
  lastVerified: string;
}

export interface DocumentSummaryDTO {
  id: string;
  name: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  expiryDate: string | null;
  issuedDate: string | null;
  issuingAuthority: string | null;
  documentNumber: string | null;
  tags: string[];
  uploadedAt: string;
  checklistItemId: string | null;
  isSample: boolean;
}

export interface ChecklistItemDTO {
  id: string;
  status: ChecklistStatus;
  notes: string | null;
  updatedAt: string;
  rule: RuleDTO;
  /** Most recently uploaded document first. */
  documents: DocumentSummaryDTO[];
}

export interface ProfileDTO {
  id: string;
  name: string;
  businessType: BusinessType;
  legalStructure: LegalStructure;
  city: string;
  state: string;
  county: string | null;
  employeeCount: number;
  activities: string[];
  createdAt: string;
}

export interface ProfileStatsDTO {
  total: number;
  compliant: number;
  expiring: number;
  attention: number;
  healthScore: number;
  fineRisk: number;
  nextExpiry: { name: string; date: string } | null;
  documents: number;
}

export interface ProfileWithStatsDTO extends ProfileDTO {
  stats?: ProfileStatsDTO;
}

export interface ChecklistResponse {
  profile: ProfileDTO;
  items: ChecklistItemDTO[];
  healthScore: number;
  fineRisk: number;
}

export interface AlertDTO {
  id: string;
  businessProfileId: string;
  title: string;
  description: string;
  affectedRules: string[];
  actionRequired: string;
  isRead: boolean;
  publishedAt: string;
  businessProfile: { name: string } | null;
}
