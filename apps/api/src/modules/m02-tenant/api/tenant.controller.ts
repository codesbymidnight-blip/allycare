import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { TenantService } from "../application/tenant.service.js";

class CreateTenantDto {
  @ApiProperty({ example: "TEN-SYN-C" })
  code!: string;

  @ApiProperty({ example: "Synthetic College Gamma" })
  displayName!: string;

  @ApiProperty({ enum: ["university", "polytechnic", "college_of_education", "other_tertiary"] })
  institutionType!: string;
}

class CreateOrgUnitDto {
  @ApiProperty({ example: "campus" })
  unitType!: string;

  @ApiProperty({ example: "MAIN-SYN-A" })
  code!: string;

  @ApiProperty({ example: "Alpha Main Campus (Synthetic)" })
  name!: string;
}

class UpdateOrgUnitDto {
  @ApiProperty({ example: "Updated Campus Name", required: false })
  name?: string;

  @ApiProperty({ enum: ["active", "archived"], required: false })
  status?: string;

  @ApiProperty({ example: 1 })
  expectedVersion!: number;
}

class TenantConfigDto {
  @ApiProperty({ example: 5, minimum: 5 })
  suppressionFloorK!: number;

  @ApiProperty({ example: true, required: false })
  allowComplementarySuppression?: boolean;
}

@ApiTags("ops-tenants")
@Controller("api/v1/ops/tenants")
@UseGuards(AuthGuard, CsrfGuard)
export class OpsTenantsController {
  constructor(@Inject(TenantService) private readonly tenantService: TenantService) {}

  @Get()
  @ApiOperation({ summary: "List institution tenants (OPS/QA metadata only)" })
  async listTenants(@CurrentActor() actor: SessionActor) {
    return this.tenantService.listTenants(actor);
  }

  @Post()
  @ApiOperation({ summary: "Onboard a new institution tenant (immutable tenant_id)" })
  async createTenant(@CurrentActor() actor: SessionActor, @Body() body: CreateTenantDto) {
    return this.tenantService.createTenant(actor, body);
  }
}

@ApiTags("institution")
@Controller("api/v1/institution")
@UseGuards(AuthGuard, CsrfGuard)
export class InstitutionController {
  constructor(@Inject(TenantService) private readonly tenantService: TenantService) {}

  @Get("org-units")
  @ApiOperation({ summary: "List campuses, faculties, departments, sessions & cohorts" })
  async listOrgUnits(@CurrentActor() actor: SessionActor) {
    return this.tenantService.listOrgUnits(actor);
  }

  @Post("org-units")
  @ApiOperation({ summary: "Create org hierarchy unit within active tenant" })
  async createOrgUnit(@CurrentActor() actor: SessionActor, @Body() body: CreateOrgUnitDto) {
    return this.tenantService.createOrgUnit(actor, body);
  }

  @Patch("org-units/:id")
  @ApiOperation({ summary: "Rename or archive org hierarchy unit (optimistic locking)" })
  async updateOrgUnit(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: UpdateOrgUnitDto
  ) {
    return this.tenantService.updateOrgUnit(actor, id, body);
  }

  @Get("config")
  @ApiOperation({ summary: "Read active tenant configuration version" })
  async getConfig(@CurrentActor() actor: SessionActor) {
    return this.tenantService.getActiveConfig(actor);
  }

  @Post("config")
  @ApiOperation({ summary: "Create new versioned tenant config (enforces suppressionFloorK >= 5)" })
  async updateConfig(@CurrentActor() actor: SessionActor, @Body() body: TenantConfigDto) {
    return this.tenantService.updateConfig(actor, body);
  }
}
