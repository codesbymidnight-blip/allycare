/**
 * Canonical error codes & RFC 9457 Problem Details envelope (API_ERROR_STANDARDS.md / DAT-005).
 */
export const ERROR_CODES = {
  ERR_VALIDATION_FAILED: "ERR_VALIDATION_FAILED",
  ERR_AUTH_INVALID_CREDENTIALS: "ERR_AUTH_INVALID_CREDENTIALS",
  ERR_AUTH_ACCOUNT_LOCKED: "ERR_AUTH_ACCOUNT_LOCKED",
  ERR_AUTH_SESSION_REVOKED: "ERR_AUTH_SESSION_REVOKED",
  ERR_MFA_REQUIRED: "ERR_MFA_REQUIRED",
  ERR_MFA_INVALID_CODE: "ERR_MFA_INVALID_CODE",
  ERR_ACCESS_DENIED: "ERR_ACCESS_DENIED",
  ERR_PURPOSE_REQUIRED: "ERR_PURPOSE_REQUIRED",
  ERR_TENANT_SUSPENDED: "ERR_TENANT_SUSPENDED",
  ERR_TENANT_MISMATCH: "ERR_TENANT_MISMATCH",
  ERR_RESOURCE_NOT_FOUND: "ERR_RESOURCE_NOT_FOUND",
  ERR_CONCURRENCY_STALE: "ERR_CONCURRENCY_STALE",
  ERR_IDEMPOTENCY_CONFLICT: "ERR_IDEMPOTENCY_CONFLICT",
  ERR_SUPPRESSION_FLOOR_INVALID: "ERR_SUPPRESSION_FLOOR_INVALID",
  ERR_SELF_GRANT_FORBIDDEN: "ERR_SELF_GRANT_FORBIDDEN",
  ERR_OUTBOX_PII_FORBIDDEN: "ERR_OUTBOX_PII_FORBIDDEN",
  ERR_INTERNAL_ERROR: "ERR_INTERNAL_ERROR"
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ProblemDetailItem {
  readonly field: string;
  readonly rule: string;
  readonly message: string;
}

export interface ProblemDetailsEnvelope {
  readonly type: string;
  readonly title: string;
  readonly status: number;
  readonly code: ErrorCode;
  readonly message: string;
  readonly correlationId: string;
  readonly timestamp: string;
  readonly retryable: boolean;
  readonly details?: readonly ProblemDetailItem[];
}
