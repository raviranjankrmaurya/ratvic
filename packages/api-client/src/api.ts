import type {
  AgentView, AnalyticsSummary, ApprovalView, AuditEntryView, AuthResponse, Campaign, CampaignStats,
  CompanyRecord, ContactRecord, CropSelection, CrmTask, Deal, DocumentView, EmailContact, ExceptionView,
  InvoiceView, Lead, MediaAsset, MediaCapabilities, MediaKind, MemberView, OrganisationView, PageResponse,
  Proposal, Role, SessionUser, ToleranceView, ActivityRecord,
} from "@ratvic/types";
import { ApiError, createHttp, tokenStore } from "./http";

export interface RatvicApi {
  /* auth */
  login(email: string, password: string): Promise<AuthResponse>;
  me(): Promise<SessionUser>;
  logout(): void;

  /* reconciliation */
  listInvoices(params: { page?: number; size?: number; status?: string }): Promise<PageResponse<InvoiceView>>;
  getInvoice(id: string): Promise<InvoiceView>;
  rematchInvoice(id: string): Promise<InvoiceView>;
  listExceptions(params: { page?: number; size?: number; status?: string }): Promise<PageResponse<ExceptionView>>;
  resolveException(id: string, resolution: "RESOLVE" | "DISMISS", note: string): Promise<void>;
  listApprovals(params: { page?: number; size?: number; status?: string }): Promise<PageResponse<ApprovalView>>;
  decideApproval(id: string, decision: "APPROVE" | "REJECT", comment?: string): Promise<ApprovalView>;
  getTolerances(): Promise<ToleranceView>;
  updateTolerances(input: Omit<ToleranceView, "version">): Promise<ToleranceView>;

  /* documents */
  listDocuments(params: { page?: number; size?: number }): Promise<PageResponse<DocumentView>>;
  uploadDocument(file: File, kind: DocumentView["kind"]): Promise<DocumentView>;

  /* agents */
  listAgents(): Promise<AgentView[]>;
  setAgentState(id: string, enabled: boolean, reason?: string): Promise<AgentView>;
  runAgent(id: string, input: string): Promise<{ runId: string; status: string; output: string; latencyMs: number }>;

  /* analytics + audit */
  analyticsSummary(): Promise<AnalyticsSummary>;
  listAuditLogs(params: { page?: number; size?: number; action?: string }): Promise<PageResponse<AuditEntryView>>;

  /* organisation */
  getOrganisation(): Promise<OrganisationView>;
  listMembers(): Promise<MemberView[]>;
  inviteMember(email: string, fullName: string, role: Role): Promise<MemberView>;
  changeMemberRole(id: string, role: Role): Promise<MemberView>;
  removeMember(id: string): Promise<void>;

  /* crm */
  listLeads(params: { page?: number; size?: number; status?: string }): Promise<PageResponse<Lead>>;
  createLead(input: Record<string, unknown>): Promise<Lead>;
  updateLeadStatus(id: string, status: string): Promise<Lead>;
  listContacts(params: { page?: number; size?: number }): Promise<PageResponse<ContactRecord>>;
  createContact(input: Record<string, unknown>): Promise<ContactRecord>;
  listCompanies(params: { page?: number; size?: number }): Promise<PageResponse<CompanyRecord>>;
  createCompany(input: Record<string, unknown>): Promise<CompanyRecord>;
  listDeals(params: { page?: number; size?: number }): Promise<PageResponse<Deal>>;
  createDeal(input: Record<string, unknown>): Promise<Deal>;
  moveDeal(id: string, stage: string): Promise<Deal>;
  pipeline(): Promise<{ byStage: Record<string, number>; openValue: number; weightedValue: number }>;
  listTasks(params: { page?: number; size?: number }): Promise<PageResponse<CrmTask>>;
  createTask(input: Record<string, unknown>): Promise<CrmTask>;
  completeTask(id: string): Promise<CrmTask>;
  listActivities(params: { page?: number; size?: number }): Promise<PageResponse<ActivityRecord>>;
  logActivity(input: Record<string, unknown>): Promise<ActivityRecord>;
  listProposals(dealId?: string): Promise<Proposal[]>;
  createProposal(input: Record<string, unknown>): Promise<Proposal>;
  setProposalStatus(id: string, status: string): Promise<Proposal>;

