import { Controller, Get, Inject, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiQuery, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { AuditService } from "../application/audit.service.js";

@ApiTags("qa-audit")
@Controller("api/v1/qa/audit-logs")
@UseGuards(AuthGuard)
export class AuditController {
  constructor(@Inject(AuditService) private readonly auditService: AuditService) {}

  @Get()
  @ApiOperation({ summary: "Cursor-paginated read-only append-only audit log explorer (max 100)" })
  @ApiQuery({ name: "cursor", required: false })
  @ApiQuery({ name: "limit", required: false, example: 50 })
  @ApiQuery({ name: "correlationId", required: false })
  async listAuditLogs(
    @CurrentActor() actor: SessionActor,
    @Query("limit") limit?: string,
    @Query("cursor") cursor?: string,
    @Query("correlationId") correlationId?: string
  ) {
    return this.auditService.listAuditLogs(actor, { limit, cursor, correlationId });
  }
}
