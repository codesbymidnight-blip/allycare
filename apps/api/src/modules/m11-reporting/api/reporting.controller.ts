import { Body, Controller, Get, Inject, Param, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ReportingService } from "../application/reporting.service.js";

@ApiTags("workspaces-and-reporting")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class ReportingController {
  constructor(@Inject(ReportingService) private readonly service: ReportingService) {}

  @Get("workspaces/student/bootstrap")
  @ApiOperation({ summary: "Bootstrap payload for Student Portal workspace" })
  studentBootstrap(@CurrentActor() actor: SessionActor) {
    return this.service.studentBootstrap(actor);
  }

  @Get("workspaces/lab/bootstrap")
  @ApiOperation({ summary: "Bootstrap payload for Laboratory Portal workspace" })
  labBootstrap(@CurrentActor() actor: SessionActor) {
    return this.service.labBootstrap(actor);
  }

  @Get("workspaces/institution/bootstrap")
  @ApiOperation({ summary: "Bootstrap payload for University Dashboard workspace (k-suppressed aggregates)" })
  institutionBootstrap(@CurrentActor() actor: SessionActor) {
    return this.service.institutionBootstrap(actor);
  }

  @Get("workspaces/ops/bootstrap")
  @ApiOperation({ summary: "Bootstrap payload for AP Care Operations Console workspace" })
  opsBootstrap(@CurrentActor() actor: SessionActor) {
    return this.service.opsBootstrap(actor);
  }

  @Get("workspaces/qa/bootstrap")
  @ApiOperation({ summary: "Bootstrap payload for Quality & Audit workspace" })
  qaBootstrap(@CurrentActor() actor: SessionActor) {
    return this.service.qaBootstrap(actor);
  }

  @Get("institution/analytics/cohorts")
  @ApiOperation({ summary: "Aggregate-only k-suppressed cohort analytics (no individual clinical rows)" })
  cohortAnalytics(@CurrentActor() actor: SessionActor) {
    return this.service.getInstitutionCohortAnalytics(actor);
  }

  @Post("exports")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Request watermarked async export (dual-point AuthZ, FR-051)" })
  requestExport(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.requestExport(actor, body);
  }

  @Get("exports/:jobId")
  @ApiOperation({ summary: "Inspect export job metadata and expiry" })
  getExportStatus(@CurrentActor() actor: SessionActor, @Param("jobId") jobId: string) {
    return this.service.getExportStatus(actor, jobId);
  }

  @Get("exports/:jobId/download")
  @ApiOperation({ summary: "Download export CSV after re-verifying live active membership & role" })
  downloadExport(@CurrentActor() actor: SessionActor, @Param("jobId") jobId: string) {
    return this.service.downloadExport(actor, jobId);
  }
}
