import { createHttp, tokenStore, ApiError } from "@ratvic/api-client";

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "http://localhost:8080";
const http = createHttp(BASE);

/**
 * Console-only endpoints. They are grouped here rather than in the shared client
 * because only the administration console is allowed to call them, and every one of
 * them requires the OWNER role on the server.
 */
export interface AdminOverview {
  organisations: number;
  auditEvents: number;
  openEnquiries: number;
  generatedAt: string;
}

export interface OrganisationRow {
  id: string;
  name: string;
  slug: string;
  planCode: string;
  status: string;
  members: number;
}

export interface ProductRow {
  code: string;
  name: string;
  status: string;
  description: string;
}

export interface EnquiryRow {
  id: string;
  kind: string;
  name: string;
  email: string;
  company: string;
  interest: string;
  createdAt: string;
  status: string;
}

const isMock = (import.meta.env.VITE_DATA_MODE as string | undefined) === "mock";

export const adminApi = {
  overview: (): Promise<AdminOverview> =>
    isMock
      ? Promise.resolve({ organisations: 3, auditEvents: 128, openEnquiries: 7, generatedAt: new Date().toISOString() })
      : http.request("/api/v1/admin/overview"),

  organisations: (): Promise<{ items: OrganisationRow[]; total: number; page: number; totalPages: number }> =>
    isMock
      ? Promise.resolve({
          items: [
            { id: "org-1", name: "Northwind Components (demo)", slug: "northwind-components", planCode: "GROWTH", status: "ACTIVE", members: 4 },
            { id: "org-2", name: "Deccan Fabricators (demo)", slug: "deccan-fabricators", planCode: "SCALE", status: "ACTIVE", members: 9 },
            { id: "org-3", name: "Sunrise Exports (demo)", slug: "sunrise-exports", planCode: "TRIAL", status: "TRIAL", members: 2 },
          ],
          total: 3,
          page: 0,
          totalPages: 1,
        })
      : http.request("/api/v1/admin/organisations?page=0&size=20"),

  products: (): Promise<ProductRow[]> =>
    isMock
      ? Promise.resolve([
          { code: "RECONCILIATION", name: "Invoice & PO reconciliation", status: "GENERAL_AVAILABILITY", description: "Deterministic three-way match with AI-assisted extraction and human approval." },
          { code: "DOCUMENT_INTELLIGENCE", name: "Document intelligence", status: "GENERAL_AVAILABILITY", description: "Typed extraction with per-field confidence and provenance." },
          { code: "AGENT_GOVERNANCE", name: "Agent governance", status: "GENERAL_AVAILABILITY", description: "Tool allowlists, evaluation runs, audit and emergency disable." },
          { code: "CAMPAIGNS", name: "Email campaigns", status: "BETA", description: "Consent-aware campaign delivery with suppression and retry handling." },
          { code: "CRM", name: "CRM", status: "INTERNAL", description: "Leads, deals, proposals and activity for the RATVIC commercial team." },
        ])
      : http.request("/api/v1/admin/products"),

  enquiries: (): Promise<{ items: EnquiryRow[]; total: number; page: number; totalPages: number }> =>
    isMock
      ? Promise.resolve({
          items: [
            { id: "enq-1", kind: "CONSULTATION", name: "Meera Nair", email: "meera@example.com", company: "Deccan Fabricators", interest: "invoice-reconciliation", createdAt: new Date().toISOString(), status: "NEW" },
            { id: "enq-2", kind: "ENQUIRY", name: "Arjun Patel", email: "arjun@example.com", company: "Sunrise Exports", interest: "documents", createdAt: new Date().toISOString(), status: "NEW" },
          ],
          total: 2,
          page: 0,
          totalPages: 1,
        })
      : http.request("/api/v1/admin/enquiries?page=0&size=20"),

  /** Sign-in reuses the same auth endpoint as every other surface. */
  login: async (email: string, password: string) => {
    if (isMock) {
      if (!email.includes("@") || password.length < 8) throw new ApiError("Email or password is incorrect", 401);
      tokenStore.set("demo-console-token");
      return;
    }
    const response = await http.request<{ accessToken: string }>("/api/v1/auth/login", { method: "POST", body: { email, password } });
    tokenStore.set(response.accessToken);
  },
};
