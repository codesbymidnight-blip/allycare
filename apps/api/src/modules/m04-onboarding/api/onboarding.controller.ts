import { Body, Controller, Get, Inject, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { OnboardingService } from "../application/onboarding.service.js";

class ImportRosterDto {
  @ApiProperty() programmeVersionId!: string;
  @ApiProperty({ enum: ["dry_run", "commit"] }) mode!: string;
  @ApiProperty() csvText!: string;
}
class ClaimStudentDto {
  @ApiProperty() institutionalRef!: string;
  @ApiProperty() secondaryVerifier!: string;
}
class OverrideEligibilityDto {
  @ApiProperty({ enum: ["pending", "eligible", "ineligible", "exception_review"] }) newStatus!: string;
  @ApiProperty() reason!: string;
}
class PublishNoticeDto {
  @ApiProperty() programmeVersionId!: string;
  @ApiProperty() title!: string;
  @ApiProperty() bodyMarkdown!: string;
}
class AuthoriseDto {
  @ApiProperty() privacyNoticeId!: string;
  @ApiProperty({ enum: ["consent", "institutional_policy_ack"], default: "consent" }) lawfulBasis!: string;
}
class AccommodationDto {
  @ApiProperty({ nullable: true }) note!: string | null;
}

@ApiTags("onboarding")
@Controller("api/v1")
@UseGuards(AuthGuard, CsrfGuard)
export class OnboardingController {
  constructor(@Inject(OnboardingService) private readonly service: OnboardingService) {}

  @Post("institution/imports")
  @ApiOperation({ summary: "CSV cohort roster import (dry_run or atomic commit; formula-injection guarded)" })
  async importRoster(@CurrentActor() actor: SessionActor, @Body() body: ImportRosterDto) {
    return this.service.importRoster(actor, body);
  }

  @Get("institution/imports/:batchId")
  @ApiOperation({ summary: "Retrieve import batch summary and sanitised row errors" })
  async getImportBatch(@CurrentActor() actor: SessionActor, @Param("batchId") batchId: string) {
    return this.service.getImportBatch(actor, batchId);
  }

  @Get("institution/cohorts/students")
  @ApiOperation({ summary: "List tenant cohort students (zero clinical result values)" })
  async listCohortStudents(@CurrentActor() actor: SessionActor) {
    return this.service.listCohortStudents(actor);
  }

  @Post("students/:id/eligibility-override")
  @ApiOperation({ summary: "Audited manual eligibility exception resolution" })
  async overrideEligibility(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: OverrideEligibilityDto) {
    return this.service.overrideEligibility(actor, id, body);
  }

  @Post("institution/privacy-notices")
  @ApiOperation({ summary: "Publish new immutable privacy notice version (FR-018)" })
  async publishNotice(@CurrentActor() actor: SessionActor, @Body() body: PublishNoticeDto) {
    return this.service.publishPrivacyNotice(actor, body);
  }

  @Get("student/privacy-notice/active")
  @ApiOperation({ summary: "Retrieve active privacy notice for programme version" })
  async getActiveNotice(@CurrentActor() actor: SessionActor, @Query("programmeVersionId") programmeVersionId: string) {
    return this.service.getActivePrivacyNotice(actor, programmeVersionId);
  }

  @Post("student/claim")
  @ApiOperation({ summary: "Anti-enumeration cohort record claim using institutionalRef + verifier" })
  async claim(@CurrentActor() actor: SessionActor, @Body() body: ClaimStudentDto) {
    return this.service.claimRecord(actor, body);
  }

  @Post("student/authorisations")
  @ApiOperation({ summary: "Record append-only consent/lawful-basis acknowledgment (FR-018)" })
  async authorise(@CurrentActor() actor: SessionActor, @Body() body: AuthoriseDto) {
    return this.service.recordAuthorisation(actor, body);
  }

  @Patch("student/accommodations")
  @ApiOperation({ summary: "Update optional non-clinical check-in accommodation note" })
  async updateAccommodation(@CurrentActor() actor: SessionActor, @Body() body: AccommodationDto) {
    return this.service.updateAccommodation(actor, body);
  }
}
