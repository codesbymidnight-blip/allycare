import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { ERROR_CODES } from "@ap-care/shared";
import { DomainError } from "../../../shared/errors/domain-error.js";

@ApiTags("qa-audit")
@Controller("api/v1/qa/audit-logs")
export class AuditController {
  @Get()
  @ApiOperation({ summary: "Cursor-paginated read-only append-only audit log explorer (max 100)" })
  @ApiQuery({ name: "cursor", required: false })
  @ApiQuery({ name: "limit", required: false, example: 50 })
  @ApiQuery({ name: "correlationId", required: false })
  listAuditLogs(@Query("limit") rawLimit?: string) {
    if (rawLimit !== undefined) {
      const limit = Number(rawLimit);
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw new DomainError({
          code: ERROR_CODES.ERR_VALIDATION_FAILED,
          status: 400,
          title: "Invalid Pagination Limit",
          message: "limit must be an integer between 1 and 100."
        });
      }
    }
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated QA_AUDITOR or OPS_SUPER_ADMIN session with MFA required."
    });
  }
}
