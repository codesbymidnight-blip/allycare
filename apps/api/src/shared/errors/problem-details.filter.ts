import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import type { FastifyReply } from "fastify";
import { DomainError, buildProblemEnvelope, internalSafeError } from "./domain-error.js";
import { ERROR_CODES } from "@ap-care/shared";

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const reply = host.switchToHttp().getResponse<FastifyReply>();
    let envelope;

    if (exception instanceof DomainError) {
      envelope = buildProblemEnvelope(exception);
    } else if (exception instanceof HttpException) {
      const status = exception.getStatus();
      envelope = buildProblemEnvelope({
        status,
        code: status === 404 ? ERROR_CODES.ERR_RESOURCE_NOT_FOUND : status === 403 ? ERROR_CODES.ERR_ACCESS_DENIED : status === 401 ? ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS : ERROR_CODES.ERR_VALIDATION_FAILED,
        title: status === 404 ? "Resource Not Found" : "Request Error",
        message: status >= 500 ? "An unexpected error occurred." : exception.message
      });
    } else {
      // Never leak stack traces, SQL errors, or raw exception messages to clients!
      envelope = internalSafeError();
    }

    reply.header("content-type", "application/problem+json").status(envelope.status).send(envelope);
  }
}
