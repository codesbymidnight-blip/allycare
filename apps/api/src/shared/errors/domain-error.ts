import type { ErrorCode, ProblemDetailItem, ProblemDetailsEnvelope } from "@ap-care/shared";
import { ERROR_CODES, utcNowIso } from "@ap-care/shared";
import { getCorrelationId } from "../observability/correlation.js";

export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly title: string;
  readonly retryable: boolean;
  readonly details?: readonly ProblemDetailItem[];

  constructor(params: {
    code: ErrorCode;
    status: number;
    title: string;
    message: string;
    retryable?: boolean;
    details?: readonly ProblemDetailItem[];
  }) {
    super(params.message);
    this.name = "DomainError";
    this.code = params.code;
    this.status = params.status;
    this.title = params.title;
    this.retryable = params.retryable ?? false;
    if (params.details) {
      this.details = params.details;
    }
  }
}

export function buildProblemEnvelope(
  err: DomainError | { status: number; code: ErrorCode; title: string; message: string; retryable?: boolean; details?: readonly ProblemDetailItem[] },
  correlationId: string = getCorrelationId()
): ProblemDetailsEnvelope {
  const base: ProblemDetailsEnvelope = {
    type: `https://docs.apcare.invalid/errors/${err.code}`,
    title: err.title,
    status: err.status,
    code: err.code,
    message: err.message,
    correlationId,
    timestamp: utcNowIso(),
    retryable: err.retryable ?? false,
    ...(err.details ? { details: err.details } : {})
  };
  return base;
}

export function notFoundAntiEnumError(): DomainError {
  return new DomainError({
    code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND,
    status: 404,
    title: "Resource Not Found",
    message: "The requested resource could not be found."
  });
}

export function forbiddenError(code: ErrorCode = ERROR_CODES.ERR_ACCESS_DENIED, message = "You do not have permission to perform this action."): DomainError {
  return new DomainError({
    code,
    status: 403,
    title: "Access Denied",
    message
  });
}

export function internalSafeError(): ProblemDetailsEnvelope {
  return buildProblemEnvelope({
    status: 500,
    code: ERROR_CODES.ERR_INTERNAL_ERROR,
    title: "Internal Server Error",
    message: "An unexpected error occurred. Please reference the correlationId when contacting support.",
    retryable: true
  });
}
