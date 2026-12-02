import type {
  AgentView, AnalyticsSummary, ApprovalView, AuditEntryView, AuthResponse, Campaign, CampaignStats, CompanyRecord,
  ContactRecord, CrmTask, Deal, DocumentView, EmailContact, ExceptionView, InvoiceView, Lead,
  MediaAsset, MediaCapabilities, MediaKind, MemberView, OrganisationView, PageResponse, Proposal, Role, SessionUser,
  ToleranceView, ActivityRecord,
} from "@ratvic/types";
import type { RatvicApi } from "./api";
import { ApiError } from "./http";

/**
 * In-memory demonstration adapter.
 *
 * It exists so the three applications can be explored without a running Spring Boot
 * API. It is selected only when VITE_DATA_MODE=mock, it is never the default, and
 * every screen labels the mode. It also enforces roles, so permission-denied states
 * are visible rather than theoretical.
 */

const latency = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));
const uid = () => crypto.randomUUID();
const iso = (daysAgo = 0) => new Date(Date.now() - daysAgo * 86_400_000).toISOString();

/**
 * Demonstration-only role override: set `sessionStorage["ratvic.mock.role"]` to an
 * OWNER/ADMIN/APPROVER/ANALYST/VIEWER value to walk the permission-denied states without a
 * backend. Ignored entirely in `api` mode.
 */
const demoRole = (() => {
  try {
    return (sessionStorage.getItem("ratvic.mock.role") as Role | null) ?? null;
  } catch {
    return null;
  }
})();

const SESSION: SessionUser = {
  id: "u-1",
  email: "ops.lead@northwind-demo.example",
  fullName: "Aparna Rao",
  role: demoRole ?? "APPROVER",
  organisationId: "org-1",
  organisationName: "Northwind Components (demo)",
};

const vendors = ["Meridian Components", "Northline Logistics", "Kavach Industrial", "Orbit Packaging", "Sentinel Metals"];

const invoices: InvoiceView[] = Array.from({ length: 24 }).map((_, i) => {
  const total = 40_000 + i * 23_450;
  const outcome = i % 7 === 3 ? "EXCEPTION" : i % 11 === 5 ? "REVIEW" : "MATCHED";
  return {
    id: `inv-${i + 1}`,
    reference: `INV-${88200 + i}`,
    vendorName: vendors[i % vendors.length],
    poReference: `PO-${24100 + i}`,
    statedTotal: total,
    status: outcome === "MATCHED" ? (i % 4 === 0 ? "APPROVED" : "MATCHED") : "EXCEPTION",
    extractionConfidence: 0.82 + ((i % 5) * 0.03),
    receivedAt: iso(i),
    match: {
      id: `mr-${i + 1}`,
      outcome: outcome as "MATCHED" | "EXCEPTION" | "REVIEW",
      reasonCodes: outcome === "EXCEPTION" ? (i % 2 === 0 ? ["QUANTITY_VARIANCE"] : ["PRICE_VARIANCE", "LOW_EXTRACTION_CONFIDENCE"]) : [],
      invoiceTotal: total,
      expectedTotal: outcome === "EXCEPTION" ? total - 2400 : total,
      variance: outcome === "EXCEPTION" ? 2400 : 0,
      summary: outcome === "EXCEPTION" ? "1 reason code(s) raised; variance 2400.00." : "All lines matched within tolerance. Variance 0.00.",
      ruleVersion: "8f3ac19d2b7e4c60",
      evaluatedAt: iso(i),
    },
  };
});

const exceptions: ExceptionView[] = invoices
  .filter((i) => i.match?.outcome !== "MATCHED")
  .flatMap((i, index) =>
    (i.match?.reasonCodes ?? []).map((code, j) => ({
      id: `ex-${index}-${j}`,
      invoiceId: i.id,
      invoiceReference: i.reference,
      reasonCode: code,
      detail:
        code === "QUANTITY_VARIANCE"
          ? "Billed quantity differs from the received quantity beyond tolerance"
          : code === "PRICE_VARIANCE"
            ? "Unit price differs from the purchase order beyond tolerance"
            : "One or more fields were extracted below the confidence threshold",
      amountAtRisk: i.match?.variance ?? 0,
      status: "OPEN" as const,
      createdAt: i.receivedAt,
      resolvedAt: null,
    })),
  );

const approvals: ApprovalView[] = invoices
  .filter((i) => i.match?.outcome !== "EXCEPTION")
  .slice(0, 8)
  .map((i, index) => ({
    id: `ap-${index + 1}`,
    invoiceId: i.id,
    invoiceReference: i.reference,
    amount: i.statedTotal,
    status: index < 5 ? "PENDING" : "APPROVED",
    secondApproverRequired: i.statedTotal > 500_000,
    decidedBy: index < 5 ? null : "u-2",
    decidedAt: index < 5 ? null : iso(index),
    createdAt: i.receivedAt,
  }));

