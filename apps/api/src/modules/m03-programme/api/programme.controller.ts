import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { ProgrammeService } from "../application/programme.service.js";

class CreateProgrammeDto {
  @ApiProperty({ example: "PROG-SYN-2026" }) code!: string;
  @ApiProperty({ example: "2026 Synthetic Wellness & Screening" }) name!: string;
  @ApiProperty({ example: "drug_screening" }) programmeType!: string;
  @ApiProperty({ required: false, example: "gc_ms" }) confirmatoryMethod?: string;
}
class PatchVersionDto {
  @ApiProperty({ required: false }) confirmatoryMethod?: string;
  @ApiProperty({ required: false }) requiresDualControlMls?: boolean;
  @ApiProperty({ required: false }) rescheduleCutoffHours?: number;
}
class TransitionDto {
  @ApiProperty({ enum: ["submit", "approve", "request_changes", "pause", "resume", "close"] }) action!: string;
}
class AssignLabDto {
  @ApiProperty() partnerLabId!: string;
  @ApiProperty({ enum: ["primary", "confirmatory"] }) serviceRole!: string;
}

@ApiTags("programmes")
@Controller("api/v1")
@UseGuards(AuthGuard, CsrfGuard)
export class ProgrammeController {
  constructor(@Inject(ProgrammeService) private readonly service: ProgrammeService) {}

  @Get("programmes")
  @ApiOperation({ summary: "List programmes in active tenant" })
  async list(@CurrentActor() actor: SessionActor) {
    return this.service.listProgrammes(actor);
  }

  @Post("programmes")
  @ApiOperation({ summary: "Create programme with initial draft version" })
  async create(@CurrentActor() actor: SessionActor, @Body() body: CreateProgrammeDto) {
    return this.service.createProgramme(actor, body);
  }

  @Post("programmes/:id/versions")
  @ApiOperation({ summary: "Create new draft version for an existing programme" })
  async createVersion(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.createNewVersion(actor, id);
  }

  @Patch("programme-versions/:id")
  @ApiOperation({ summary: "Edit draft programme version (published versions immutable)" })
  async patchVersion(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: PatchVersionDto) {
    return this.service.updateDraftVersion(actor, id, body);
  }

  @Post("programme-versions/:id/transitions")
  @ApiOperation({ summary: "Execute server-validated lifecycle transition (FR-011/FR-012)" })
  async transition(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: TransitionDto) {
    return this.service.transitionVersion(actor, id, body);
  }

  @Post("programme-versions/:id/lab-assignments")
  @ApiOperation({ summary: "Assign verified partner lab to programme version (FR-022/FR-023)" })
  async assignLab(@CurrentActor() actor: SessionActor, @Param("id") id: string, @Body() body: AssignLabDto) {
    return this.service.assignLab(actor, id, body);
  }
}
