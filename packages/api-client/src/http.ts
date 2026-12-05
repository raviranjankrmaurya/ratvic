import type { AuthResponse } from "@ratvic/types";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code = "error",
    public fieldErrors: Record<string, string> = {},
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const TOKEN_KEY = "ratvic.token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/**
 * Optional async token source. The Clerk bridge registers itself here so every request carries a
 * fresh session token without touching a single call site; when nothing is registered the stored
 * password-session token is used, which keeps the two sign-in paths independent.
 */
let tokenProvider: (() => Promise<string | null>) | null = null;

export function setTokenProvider(provider: (() => Promise<string | null>) | null) {
  tokenProvider = provider;
}

async function resolveToken(): Promise<string | null> {
  if (tokenProvider) {
    try {
      const token = await tokenProvider();
      if (token) return token;
    } catch {
      // A failing provider must not break the request: fall back to the stored token.
    }
  }
  return tokenStore.get();
}

export interface HttpOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  signal?: AbortSignal;
  formData?: FormData;
}

/**
 * Thin typed fetch wrapper: bearer token, uniform error envelope, no retries on
 * non-idempotent requests. Errors always become ApiError so screens can render a
 * consistent error state.
 */
export function createHttp(baseUrl: string) {
  async function request<T>(path: string, options: HttpOptions = {}): Promise<T> {
    const headers: Record<string, string> = { Accept: "application/json" };
    const token = await resolveToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (options.body !== undefined && !options.formData) headers["Content-Type"] = "application/json";

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}`, {
        method: options.method ?? "GET",
        headers,
        body: options.formData ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
        signal: options.signal,
      });
    } catch {
      throw new ApiError("Cannot reach the RATVIC API. Check your connection and try again.", 0, "network_error");
    }

    if (response.status === 204) return undefined as T;

    const text = await response.text();
    const payload = text ? (JSON.parse(text) as Record<string, unknown>) : {};

    if (!response.ok) {
      throw new ApiError(
        (payload.message as string) ?? "The request could not be completed.",
        response.status,
        (payload.code as string) ?? "error",
        (payload.errors as Record<string, string>) ?? {},
      );
    }
    return payload as T;
  }

  return { request };
}

export type Http = ReturnType<typeof createHttp>;

export const authHeader = (session: AuthResponse) => ({ Authorization: `Bearer ${session.accessToken}` });