let tolerances: ToleranceView = {
  priceTolerancePct: 0.5,
  quantityToleranceUnits: 0,
  requireReceipt: true,
  amountTolerance: 1,
  minConfidence: 0.75,
  secondApproverAbove: 500_000,
  version: 4,
};

const documents: DocumentView[] = invoices.slice(0, 6).map((i, index) => ({
  id: `doc-${index + 1}`,
  fileName: `${i.reference.toLowerCase()}-${i.vendorName.split(" ")[0].toLowerCase()}.pdf`,
  contentType: "application/pdf",
  sizeBytes: 180_000 + index * 42_000,
  kind: "INVOICE",
  uploadedAt: i.receivedAt,
  downloadPath: `/api/v1/documents/doc-${index + 1}/content`,
}));

let agents: AgentView[] = [
  {
    id: "ag-1",
    name: "Invoice field extractor",
    purpose: "Extract header fields and line items from vendor invoices into the typed schema.",
    model: "gpt-4o-mini",
    allowedTools: ["documents.read", "extraction.write"],
    confidenceThreshold: 0.85,
    enabled: true,
    ownerUserId: "u-1",
    disabledReason: null,
  },
  {
    id: "ag-2",
    name: "Exception summariser",
    purpose: "Draft a plain-language explanation of why a match failed, for the reviewer.",
    model: "gpt-4o-mini",
    allowedTools: ["recon.read"],
    confidenceThreshold: 0.7,
    enabled: true,
    ownerUserId: "u-1",
    disabledReason: null,
  },
  {
    id: "ag-3",
    name: "Vendor email drafter",
    purpose: "Draft a correction request to the vendor. Never sends without human approval.",
    model: "gpt-4o-mini",
    allowedTools: ["recon.read", "email.draft"],
    confidenceThreshold: 0.8,
    enabled: false,
    ownerUserId: "u-2",
    disabledReason: "Paused during vendor master review",
  },
];

const auditLogs: AuditEntryView[] = Array.from({ length: 40 }).map((_, i) => ({
  id: `aud-${i + 1}`,
  at: iso(i / 3),
  actorEmail: i % 3 === 0 ? "ops.lead@northwind-demo.example" : "finance.admin@northwind-demo.example",
  action: ["invoice.reconciled", "approval.approved", "document.uploaded", "tolerance.updated", "agent.run"][i % 5],
  entityType: ["invoice", "approval", "document", "tolerance_settings", "agent"][i % 5],
  entityId: `ent-${i + 1}`,
  detail: "Recorded by the demonstration adapter",
}));

const members: MemberView[] = [
  { id: "m-1", userId: "u-1", email: SESSION.email, fullName: SESSION.fullName, role: "APPROVER", status: "ACTIVE", you: true },
  { id: "m-2", userId: "u-2", email: "finance.admin@northwind-demo.example", fullName: "Rohit Menon", role: "ADMIN", status: "ACTIVE", you: false },
  { id: "m-3", userId: "u-3", email: "analyst@northwind-demo.example", fullName: "Sneha Iyer", role: "ANALYST", status: "ACTIVE", you: false },
  { id: "m-4", userId: "u-4", email: "auditor@northwind-demo.example", fullName: "Vikram Shah", role: "VIEWER", status: "INVITED", you: false },
];

const organisation: OrganisationView = {
  id: SESSION.organisationId,
  name: SESSION.organisationName,
  slug: "northwind-components",
  planCode: "GROWTH",
  status: "ACTIVE",
};

/* CRM ---------------------------------------------------------------------- */

let leads: Lead[] = Array.from({ length: 12 }).map((_, i) => ({
  id: `lead-${i + 1}`,
  companyName: ["Deccan Fabricators", "Sunrise Exports", "Kalpana Logistics", "Orion Auto Parts", "Vantage Foods"][i % 5] + (i > 4 ? ` ${i}` : ""),
  contactName: ["Meera Nair", "Arjun Patel", "Farah Khan", "Sanjay Gupta", "Divya Menon"][i % 5],
  email: `contact${i + 1}@example.com`,
  phone: "+91 98xxxxxx" + (10 + i),
  source: (["INBOUND", "WEBSITE", "REFERRAL", "EVENT", "OUTBOUND"] as const)[i % 5],
  status: (["NEW", "QUALIFYING", "QUALIFIED", "DISQUALIFIED"] as const)[i % 4],
  estimatedValue: 450_000 + i * 120_000,
  notes: "Demonstration record",
  createdAt: iso(i * 2),
}));

