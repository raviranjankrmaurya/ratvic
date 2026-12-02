/**
 * Domain types shared by the customer app, console and CRM. These mirror the
 * Spring Boot DTOs; the API is the source of truth and this file is kept in step
 * with the OpenAPI document.
 */

export type Role = "OWNER" | "ADMIN" | "APPROVER" | "ANALYST" | "VIEWER";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  organisationId: string;
  organisationName: string;
}

export interface AuthResponse {
  accessToken: string;
  expiresInSeconds: number;
  user: SessionUser;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
}

export type DocumentStatus = "OPEN" | "MATCHED" | "EXCEPTION" | "APPROVED" | "REJECTED" | "PAID";
export type MatchOutcome = "MATCHED" | "EXCEPTION" | "REVIEW";
export type ExceptionStatus = "OPEN" | "IN_REVIEW" | "RESOLVED" | "DISMISSED";
export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";

export interface MatchView {
  id: string;
  outcome: MatchOutcome;
  reasonCodes: string[];
  invoiceTotal: number;
  expectedTotal: number;
  variance: number;
  summary: string;
  ruleVersion: string;
  evaluatedAt: string;
}

export interface InvoiceView {
  id: string;
  reference: string;
  vendorName: string;
  poReference: string;
  statedTotal: number;
  status: DocumentStatus;
  extractionConfidence: number;
  receivedAt: string;
  match: MatchView | null;
}

export interface ExceptionView {
  id: string;
  invoiceId: string;
  invoiceReference: string;
  reasonCode: string;
  detail: string;
  amountAtRisk: number;
  status: ExceptionStatus;
  createdAt: string;
  resolvedAt: string | null;
}

export interface ApprovalView {
  id: string;
  invoiceId: string;
  invoiceReference: string;
  amount: number;
  status: ApprovalStatus;
  secondApproverRequired: boolean;
  decidedBy: string | null;
  decidedAt: string | null;
  createdAt: string;
}

export interface ToleranceView {
  priceTolerancePct: number;
  quantityToleranceUnits: number;
  requireReceipt: boolean;
  amountTolerance: number;
  minConfidence: number;
  secondApproverAbove: number;
  version: number;
}

export interface DocumentView {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  kind: "INVOICE" | "PURCHASE_ORDER" | "GOODS_RECEIPT" | "BILL_OF_LADING" | "PACKING_LIST" | "CONTRACT" | "OTHER";
  uploadedAt: string;
  downloadPath: string;
}

export interface AgentView {
  id: string;
  name: string;
  purpose: string;
  model: string;
  allowedTools: string[];
  confidenceThreshold: number;
  enabled: boolean;
  ownerUserId: string;
  disabledReason: string | null;
}

export interface AuditEntryView {
  id: string;
  at: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  detail: string;
}

export interface AnalyticsSummary {
  invoicesByStatus: Record<string, number>;
  openExceptions: number;
  pendingApprovals: number;
  auditEvents: number;
  generatedAt: string;
  note: string;
}

export interface MemberView {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: Role;
  status: "ACTIVE" | "INVITED" | "DISABLED";
  you: boolean;
}

export interface OrganisationView {
  id: string;
  name: string;
  slug: string;
  planCode: string;
  status: string;
}

/* CRM ---------------------------------------------------------------------- */

export type LeadStatus = "NEW" | "QUALIFYING" | "QUALIFIED" | "DISQUALIFIED" | "CONVERTED";
export type LeadSource = "INBOUND" | "OUTBOUND" | "REFERRAL" | "EVENT" | "WEBSITE";
export type DealStage = "DISCOVERY" | "QUALIFICATION" | "PROPOSAL" | "NEGOTIATION" | "WON" | "LOST";

export interface Lead {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string | null;
  source: LeadSource;
  status: LeadStatus;
  estimatedValue: number;
  notes: string | null;
  createdAt: string;
}

export interface ContactRecord {
  id: string;
  companyId: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  role: string | null;
  consentMarketing: boolean;
  createdAt: string;
}

export interface CompanyRecord {
  id: string;
  name: string;
  domain: string | null;
  industry: string | null;
  employeeCount: number | null;
  country: string;
  notes: string | null;
  createdAt: string;
}

export interface Deal {
  id: string;
  title: string;
  companyId: string | null;
  value: number;
  stage: DealStage;
  probability: number;
  expectedClose: string | null;
  ownerUserId: string | null;
  createdAt: string;
}

export interface CrmTask {
  id: string;
  title: string;
  dueAt: string | null;
  completed: boolean;
  assigneeUserId: string | null;
  relatedDealId: string | null;
}

export interface ActivityRecord {
  id: string;
  type: "NOTE" | "CALL" | "EMAIL" | "MEETING" | "DEMO" | "PROPOSAL_SENT";
  summary: string;
  occurredAt: string;
}

export interface Proposal {
  id: string;
  dealId: string;
  title: string;
  amount: number;
  status: "DRAFT" | "SENT" | "ACCEPTED" | "DECLINED" | "EXPIRED";
  sentAt: string | null;
  decidedAt: string | null;
}

/* Campaigns ---------------------------------------------------------------- */

export interface EmailContact {
  id: string;
  email: string;
  fullName: string | null;
  consent: boolean;
  consentAt: string | null;
  consentSource: string | null;
  status: "ACTIVE" | "UNSUBSCRIBED" | "BOUNCED" | "COMPLAINED";
  tags: string | null;
}

export interface Campaign {
  id: string;
  name: string;
  subject: string;
  preheader: string | null;
  segmentId: string;
  templateId: string;
  status: "DRAFT" | "SCHEDULED" | "SENDING" | "SENT" | "PAUSED" | "FAILED";
  scheduledAt: string | null;
  sentAt: string | null;
  sentCount: number;
  failedCount: number;
  skippedCount: number;
}

export interface CampaignStats {
  campaignId: string;
  status: string;
  total: number;
  sent: number;
  deliveryRate: number;
  byStatus: Record<string, number>;
}

/* Media library ------------------------------------------------------------- */

export type MediaKind = "BANNER" | "PRODUCT" | "PROFILE" | "THUMBNAIL" | "SLICE" | "GENERIC";

export interface MediaVariant {
  format: "WEBP" | "AVIF" | "JPEG" | "PNG";
  width: number;
  height: number;
  sizeBytes: number;
  objectKey: string;
  url: string;
  thumbnail: boolean;
}

export interface MediaAsset {
  id: string;
  kind: MediaKind;
  title: string;
  altText: string;
  folder: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  checksum: string;
  status: "ACTIVE" | "DELETED";
  version: number;
  ownerUserId: string | null;
  createdAt: string;
  updatedAt: string;
  publicUrl: string;
  variants: MediaVariant[];
}

export interface MediaCapabilities {
  readableFormats: string[];
  writableFormats: string[];
  maxUploadBytes: number;
  widths: number[];
  storageProvider: string;
}

export interface CropSelection {
  x: number;
  y: number;
  width: number;
  height: number;
}