  /* media library */
  mediaCapabilities(): Promise<MediaCapabilities>;
  listMedia(params: { page?: number; size?: number; kind?: MediaKind; q?: string }): Promise<PageResponse<MediaAsset>>;
  getMedia(id: string): Promise<MediaAsset>;
  uploadMedia(input: { file: File; kind: MediaKind; title?: string; altText?: string; folder?: string; crop?: CropSelection }): Promise<MediaAsset>;
  replaceMedia(input: { id: string; file: File; crop?: CropSelection }): Promise<MediaAsset>;
  updateMedia(id: string, input: { title?: string; altText?: string; folder?: string }): Promise<MediaAsset>;
  deleteMedia(id: string): Promise<void>;
  presignMedia(id: string, format?: string, width?: number): Promise<{ url: string; expiresAt: string; cacheControl: string }>;

  /* campaigns */
  listCampaigns(params: { page?: number; size?: number }): Promise<PageResponse<Campaign>>;
  createCampaign(input: Record<string, unknown>): Promise<Campaign>;
  scheduleCampaign(id: string, scheduledAt: string): Promise<Campaign>;
  sendCampaign(id: string): Promise<Record<string, unknown>>;
  campaignStats(id: string): Promise<CampaignStats>;
  listEmailContacts(params: { page?: number; size?: number }): Promise<PageResponse<EmailContact>>;
  upsertEmailContact(input: { email: string; fullName?: string; consent: boolean; tags?: string }): Promise<EmailContact>;
  unsubscribeEmail(email: string): Promise<void>;
}

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:8080";
const http = createHttp(BASE);

