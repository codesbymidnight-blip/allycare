import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { AuthService } from "../application/auth.service.js";

class GrantMembershipDto {
  @ApiProperty({ example: "01950000-0000-7000-8000-000000000101" })
  targetUserId!: string;

  @ApiProperty({ example: "01950000-0000-7000-8000-000000000001", nullable: true })
  targetTenantId!: string | null;

  @ApiProperty({ example: "UNI_FINANCE_OBSERVER" })
  targetRole!: string;
}

class UpdateMembershipDto {
  @ApiProperty({ example: "UNI_FINANCE_OBSERVER" })
  roleCode!: string;

  @ApiProperty({ enum: ["active", "revoked", "suspended"], default: "active" })
  status!: string;
}

@ApiTags("memberships")
@Controller("api/v1/admin/memberships")
@UseGuards(AuthGuard, CsrfGuard)
export class MembershipsController {
  constructor(@Inject(AuthService) private readonly authService: AuthService) {}

  @Get()
  @ApiOperation({ summary: "List memberships within authorised tenant/platform scope" })
  async listMemberships(@CurrentActor() actor: SessionActor) {
    return this.authService.listMemberships(actor);
  }

  @Post()
  @ApiOperation({ summary: "Grant membership (SoD enforced; self-grant strictly forbidden)" })
  async grantMembership(@CurrentActor() actor: SessionActor, @Body() body: GrantMembershipDto) {
    return this.authService.grantMembership(actor, body);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update membership role or revoke status (DB trigger guarded)" })
  async updateMembership(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: UpdateMembershipDto
  ) {
    return this.authService.updateMembershipRole(actor, id, body);
  }
}
