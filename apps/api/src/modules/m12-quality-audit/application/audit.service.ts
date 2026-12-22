import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, isValidUuid } from "@ap-care/shared";
import { DomainError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { AuditRepository, decodeAuditCursor } from "../infrastructure/audit.repository.js";

@Injectable()
export class AuditService {
  constructor(
    @Inject(AuditRepository) private readonly auditRepo: AuditRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async listAuditLogs(
    actor: SessionActor,
    query: { readonly limit?: string | undefined; readonly cursor?: string | undefined; readonly correlationId?: string | undefined }
  ) {
    // Authenticate & authorize (including MFA!) BEFORE validating query params (F-07c).
    this.policy.assertCan(actor, "audit_log:read");

    let limit = 50;
    if (query.limit !== undefined) {
      const parsed = Number(query.limit);
      if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
        throw new DomainError({
          code: ERROR_CODES.ERR_VALIDATION_FAILED,
          status: 400,
          title: "Invalid Pagination Limit",
          message: "limit must be an integer between 1 and 100."
        });
      }
      limit = parsed;
    }

    let cursor = null;
    if (query.cursor !== undefined && query.cursor.length > 0) {
      cursor = decodeAuditCursor(query.cursor);
      if (!cursor) {
        throw new DomainError({
          code: ERROR_CODES.ERR_VALIDATION_FAILED,
          status: 400,
          title: "Invalid Cursor",
          message: "cursor is malformed."
        });
      }
    }

    if (query.correlationId !== undefined && !isValidUuid(query.correlationId)) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Correlation ID",
        message: "correlationId must be a valid UUID."
      });
    }

    return this.auditRepo.listAuditEvents(actor, {
      limit,
      cursor,
      correlationId: query.correlationId
    });
  }
}
