import { Body, Controller, Get, Inject, Param, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { CommsService } from "../application/comms.service.js";

@ApiTags("communications")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class CommsController {
  constructor(@Inject(CommsService) private readonly service: CommsService) {}

  @Get("notifications")
  @ApiOperation({ summary: "List authenticated user's privacy-safe notifications" })
  listOwn(@CurrentActor() actor: SessionActor) {
    return this.service.listOwn(actor);
  }

  @Patch("notifications/:id/read")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Mark own notification as read" })
  markRead(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.markRead(actor, id);
  }

  @Put("notifications/preferences")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Update optional notification channel preferences (security/legal locked ON)" })
  updatePreferences(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.updatePreferences(actor, body);
  }

  @Post("ops/comms/dispatch")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Sandbox privacy-safe notification dispatch (blocks clinical/PHI text)" })
  dispatch(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.dispatch(actor, body);
  }

  @Get("ops/comms/dlq")
  @ApiOperation({ summary: "List failed/DLQ notifications in active tenant" })
  listDlq(@CurrentActor() actor: SessionActor) {
    return this.service.listDlq(actor);
  }

  @Post("ops/comms/dlq/:id/retry")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Retry a DLQ notification within bounded retry budget" })
  retryDlq(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.retryDlq(actor, id);
  }
}
