/**
 * Typed CSRF- and cookie-authenticated HTTP client for the AP Care REST API (`/api/v1/*`).
 *
 * Security invariants:
 * - Always sends `credentials: "include"` so httpOnly session cookies work cross-origin in dev.
 * - Automatically attaches `X-CSRF-Token` read from `ap_care_csrf` on mutating requests.
 * - Never trusts client-supplied `tenant_id` or `role` — all authz/RLS stays server-side.
 * - Parses RFC 9457 Problem Details envelopes into calm, user-safe `ApiError` instances.
 */

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:3001";

export const CSRF_COOKIE_NAME = "ap_care_csrf";

export const WORKSPACE_HOME_BY_ROLE: Readonly<Record<string, string>> = {
  STUDENT: "/student/home",
  LAB_RECEPTION: "/lab/dashboard",
  LAB_SCIENTIST_MLS: "/lab/dashboard",
  LAB_DIRECTOR_AUTH: "/lab/dashboard",
  UNI_PROG_ADMIN: "/institution/dashboard",
  UNI_FINANCE_OBSERVER: "/institution/dashboard",
  UNI_CLINICAL_AUTH_VIEWER: "/institution/dashboard",
  OPS_SUPPORT: "/ops/dashboard",
  OPS_ONBOARDING: "/ops/dashboard",
  OPS_FINANCE: "/ops/dashboard",
  OPS_SUPER_ADMIN: "/ops/dashboard",
  QA_AUDITOR: "/qa/dashboard",
  QA_VERIFIER: "/qa/dashboard"
};

export interface ProblemDetailsLike {
  readonly code?: string;
  readonly title?: string;
  readonly detail?: string;
  readonly message?: string;
  readonly correlationId?: string;
  readonly instance?: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;
  readonly detail: string;
  readonly correlationId?: string;

  constructor(params: {
    readonly status: number;
    readonly code: string;
    readonly title: string;
    readonly detail: string;
    readonly correlationId?: string;
  }) {
    super(params.detail || params.title || `Request failed (HTTP ${params.status})`);
    this.name = "ApiError";
    this.status = params.status;
    this.code = params.code;
    this.title = params.title;
    this.detail = params.detail;
    this.correlationId = params.correlationId;
  }
}

export function readCookie(name: string): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
}

export function createIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface ApiRequestOptions {
  readonly method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  readonly body?: unknown;
  readonly headers?: Readonly<Record<string, string>>;
  readonly idempotencyKey?: string;
  readonly signal?: AbortSignal;
}

function defaultMessageForStatus(status: number): string {
  if (status === 401) return "Sign in is required to load live data. Showing synthetic preview where permitted.";
  if (status === 403) return "Your active role does not have permission for this action.";
  if (status === 404) return "The requested record was not found within your authorised scope.";
  if (status === 409) return "This record changed or already exists. Refresh and try again.";
  if (status === 429) return "Too many requests right now. Please wait briefly and retry.";
  if (status >= 500) return "The service encountered an unexpected issue. Please try again later.";
  return `Unable to complete the request (HTTP ${status}).`;
}

function normalizePath(path: string): string {
  return path.startsWith("/") ? path : `/${path}`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = options.method ?? "GET";
  const isMutating = method !== "GET";
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers ?? {})
  };

  if (isMutating) {
    const csrf = readCookie(CSRF_COOKIE_NAME);
    if (csrf && !headers["X-CSRF-Token"]) {
      headers["X-CSRF-Token"] = csrf;
    }
    if (options.idempotencyKey && !headers["Idempotency-Key"]) {
      headers["Idempotency-Key"] = options.idempotencyKey;
    }
    if (options.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${normalizePath(path)}`, {
      method,
      credentials: "include",
      headers,
      body: isMutating && options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: "ERR_NETWORK_UNAVAILABLE",
      title: "Network Unavailable",
      detail: "Unable to reach the AP Care API service. Verify the server is running and retry."
    });
  }

  if (!response.ok) {
    const raw = (await response.json().catch(() => null)) as ProblemDetailsLike | null;
    const fallback = defaultMessageForStatus(response.status);
    const detail = raw?.detail ?? raw?.message ?? fallback;
    throw new ApiError({
      status: response.status,
      code: raw?.code ?? `ERR_HTTP_${response.status}`,
      title: raw?.title ?? "Request Error",
      detail,
      correlationId: raw?.correlationId ?? response.headers.get("x-correlation-id") ?? undefined
    });
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function apiGet<T>(path: string, options?: Omit<ApiRequestOptions, "method" | "body">): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "GET" });
}

export function apiPost<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "POST", body });
}

export function apiPatch<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "PATCH", body });
}

export function apiPut<T>(
  path: string,
  body?: unknown,
  options?: Omit<ApiRequestOptions, "method" | "body">
): Promise<T> {
  return apiRequest<T>(path, { ...options, method: "PUT", body });
}

export function formatApiError(err: unknown): { readonly message: string; readonly correlationId?: string } {
  if (err instanceof ApiError) {
    return { message: err.detail, correlationId: err.correlationId };
  }
  return { message: "Unable to complete this request right now. Please try again." };
}
