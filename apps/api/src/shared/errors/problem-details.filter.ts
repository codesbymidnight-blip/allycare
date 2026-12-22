import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import type { FastifyReply } from "fastify";
import type { Logger } from "pino";
import { DomainError, buildProblemEnvelope, internalSafeError } from "./domain-error.js";
import { createRedactedLogger } from "../observability/logger.js";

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
      // Never leak stack traces, SQL errors, or raw exception messages to clients!
      // Log redacted internal diagnostics with correlationId server-side (F-08).
      envelope = internalSafeError();
      const errObj = exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(
        {
          correlationId: envelope.correlationId,
          errName: errObj.name,
          errMessage: errObj.message
        },
        "Unhandled server exception"
      );
    }

    reply.header("content-type", "application/problem+json").status(envelope.status).send(envelope);
  }
}