const qs = (params: Record<string, unknown>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
    .join("&");

/** Real client. Every method maps to one documented REST endpoint. */
export const httpApi: RatvicApi = {
  async login(email, password) {
    const res = await http.request<AuthResponse>("/api/v1/auth/login", { method: "POST", body: { email, password } });
    tokenStore.set(res.accessToken);
    return res;
  },
  me: () => http.request<SessionUser>("/api/v1/auth/me"),
  logout: () => tokenStore.clear(),

  listInvoices: (p) => http.request(`/api/v1/invoices?${qs(p)}`),
  getInvoice: (id) => http.request(`/api/v1/invoices/${id}`),
  rematchInvoice: (id) => http.request(`/api/v1/invoices/${id}/rematch`, { method: "POST" }),
  listExceptions: (p) => http.request(`/api/v1/exceptions?${qs(p)}`),
  resolveException: (id, resolution, note) =>
    http.request(`/api/v1/exceptions/${id}/resolution`, { method: "POST", body: { resolution, note } }),
  listApprovals: (p) => http.request(`/api/v1/approvals?${qs(p)}`),
  decideApproval: (id, decision, comment) =>
    http.request(`/api/v1/approvals/${id}/decision`, { method: "POST", body: { decision, comment } }),
  getTolerances: () => http.request("/api/v1/reconciliation/settings"),
  updateTolerances: (input) => http.request("/api/v1/reconciliation/settings", { method: "PUT", body: input }),

  listDocuments: (p) => http.request(`/api/v1/documents?${qs(p)}`),
  uploadDocument: (file, kind) => {
    const form = new FormData();
    form.append("file", file);
    return http.request(`/api/v1/documents?kind=${kind}`, { method: "POST", formData: form });
  },

  listAgents: () => http.request("/api/v1/agents"),
  setAgentState: (id, enabled, reason) =>
    http.request(`/api/v1/agents/${id}/state`, { method: "PATCH", body: { enabled, reason } }),
  runAgent: (id, input) => http.request(`/api/v1/agents/${id}/runs`, { method: "POST", body: { input } }),

  analyticsSummary: () => http.request("/api/v1/analytics/summary"),
  listAuditLogs: (p) => http.request(`/api/v1/audit-logs?${qs(p)}`),

  getOrganisation: () => http.request("/api/v1/organisation"),
  listMembers: () => http.request("/api/v1/organisation/members"),
  inviteMember: (email, fullName, role) =>
    http.request("/api/v1/organisation/members", { method: "POST", body: { email, fullName, role } }),
  changeMemberRole: (id, role) =>
    http.request(`/api/v1/organisation/members/${id}/role`, { method: "PATCH", body: { role } }),
  removeMember: (id) => http.request(`/api/v1/organisation/members/${id}`, { method: "DELETE" }),

  listLeads: (p) => http.request(`/api/v1/crm/leads?${qs(p)}`),
  createLead: (input) => http.request("/api/v1/crm/leads", { method: "POST", body: input }),
  updateLeadStatus: (id, status) => http.request(`/api/v1/crm/leads/${id}/status`, { method: "PATCH", body: { status } }),
  listContacts: (p) => http.request(`/api/v1/crm/contacts?${qs(p)}`),
  createContact: (input) => http.request("/api/v1/crm/contacts", { method: "POST", body: input }),
  listCompanies: (p) => http.request(`/api/v1/crm/companies?${qs(p)}`),
  createCompany: (input) => http.request("/api/v1/crm/companies", { method: "POST", body: input }),
  listDeals: (p) => http.request(`/api/v1/crm/deals?${qs(p)}`),
  createDeal: (input) => http.request("/api/v1/crm/deals", { method: "POST", body: input }),
  moveDeal: (id, stage) => http.request(`/api/v1/crm/deals/${id}/stage`, { method: "PATCH", body: { stage } }),
  pipeline: () => http.request("/api/v1/crm/pipeline"),
  listTasks: (p) => http.request(`/api/v1/crm/tasks?${qs(p)}`),
  createTask: (input) => http.request("/api/v1/crm/tasks", { method: "POST", body: input }),
  completeTask: (id) => http.request(`/api/v1/crm/tasks/${id}/complete`, { method: "PATCH" }),
  listActivities: (p) => http.request(`/api/v1/crm/activities?${qs(p)}`),
  logActivity: (input) => http.request("/api/v1/crm/activities", { method: "POST", body: input }),
  listProposals: async (dealId) => http.request(`/api/v1/crm/proposals?dealId=${dealId ?? ""}`),
  createProposal: (input) => http.request("/api/v1/crm/proposals", { method: "POST", body: input }),
  setProposalStatus: (id, status) => http.request(`/api/v1/crm/proposals/${id}/status`, { method: "PATCH", body: { status } }),

  mediaCapabilities: () => http.request("/api/v1/media/capabilities"),
  listMedia: (p) => http.request(`/api/v1/media?${qs(p)}`),
  getMedia: (id) => http.request(`/api/v1/media/${id}`),
  uploadMedia: ({ file, kind, title, altText, folder, crop }) => {
    const form = new FormData();
    form.append("file", file);
    const params = new URLSearchParams({ kind });
    if (title) params.set("title", title);
    if (altText) params.set("altText", altText);
    if (folder) params.set("folder", folder);
    if (crop) {
      params.set("cropX", String(crop.x));
      params.set("cropY", String(crop.y));
      params.set("cropWidth", String(crop.width));
      params.set("cropHeight", String(crop.height));
    }
    return http.request(`/api/v1/media?${params.toString()}`, { method: "POST", formData: form });
  },
  replaceMedia: ({ id, file, crop }) => {
    const form = new FormData();
    form.append("file", file);
    const params = new URLSearchParams();
    if (crop) {
      params.set("cropX", String(crop.x));
      params.set("cropY", String(crop.y));
      params.set("cropWidth", String(crop.width));
      params.set("cropHeight", String(crop.height));
    }
    return http.request(`/api/v1/media/${id}/content?${params.toString()}`, { method: "PUT", formData: form });
  },
  updateMedia: (id, input) => http.request(`/api/v1/media/${id}`, { method: "PATCH", body: input }),
  deleteMedia: (id) => http.request(`/api/v1/media/${id}`, { method: "DELETE" }),
  presignMedia: (id, format, width) =>
    http.request(`/api/v1/media/${id}/presign`, { method: "POST", body: { format, width } }),

  listCampaigns: (p) => http.request(`/api/v1/campaigns?${qs(p)}`),
  createCampaign: (input) => http.request("/api/v1/campaigns", { method: "POST", body: input }),
  scheduleCampaign: (id, scheduledAt) => http.request(`/api/v1/campaigns/${id}/schedule`, { method: "POST", body: { scheduledAt } }),
  sendCampaign: (id) => http.request(`/api/v1/campaigns/${id}/send`, { method: "POST" }),
  campaignStats: (id) => http.request(`/api/v1/campaigns/${id}/stats`),
  listEmailContacts: (p) => http.request(`/api/v1/campaigns/contacts?${qs(p)}`),
  upsertEmailContact: (input) => http.request("/api/v1/campaigns/contacts", { method: "POST", body: input }),
  unsubscribeEmail: (email) => http.request("/api/v1/campaigns/unsubscribe", { method: "POST", body: { email } }),
};

export { ApiError, tokenStore };