let contacts: ContactRecord[] = Array.from({ length: 9 }).map((_, i) => ({
  id: `contact-${i + 1}`,
  companyId: `company-${(i % 4) + 1}`,
  fullName: ["Meera Nair", "Arjun Patel", "Farah Khan", "Sanjay Gupta", "Divya Menon"][i % 5],
  email: `person${i + 1}@example.com`,
  phone: "+91 90xxxxxx" + (20 + i),
  role: ["Head of Finance", "CFO", "Operations Director", "AP Manager"][i % 4],
  consentMarketing: i % 3 !== 0,
  createdAt: iso(i * 3),
}));

let companies: CompanyRecord[] = ["Deccan Fabricators", "Sunrise Exports", "Kalpana Logistics", "Orion Auto Parts"].map((name, i) => ({
  id: `company-${i + 1}`,
  name,
  domain: `${name.split(" ")[0].toLowerCase()}.example`,
  industry: ["Manufacturing", "Export", "Logistics", "Manufacturing"][i],
  employeeCount: 120 + i * 240,
  country: "India",
  notes: "Demonstration record",
  createdAt: iso(i * 7),
}));

let deals: Deal[] = Array.from({ length: 10 }).map((_, i) => ({
  id: `deal-${i + 1}`,
  title: ["Reconciliation rollout", "AP automation pilot", "Document intelligence build", "Agent governance review", "ERP integration"][i % 5] + ` — ${i + 1}`,
  companyId: `company-${(i % 4) + 1}`,
  value: 900_000 + i * 350_000,
  stage: (["DISCOVERY", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON"] as const)[i % 5],
  probability: [20, 35, 55, 75, 100][i % 5],
  expectedClose: iso(-30 - i * 5).slice(0, 10),
  ownerUserId: "u-1",
  createdAt: iso(i * 4),
}));

let tasks: CrmTask[] = Array.from({ length: 6 }).map((_, i) => ({
  id: `task-${i + 1}`,
  title: ["Send reconciliation pre-read", "Confirm document sample", "Follow up on proposal", "Schedule technical review"][i % 4] + ` (${i + 1})`,
  dueAt: iso(-1 - i),
  completed: false,
  assigneeUserId: "u-1",
  relatedDealId: `deal-${i + 1}`,
}));

let activities: ActivityRecord[] = Array.from({ length: 10 }).map((_, i) => ({
  id: `act-${i + 1}`,
  type: (["NOTE", "CALL", "EMAIL", "MEETING", "DEMO"] as const)[i % 5],
  summary: ["Discovery call notes", "Sent document checklist", "Demo of the exception workspace", "Pricing discussion"][i % 4],
  occurredAt: iso(i),
}));

let proposals: Proposal[] = Array.from({ length: 4 }).map((_, i) => ({
  id: `prop-${i + 1}`,
  dealId: `deal-${i + 1}`,
  title: `Proposal — ${deals[i].title}`,
  amount: deals[i].value,
  status: (["DRAFT", "SENT", "ACCEPTED", "DECLINED"] as const)[i % 4],
  sentAt: i === 0 ? null : iso(i * 3),
  decidedAt: i < 2 ? null : iso(i),
}));

let emailContacts: EmailContact[] = Array.from({ length: 14 }).map((_, i) => ({
  id: `ec-${i + 1}`,
  email: `audience${i + 1}@example.com`,
  fullName: ["Meera", "Arjun", "Farah", "Sanjay", "Divya"][i % 5] + ` ${i + 1}`,
  consent: i % 4 !== 0,
  consentAt: i % 4 !== 0 ? iso(i * 5) : null,
  consentSource: i % 4 !== 0 ? "website form" : null,
  status: i % 7 === 0 ? "UNSUBSCRIBED" : "ACTIVE",
  tags: ["manufacturing", "finance", "logistics"][i % 3],
}));

let campaigns: Campaign[] = [
  {
    id: "cmp-1",
    name: "November operations note",
    subject: "A shorter exception list",
    preheader: "Notes from the reconciliation build",
    segmentId: "seg-1",
    templateId: "tpl-1",
    status: "SENT",
    scheduledAt: iso(12),
    sentAt: iso(12),
    sentCount: 8,
    failedCount: 0,
    skippedCount: 3,
  },
  {
    id: "cmp-2",
    name: "Governance briefing",
    subject: "What an audit trail should contain",
    preheader: "Four controls that matter",
    segmentId: "seg-2",
    templateId: "tpl-1",
    status: "SCHEDULED",
    scheduledAt: iso(-4),
    sentAt: null,
    sentCount: 0,
    failedCount: 0,
    skippedCount: 0,
  },
];

/* Media library ------------------------------------------------------------- */

const svgImage = (label: string, from: string, to: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
       <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
         <stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/>
       </linearGradient></defs>
       <rect width="1280" height="800" fill="url(#g)"/>
       <circle cx="1010" cy="180" r="150" fill="#3DDC97" fill-opacity="0.25"/>
       <text x="72" y="700" font-family="Inter, sans-serif" font-size="52" fill="#E8EDF2">${label}</text>
     </svg>`,
  )}`;

function mockVariants(base: string, version: number) {
  return [320, 640, 1280].map((width) => ({
    format: "WEBP" as const,
    width,
    height: Math.round((width * 800) / 1280),
    sizeBytes: width * 420,
    objectKey: `media/${SESSION.organisationId}/mock/v${version}/${width}.webp`,
    url: base,
    thumbnail: false,
  })).concat([{
    format: "WEBP" as const,
    width: 160,
    height: 100,
    sizeBytes: 9_800,
    objectKey: `media/${SESSION.organisationId}/mock/v${version}/thumb.webp`,
    url: base,
    thumbnail: true,
  }]);
}

let mediaAssets: MediaAsset[] = [
  { id: "med-1", kind: "BANNER", title: "Homepage hero", altText: "Operations dashboard on a dark background", folder: "website", mimeType: "image/png", sizeBytes: 842_000, width: 1280, height: 800, checksum: "a1b2c3d4e5f6", status: "ACTIVE", version: 2, ownerUserId: SESSION.id, createdAt: iso(3), updatedAt: iso(1), publicUrl: "", variants: mockVariants(svgImage("Homepage hero", "#0B0F14", "#007A74"), 2) },
  { id: "med-2", kind: "PRODUCT", title: "Reconciliation product shot", altText: "Reconciliation workspace with an exception panel", folder: "product", mimeType: "image/png", sizeBytes: 512_400, width: 1280, height: 800, checksum: "b2c3d4e5f6a1", status: "ACTIVE", version: 1, ownerUserId: SESSION.id, createdAt: iso(5), updatedAt: iso(5), publicUrl: "", variants: mockVariants(svgImage("Product shot", "#141A20", "#0F766E"), 1) },
  { id: "med-3", kind: "PROFILE", title: "Aparna Rao", altText: "Portrait of Aparna Rao", folder: "team", mimeType: "image/jpeg", sizeBytes: 148_200, width: 1280, height: 800, checksum: "c3d4e5f6a1b2", status: "ACTIVE", version: 1, ownerUserId: "u-2", createdAt: iso(9), updatedAt: iso(9), publicUrl: "", variants: mockVariants(svgImage("Profile", "#1B232B", "#3DDC97"), 1) },
  { id: "med-4", kind: "SLICE", title: "Manufacturing banner slice", altText: "Industrial production hall", folder: "website", mimeType: "image/webp", sizeBytes: 320_800, width: 1280, height: 800, checksum: "d4e5f6a1b2c3", status: "ACTIVE", version: 1, ownerUserId: SESSION.id, createdAt: iso(14), updatedAt: iso(14), publicUrl: "", variants: mockVariants(svgImage("Banner slice", "#0B0F14", "#33414E"), 1) },
];

function paginate<T>(items: T[], page = 0, size = 10): PageResponse<T> {
  const start = page * size;
  const slice = items.slice(start, start + size);
  return {
    items: slice,
    page,
    size,
    total: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / size)),
    hasNext: start + size < items.length,
  };
}

function requireRole(minimum: Role) {
  const order: Role[] = ["OWNER", "ADMIN", "APPROVER", "ANALYST", "VIEWER"];
  if (order.indexOf(SESSION.role) > order.indexOf(minimum)) {
    throw new ApiError(`Your role (${SESSION.role}) cannot perform this action.`, 403, "forbidden");
  }
}

export function createMockApi(): RatvicApi {
  return {
    async login(email, password) {
      await latency(320);
      if (!email.includes("@") || password.length < 8) {
        throw new ApiError("Email or password is incorrect", 401, "invalid_credentials");
      }
      const res: AuthResponse = { accessToken: "demo-token", expiresInSeconds: 1800, user: SESSION };
      return res;
    },
    async me() {
      await latency(80);
      return SESSION;
    },
    logout() {},

    async listInvoices({ page = 0, size = 10, status }) {
      await latency();
      const filtered = status ? invoices.filter((i) => i.status === status) : invoices;
      return paginate(filtered, page, size);
    },
    async getInvoice(id) {
      await latency(120);
      const found = invoices.find((i) => i.id === id);
      if (!found) throw new ApiError("Invoice was not found", 404, "not_found");
      return found;
    },
    async rematchInvoice(id) {
      await latency(400);
      const found = invoices.find((i) => i.id === id);
      if (!found) throw new ApiError("Invoice was not found", 404, "not_found");
      return found;
    },
    async listExceptions({ page = 0, size = 10, status }) {
      await latency();
      const filtered = status ? exceptions.filter((e) => e.status === status) : exceptions;
      return paginate(filtered, page, size);
    },
    async resolveException(id, resolution, note) {
      await latency(260);
      requireRole("ANALYST");
      if (note.trim().length < 5) throw new ApiError("A note of at least 5 characters is required", 422, "validation_failed");
      const item = exceptions.find((e) => e.id === id);
      if (!item) throw new ApiError("Exception was not found", 404, "not_found");
      item.status = resolution === "RESOLVE" ? "RESOLVED" : "DISMISSED";
      item.resolvedAt = new Date().toISOString();
    },
    async listApprovals({ page = 0, size = 10, status }) {
      await latency();
      const filtered = status ? approvals.filter((a) => a.status === status) : approvals;
      return paginate(filtered, page, size);
    },
    async decideApproval(id, decision, comment) {
      await latency(320);
      requireRole("APPROVER");
      const approval = approvals.find((a) => a.id === id);
      if (!approval) throw new ApiError("Approval request was not found", 404, "not_found");
      if (approval.status !== "PENDING") throw new ApiError("This request has already been decided", 409, "already_decided");
      approval.status = decision === "APPROVE" ? "APPROVED" : "REJECTED";
      approval.decidedBy = SESSION.id;
      approval.decidedAt = new Date().toISOString();
      if (comment) auditLogs.unshift({
        id: uid(), at: new Date().toISOString(), actorEmail: SESSION.email,
        action: `approval.${decision.toLowerCase()}`, entityType: "approval", entityId: id, detail: comment,
      });
      return approval;
    },
    async getTolerances() {
      await latency(90);
      return tolerances;
    },
    async updateTolerances(input) {
      await latency(280);
      requireRole("ADMIN");
      tolerances = { ...input, version: tolerances.version + 1 };
      return tolerances;
    },

    async listDocuments({ page = 0, size = 10 }) {
      await latency();
      return paginate(documents, page, size);
    },
    async uploadDocument(file, kind) {
      await latency(600);
      requireRole("ANALYST");
      if (file.size > 20 * 1024 * 1024) throw new ApiError("Documents must be 20 MB or smaller", 413, "file_too_large");
      const doc: DocumentView = {
        id: uid(), fileName: file.name, contentType: file.type || "application/pdf", sizeBytes: file.size,
        kind, uploadedAt: new Date().toISOString(), downloadPath: "#",
      };
      documents.unshift(doc);
      return doc;
    },

    async listAgents() {
      await latency(110);
      return agents;
    },
    async setAgentState(id, enabled, reason) {
      await latency(240);
      requireRole("ADMIN");
      const agent = agents.find((a) => a.id === id);
      if (!agent) throw new ApiError("Agent was not found", 404, "not_found");
      agent.enabled = enabled;
      agent.disabledReason = enabled ? null : reason ?? "Disabled by administrator";
      return agent;
    },
    async runAgent(id, input) {
      await latency(700);
      const agent = agents.find((a) => a.id === id);
      if (!agent) throw new ApiError("Agent was not found", 404, "not_found");
      if (!agent.enabled) throw new ApiError(`This agent is disabled: ${agent.disabledReason}`, 409, "agent_disabled");
      if (!input.trim()) throw new ApiError("Provide some input to run the agent", 422, "validation_failed");
      return {
        runId: uid(),
        status: "SUCCEEDED",
        output: "Demonstration output: 3 fields extracted, 1 below the confidence threshold and routed to review. No financial decision was made by the agent.",
        latencyMs: 684,
      };
    },

    async analyticsSummary() {
      await latency(140);
      const summary: AnalyticsSummary = {
        invoicesByStatus: {
          OPEN: invoices.filter((i) => i.status === "OPEN").length,
          MATCHED: invoices.filter((i) => i.status === "MATCHED").length,
          EXCEPTION: invoices.filter((i) => i.status === "EXCEPTION").length,
          APPROVED: invoices.filter((i) => i.status === "APPROVED").length,
          REJECTED: 0,
          PAID: 0,
        },
        openExceptions: exceptions.filter((e) => e.status === "OPEN").length,
        pendingApprovals: approvals.filter((a) => a.status === "PENDING").length,
        auditEvents: auditLogs.length,
        generatedAt: new Date().toISOString(),
        note: "Computed from stored records for this organisation only.",
      };
      return summary;
    },
    async listAuditLogs({ page = 0, size = 15, action }) {
      await latency();
      const filtered = action ? auditLogs.filter((a) => a.action.includes(action)) : auditLogs;
      return paginate(filtered, page, size);
    },

    async getOrganisation() {
      await latency(80);
      return organisation;
    },
    async listMembers() {
      await latency(120);
      return members;
    },
    async inviteMember(email, fullName, role) {
      await latency(300);
      requireRole("ADMIN");
      if (!email.includes("@")) throw new ApiError("A valid email is required", 422, "invalid_email");
      if (members.some((m) => m.email === email)) throw new ApiError("That person is already a member", 409, "already_member");
      const member: MemberView = { id: uid(), userId: uid(), email, fullName, role, status: "INVITED", you: false };
      members.push(member);
      return member;
    },
    async changeMemberRole(id, role) {
      await latency(240);
      requireRole("ADMIN");
      const member = members.find((m) => m.id === id);
      if (!member) throw new ApiError("Membership was not found", 404, "not_found");
      if (member.you) throw new ApiError("You cannot change your own role", 403, "forbidden");
      member.role = role;
      return member;
    },
    async removeMember(id) {
      await latency(200);
      requireRole("ADMIN");
      const index = members.findIndex((m) => m.id === id);
      if (index < 0) throw new ApiError("Membership was not found", 404, "not_found");
      if (members[index].you) throw new ApiError("You cannot remove your own membership", 403, "forbidden");
      members.splice(index, 1);
    },

    async listLeads({ page = 0, size = 10, status }) {
      await latency();
      return paginate(status ? leads.filter((l) => l.status === status) : leads, page, size);
    },
    async createLead(input) {
      await latency(260);
      requireRole("ANALYST");
      if (!input.companyName || !input.contactName || !input.email) {
        throw new ApiError("Company, contact and email are required", 422, "validation_failed");
      }
      const lead: Lead = {
        id: uid(), companyName: String(input.companyName), contactName: String(input.contactName),
        email: String(input.email), phone: (input.phone as string) ?? null,
        source: (input.source as Lead["source"]) ?? "INBOUND", status: "NEW",
        estimatedValue: Number(input.estimatedValue ?? 0), notes: (input.notes as string) ?? null,
        createdAt: new Date().toISOString(),
      };
      leads.unshift(lead);
      return lead;
    },
    async updateLeadStatus(id, status) {
      await latency(200);
      const lead = leads.find((l) => l.id === id);
      if (!lead) throw new ApiError("Lead was not found", 404, "not_found");
      lead.status = status as Lead["status"];
      return lead;
    },
    async listContacts({ page = 0, size = 10 }) {
      await latency();
      return paginate(contacts, page, size);
    },
    async createContact(input) {
      await latency(240);
      requireRole("ANALYST");
      const contact: ContactRecord = {
        id: uid(), companyId: (input.companyId as string) ?? null, fullName: String(input.fullName),
        email: String(input.email), phone: (input.phone as string) ?? null, role: (input.role as string) ?? null,
        consentMarketing: Boolean(input.consentMarketing), createdAt: new Date().toISOString(),
      };
      contacts.unshift(contact);
      return contact;
    },
    async listCompanies({ page = 0, size = 10 }) {
      await latency();
      return paginate(companies, page, size);
    },
    async createCompany(input) {
      await latency(240);
      requireRole("ANALYST");
      const company: CompanyRecord = {
        id: uid(), name: String(input.name), domain: (input.domain as string) ?? null,
        industry: (input.industry as string) ?? null, employeeCount: Number(input.employeeCount ?? 0),
        country: "India", notes: (input.notes as string) ?? null, createdAt: new Date().toISOString(),
      };
      companies.unshift(company);
      return company;
    },
    async listDeals({ page = 0, size = 10 }) {
      await latency();
      return paginate(deals, page, size);
    },
    async createDeal(input) {
      await latency(260);
      requireRole("ANALYST");
      const deal: Deal = {
        id: uid(), title: String(input.title), companyId: (input.companyId as string) ?? null,
        value: Number(input.value ?? 0), stage: "DISCOVERY", probability: 20,
        expectedClose: null, ownerUserId: SESSION.id, createdAt: new Date().toISOString(),
      };
      deals.unshift(deal);
      return deal;
    },
    async moveDeal(id, stage) {
      await latency(220);
      const deal = deals.find((d) => d.id === id);
      if (!deal) throw new ApiError("Deal was not found", 404, "not_found");
      const probability: Record<string, number> = { DISCOVERY: 20, QUALIFICATION: 35, PROPOSAL: 55, NEGOTIATION: 75, WON: 100, LOST: 0 };
      deal.stage = stage as Deal["stage"];
      deal.probability = probability[stage] ?? deal.probability;
      return deal;
    },
    async pipeline() {
      await latency(180);
      const byStage: Record<string, number> = {};
      ["DISCOVERY", "QUALIFICATION", "PROPOSAL", "NEGOTIATION", "WON", "LOST"].forEach((stage) => {
        byStage[stage] = deals.filter((d) => d.stage === stage).reduce((sum, d) => sum + d.value, 0);
      });
      const openValue = deals.filter((d) => d.stage !== "LOST").reduce((s, d) => s + d.value, 0);
      const weightedValue = deals.reduce((s, d) => s + (d.value * d.probability) / 100, 0);
      return { byStage, openValue, weightedValue };
    },
    async listTasks({ page = 0, size = 10 }) {
      await latency();
      return paginate(tasks.filter((t) => !t.completed), page, size);
    },
    async createTask(input) {
      await latency(200);
      requireRole("ANALYST");
      const task: CrmTask = {
        id: uid(), title: String(input.title), dueAt: (input.dueAt as string) ?? null,
        completed: false, assigneeUserId: SESSION.id, relatedDealId: (input.relatedDealId as string) ?? null,
      };
      tasks.unshift(task);
      return task;
    },
    async completeTask(id) {
      await latency(180);
      const task = tasks.find((t) => t.id === id);
      if (!task) throw new ApiError("Task was not found", 404, "not_found");
      task.completed = true;
      return task;
    },
    async listActivities({ page = 0, size = 10 }) {
      await latency();
      return paginate(activities, page, size);
    },
    async logActivity(input) {
      await latency(200);
      const activity: ActivityRecord = {
        id: uid(), type: (input.type as ActivityRecord["type"]) ?? "NOTE",
        summary: String(input.summary), occurredAt: new Date().toISOString(),
      };
      activities.unshift(activity);
      return activity;
    },
    async listProposals() {
      await latency(160);
      return proposals;
    },
    async createProposal(input) {
      await latency(260);
      requireRole("ANALYST");
      const proposal: Proposal = {
        id: uid(), dealId: String(input.dealId), title: String(input.title),
        amount: Number(input.amount ?? 0), status: "DRAFT", sentAt: null, decidedAt: null,
      };
      proposals.unshift(proposal);
      return proposal;
    },
    async setProposalStatus(id, status) {
      await latency(200);
      const proposal = proposals.find((p) => p.id === id);
      if (!proposal) throw new ApiError("Proposal was not found", 404, "not_found");
      proposal.status = status as Proposal["status"];
      if (status === "SENT") proposal.sentAt = new Date().toISOString();
      if (status === "ACCEPTED" || status === "DECLINED") proposal.decidedAt = new Date().toISOString();
      return proposal;
    },

    async mediaCapabilities(): Promise<MediaCapabilities> {
      await latency(60);
      return {
        readableFormats: ["jpg", "png", "gif", "webp", "avif"],
        writableFormats: ["WEBP", "AVIF"],
        maxUploadBytes: 20 * 1024 * 1024,
        widths: [320, 640, 1280],
        storageProvider: "mock (Cloudflare R2 in production)",
      };
    },
    async listMedia({ page = 0, size = 24, kind, q }) {
      await latency();
      let filtered = mediaAssets;
      if (kind) filtered = filtered.filter((m) => m.kind === kind);
      if (q) filtered = filtered.filter((m) => m.title.toLowerCase().includes(q.toLowerCase()));
      return paginate(filtered, page, size);
    },
    async getMedia(id) {
      await latency(80);
      const asset = mediaAssets.find((m) => m.id === id);
      if (!asset) throw new ApiError("Media asset was not found", 404, "not_found");
      return asset;
    },
    async uploadMedia({ file, kind, title, altText, folder, crop }) {
      await latency(700);
      requireRole("ANALYST");
      if (!file.type.startsWith("image/")) throw new ApiError("Only images can be uploaded", 422, "unsupported_type");
      if (file.size > 20 * 1024 * 1024) throw new ApiError("Images must be 20 MB or smaller", 413, "file_too_large");
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new ApiError("The file could not be read", 400, "read_failed"));
        reader.readAsDataURL(file);
      });
      const asset: MediaAsset = {
        id: uid(),
        kind: kind as MediaKind,
        title: title || file.name.replace(/\.[^.]+$/, ""),
        altText: altText || title || "Uploaded image",
        folder: folder || "library",
        mimeType: file.type,
        sizeBytes: file.size,
        width: crop?.width ?? 1280,
        height: crop?.height ?? 800,
        checksum: uid().replace(/-/g, "").slice(0, 12),
        status: "ACTIVE",
        version: 1,
        ownerUserId: SESSION.id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        publicUrl: "",
        variants: mockVariants(dataUrl, 1),
      };
      mediaAssets = [asset, ...mediaAssets];
      return asset;
    },
    async replaceMedia({ id, file, crop }) {
      await latency(650);
      requireRole("ANALYST");
      const index = mediaAssets.findIndex((m) => m.id === id);
      if (index < 0) throw new ApiError("Media asset was not found", 404, "not_found");
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new ApiError("The file could not be read", 400, "read_failed"));
        reader.readAsDataURL(file);
      });
      const current = mediaAssets[index];
      const next: MediaAsset = {
        ...current,
        mimeType: file.type,
        sizeBytes: file.size,
        width: crop?.width ?? current.width,
        height: crop?.height ?? current.height,
        version: current.version + 1,
        updatedAt: new Date().toISOString(),
        variants: mockVariants(dataUrl, current.version + 1),
      };
      mediaAssets = mediaAssets.map((m, i) => (i === index ? next : m));
      return next;
    },
    async updateMedia(id, input) {
      await latency(220);
      requireRole("ANALYST");
      const index = mediaAssets.findIndex((m) => m.id === id);
      if (index < 0) throw new ApiError("Media asset was not found", 404, "not_found");
      const updated = { ...mediaAssets[index], ...input, updatedAt: new Date().toISOString() } as MediaAsset;
      mediaAssets = mediaAssets.map((m, i) => (i === index ? updated : m));
      return updated;
    },
    async deleteMedia(id) {
      await latency(300);
      requireRole("ADMIN");
      const index = mediaAssets.findIndex((m) => m.id === id);
      if (index < 0) throw new ApiError("Media asset was not found", 404, "not_found");
      mediaAssets = mediaAssets.filter((m) => m.id !== id);
    },
    async presignMedia(id, format = "WEBP", width = 640) {
      await latency(120);
      const asset = mediaAssets.find((m) => m.id === id);
      if (!asset) throw new ApiError("Media asset was not found", 404, "not_found");
      const variant = asset.variants.find((v) => v.format === format && v.width === width) ?? asset.variants[0];
      return {
        url: variant.url,
        expiresAt: new Date(Date.now() + 900_000).toISOString(),
        cacheControl: "public, max-age=31536000, immutable",
      };
    },

    async listCampaigns({ page = 0, size = 10 }) {
      await latency();
      return paginate(campaigns, page, size);
    },
    async createCampaign(input) {
      await latency(300);
      requireRole("ADMIN");
      if (!input.name || !input.subject) throw new ApiError("Name and subject are required", 422, "validation_failed");
      const campaign: Campaign = {
        id: uid(), name: String(input.name), subject: String(input.subject),
        preheader: (input.preheader as string) ?? null, segmentId: String(input.segmentId ?? "seg-1"),
        templateId: String(input.templateId ?? "tpl-1"), status: "DRAFT", scheduledAt: null, sentAt: null,
        sentCount: 0, failedCount: 0, skippedCount: 0,
      };
      campaigns.unshift(campaign);
      return campaign;
    },
    async scheduleCampaign(id, scheduledAt) {
      await latency(240);
      requireRole("ADMIN");
      const campaign = campaigns.find((c) => c.id === id);
      if (!campaign) throw new ApiError("Campaign was not found", 404, "not_found");
      campaign.scheduledAt = scheduledAt;
      campaign.status = "SCHEDULED";
      return campaign;
    },
    async sendCampaign(id) {
      await latency(900);
      requireRole("ADMIN");
      const campaign = campaigns.find((c) => c.id === id);
      if (!campaign) throw new ApiError("Campaign was not found", 404, "not_found");
      const sendable = emailContacts.filter((c) => c.consent && c.status === "ACTIVE");
      const skipped = emailContacts.length - sendable.length;
      campaign.sentCount = sendable.length;
      campaign.skippedCount = skipped;
      campaign.status = "SENT";
      campaign.sentAt = new Date().toISOString();
      return { sent: sendable.length, failed: 0, skipped, provider: "logging (demo)" };
    },
    async campaignStats(id) {
      await latency(160);
      const campaign = campaigns.find((c) => c.id === id);
      if (!campaign) throw new ApiError("Campaign was not found", 404, "not_found");
      const total = campaign.sentCount + campaign.failedCount + campaign.skippedCount;
      const stats: CampaignStats = {
        campaignId: id, status: campaign.status, total, sent: campaign.sentCount,
        deliveryRate: total === 0 ? 0 : Math.round((campaign.sentCount / total) * 10000) / 100,
        byStatus: { SENT: campaign.sentCount, FAILED: campaign.failedCount, SKIPPED_NO_CONSENT: campaign.skippedCount },
      };
      return stats;
    },
    async listEmailContacts({ page = 0, size = 10 }) {
      await latency();
      return paginate(emailContacts, page, size);
    },
    async upsertEmailContact(input) {
      await latency(240);
      requireRole("ADMIN");
      const existing = emailContacts.find((c) => c.email.toLowerCase() === input.email.toLowerCase());
      if (existing) {
        existing.fullName = input.fullName ?? existing.fullName;
        existing.consent = input.consent;
        existing.consentAt = input.consent ? new Date().toISOString() : existing.consentAt;
        return existing;
      }
      const contact: EmailContact = {
        id: uid(), email: input.email, fullName: input.fullName ?? null, consent: input.consent,
        consentAt: input.consent ? new Date().toISOString() : null,
        consentSource: input.consent ? "admin entry" : null, status: "ACTIVE", tags: input.tags ?? null,
      };
      emailContacts.unshift(contact);
      return contact;
    },
    async unsubscribeEmail(email) {
      await latency(200);
      const contact = emailContacts.find((c) => c.email.toLowerCase() === email.toLowerCase());
      if (contact) {
        contact.consent = false;
        contact.status = "UNSUBSCRIBED";
      }
    },
  };
}
