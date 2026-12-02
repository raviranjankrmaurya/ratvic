/**
 * Public (unauthenticated) API client for the marketing site.
 * Endpoints are served by the RATVIC API (Spring Boot) at /api/v1/public/*.
 * Nothing here fakes a success: a failed request surfaces as an error state.
 */
import type { ConsultationInput, ContactInput } from "@ratvic/validation";

const BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "https://api.ratvic.com";

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  constructor(message: string, status: number, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function post<T>(path: string, body: unknown, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${BASE}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      let message = "We could not submit your request. Please try again.";
      let fieldErrors: Record<string, string> | undefined;
      try {
        const payload = (await res.json()) as { message?: string; errors?: Record<string, string> };
        message = payload.message ?? message;
        fieldErrors = payload.errors;
      } catch {
        /* non-JSON error body */
      }
      throw new ApiError(message, res.status, fieldErrors);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The request timed out. Please check your connection and try again.", 0);
    }
    throw new ApiError("We could not reach the server. Please try again in a moment.", 0);
  } finally {
    window.clearTimeout(timer);
  }
}

export const publicApi = {
  submitEnquiry: (input: ContactInput) => post<{ id: string; receivedAt: string }>("/api/v1/public/enquiries", input),
  requestConsultation: (input: ConsultationInput) => post<{ id: string; reference: string }>("/api/v1/public/consultations", input),
  subscribe: (email: string, consent: boolean) => post<{ status: string }>("/api/v1/public/subscriptions", { email, consent }),
};
