import { Body, Controller, Get, Headers, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ResultsService } from "../application/results.service.js";

@ApiTags("results")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class ResultsController {
  constructor(@Inject(ResultsService) private readonly service: ResultsService) {}

  @Post("lab/orders/:id/results/draft")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Draft preliminary screening result (strict taxonomy, FR-034/FR-035)" })
  draftPreliminary(
    @CurrentActor() actor: SessionActor,
    @Param("id") orderId: string,
    @Body() body: unknown
  ) {
    return this.service.draftPreliminary(actor, orderId, body);
  }

  @Post("lab/referrals/:orderId/results/draft")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Draft confirmatory GC-MS/LC-MS/MS result linked to preliminary (FR-037)" })
  draftConfirmatory(
    @CurrentActor() actor: SessionActor,
    @Param("orderId") orderId: string,
    @Body() body: unknown
  ) {
    return this.service.draftConfirmatory(actor, orderId, body);
  }

  @Post("lab/results/:id/authorise")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Credential-gated MLS single/dual-control authorisation & release (FR-036)" })
  authorise(@CurrentActor() actor: SessionActor, @Param("id") resultId: string) {
    return this.service.authoriseResult(actor, resultId);
  }

  @Post("lab/results/:id/amendments")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Append immutable v+1 result amendment preserving history (FR-038)" })
  amend(
    @CurrentActor() actor: SessionActor,
    @Param("id") resultId: string,
    @Body() body: unknown
  ) {
    return this.service.amendResult(actor, resultId, body);
  }

  @Get("student/results")
  @ApiOperation({ summary: "Read student's own released results with plain-English copy (FR-039)" })
  listStudentResults(@CurrentActor() actor: SessionActor) {
    return this.service.listStudentResults(actor);
  }

  @Get("institution/students/:studentId/clinical-view")
  @ApiOperation({ summary: "Authorised purpose-declared clinical view (FR-050, X-Access-Purpose required)" })
  getClinicalView(
    @CurrentActor() actor: SessionActor,
    @Param("studentId") studentId: string,
    @Headers("x-access-purpose") purpose?: string
  ) {
    return this.service.getUniversityClinicalView(actor, studentId, purpose);
  }
}
