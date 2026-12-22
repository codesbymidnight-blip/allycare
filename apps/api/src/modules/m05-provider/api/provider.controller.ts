import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ProviderService } from "../application/provider.service.js";

class CreateLabDto {
  @ApiProperty({ example: "LAB-SYN-NEW" }) code!: string;
  @ApiProperty({ example: "Synthetic New Diagnostics Ltd" }) legalName!: string;
  @ApiProperty({ example: "New Lab (Synthetic)" }) displayName!: string;
  @ApiProperty({ example: true }) supportsPrimary!: boolean;
  @ApiProperty({ example: false }) supportsConfirmatory!: boolean;
}
class LabStatusDto { @ApiProperty({ enum: ["active", "suspended", "offboarded"] }) status!: string; }
class CreateLocationDto {
  @ApiProperty({ example: "LOC-SYN-2" }) code!: string;
  @ApiProperty({ example: "Branch 2 (Synthetic)" }) name!: string;
  @ApiProperty({ example: "2 Synthetic Ave" }) addressLine!: string;
  @ApiProperty({ example: "LA" }) stateCode!: string;
}
class SubmitCredentialDto {
  @ApiProperty() partnerLabId!: string;
  @ApiProperty() credentialType!: string;
  @ApiProperty({ example: "SYN-MLSCN-009" }) licenceNumber!: string;
  @ApiProperty({ example: "2028-12-31T23:59:59Z" }) expiresAtUtc!: string;
}
class VerifyCredentialDto {
  @ApiProperty({ enum: ["verified", "rejected"] }) decision!: string;
  @ApiProperty({ required: false }) rejectionReason?: string;
}

@ApiTags("providers")
@Controller("api/v1")
@UseGuards(AuthGuard, CsrfGuard)
export class ProviderController {
  constructor(@Inject(ProviderService) private readonly service: ProviderService) {}

  @Get("ops/labs")
  @ApiOperation({ summary: "List partner laboratories" })
  async listLabs(@CurrentActor() actor: SessionActor) {
    return this.service.listLabs(actor);
  }

  @Post("ops/labs")
  @ApiOperation({ summary: "Onboard independent partner laboratory entity" })
  async createLab(@CurrentActor() actor: SessionActor, @Body() body: CreateLabDto) {
    return this.service.createLab(actor, body);
  }

  @Patch("ops/labs/:id/status")
  @ApiOperation({ summary: "Activate, suspend, or offboard partner laboratory" })
  async updateLabStatus(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: LabStatusDto) {
    return this.service.updateLabStatus(actor, id, body);
  }

  @Post("ops/labs/:id/locations")
  @ApiOperation({ summary: "Add collection or processing branch location" })
  async createLocation(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: CreateLocationDto) {
    return this.service.createLocation(actor, id, body);
  }

  @Post("lab/credentials")
  @ApiOperation({ summary: "Submit MLSCN/EQA credential metadata for QA verification" })
  async submitCredential(@CurrentActor() actor: SessionActor, @Body() body: SubmitCredentialDto) {
    return this.service.submitCredential(actor, body);
  }

  @Post("qa/credentials/:id/verify")
  @ApiOperation({ summary: "QA independent verification/rejection of lab credential (SoD enforced)" })
  async verifyCredential(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: VerifyCredentialDto) {
    return this.service.verifyCredential(actor, id, body);
  }
}
