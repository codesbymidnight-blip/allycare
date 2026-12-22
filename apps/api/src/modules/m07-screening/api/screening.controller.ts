import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ScreeningService } from "../application/screening.service.js";

@ApiTags("screening")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class ScreeningController {
  constructor(@Inject(ScreeningService) private readonly service: ScreeningService) {}

  @Post("lab/orders")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Open screening order from booked/attended appointment (FR-029)" })
  createOrder(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.createOrder(actor, body);
  }

  @Get("screening-orders/:id")
  @ApiOperation({ summary: "Read screening order with role-shaped non-clinical projection (FR-029)" })
  getOrder(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.getOrder(actor, id);
  }

  @Post("lab/orders/:id/check-in")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Verify student ID and issue pseudonymised SP-* specimen code (FR-030)" })
  checkIn(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.checkInOrder(actor, id, body);
  }

  @Patch("lab/specimens/:id/collection")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Record specimen collected or rejected with fee-waived recollection (FR-031)" })
  recordCollection(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.recordCollection(actor, id, body);
  }

  @Post("lab/specimens/:id/custody-events")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Append immutable chain-of-custody handoff event (FR-032)" })
  appendCustody(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.appendCustodyEvent(actor, id, body);
  }

  @Get("lab/referrals")
  @ApiOperation({ summary: "List incoming confirmatory referrals for assigned lab (FR-033)" })
  listReferrals(@CurrentActor() actor: SessionActor) {
    return this.service.listReferrals(actor);
  }
}
