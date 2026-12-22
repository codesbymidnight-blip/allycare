import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import type { FastifyReply } from "fastify";
import type { Logger } from "pino";
import { DomainError, buildProblemEnvelope, internalSafeError } from "./domain-error.js";
import { createRedactedLogger } from "../observability/logger.js";

function findPgErrorCode(exception: unknown): string | null {
  let cursor: unknown = exception;
  for (let i = 0; i < 5 && cursor; i++) {
    if (typeof cursor === "object" && cursor !== null) {
      const rec = cursor as { code?: unknown; cause?: unknown };
      if (typeof rec.code === "string" && /^[0-9A-Z]{5}$/.test(rec.code)) {
        return rec.code;
      }
      cursor = rec.cause;
    } else {
      break;
    }
  }
  return null;
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger ?? createRedactedLogger();
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    let envelope;

    if (exception instanceof DomainError) {
      envelope = buildProblemEnvelope(exception);
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      envelope = buildProblemEnvelope({
        status,
        code:
          status === 404
            ? ERROR_CODES.ERR_RESOURCE_NOT_FOUND
            : status === 403
              ? ERROR_CODES.ERR_ACCESS_DENIED
              : status === 401
                ? ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS
                : ERROR_CODES.ERR_VALIDATION_FAILED,
        title: status === 404 ? "Resource Not Found" : "Request Error",
        message: status >= 500 ? "An unexpected error occurred." : exception.message
      });
    } else {
      const pgCode = findPgErrorCode(exception);
      if (pgCode === "23505") {
        envelope = buildProblemEnvelope({
          status: 409,
          code: ERROR_CODES.ERR_CONCURRENCY_STALE,
          title: "Resource Conflict",
          message: "A record with the same unique identifier already exists.",
          retryable: false
        });
      } else {
        // Never leak stack traces, SQL errors, or raw exception messages to clients!
        // Log redacted internal diagnostics with correlationId server-side (F-08).
        envelope = internalSafeError();
        const errObj = exception instanceof Error ? exception : new Error(String(exception));
        this.logger.error(
          {
            correlationId: envelope.correlationId,
            errName: errObj.name,
            errMessage: errObj.message,
            pgCode
          },
          "Unhandled server exception"
        );
      }
    }

    reply.header("content-type", "application/problem+json").status(envelope.status).send(envelope);
  }
}
