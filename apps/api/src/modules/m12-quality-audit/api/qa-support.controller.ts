import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { QaSupportService } from "../application/qa-support.service.js";

@ApiTags("support-qa-break-glass")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class QaSupportController {
  constructor(@Inject(QaSupportService) private readonly service: QaSupportService) {}

  @Post("support/tickets")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Create SLA-tracked support ticket or confidential clinical appeal" })
  createTicket(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.createTicket(actor, body);
  }

  @Get("support/tickets")
  @ApiOperation({ summary: "List permitted support tickets (OPS_SUPPORT excluded from confidential appeals)" })
  listTickets(@CurrentActor() actor: SessionActor) {
    return this.service.listTickets(actor);
  }

  @Get("support/tickets/:id")
  @ApiOperation({ summary: "Read single support ticket (anti-enum / blocks OPS_SUPPORT on confidential appeals)" })
  getTicket(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.getTicket(actor, id);
  }

  @Patch("support/tickets/:id")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Update or resolve a permitted support ticket" })
  updateTicket(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.updateTicket(actor, id, body);
  }

  @Post("qa/incidents")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Open a QA incident / CAPA record (FR-054)" })
  createIncident(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.createIncident(actor, body);
  }

  @Get("qa/incidents")
  @ApiOperation({ summary: "List QA incidents & CAPAs in active tenant" })
  listIncidents(@CurrentActor() actor: SessionActor) {
    return this.service.listIncidents(actor);
  }

  @Patch("qa/incidents/:id/close")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Verify and close CAPA (Verifier != Owner SoD + evidence required)" })
  closeIncident(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.closeIncident(actor, id, body);
  }

  @Post("ops/break-glass/requests")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Submit dual-approval Break-Glass access request (FR-055)" })
  requestBreakGlass(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.requestBreakGlass(actor, body);
  }

  @Get("qa/break-glass/requests")
  @ApiOperation({ summary: "List Break-Glass requests awaiting QA approval" })
  listBreakGlass(@CurrentActor() actor: SessionActor) {
    return this.service.listBreakGlass(actor);
  }

  @Post("qa/break-glass/:id/decision")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Approve/reject Break-Glass request (Checker != Requester SoD)" })
  decideBreakGlass(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.decideBreakGlass(actor, id, body);
  }
}
