import { Body, Controller, Get, Param, Patch, Post } from "@nestjs/common";
import { ApiOperation, ApiProperty, ApiTags } from "@nestjs/swagger";
import { ERROR_CODES } from "@ap-care/shared";
import { DomainError } from "../../../shared/errors/domain-error.js";
import { validateSuppressionFloorK } from "../domain/tenant-config.policy.js";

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

class TenantConfigDto {
  @ApiProperty({ example: 5, minimum: 5 })
  suppressionFloorK!: number;
}

@ApiTags("ops-tenants")
@Controller("api/v1/ops/tenants")
export class OpsTenantsController {
  @Get()
  @ApiOperation({ summary: "List institution tenants (OPS/QA metadata only)" })
  listTenants() {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated OPS/QA session required."
    });
  }

  @Post()
  @ApiOperation({ summary: "Onboard a new institution tenant (immutable tenant_id)" })
  createTenant(@Body() _body: CreateTenantDto) {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated OPS onboarding session required."
    });
  }
}

@ApiTags("institution")
@Controller("api/v1/institution")
export class InstitutionController {
  @Get("org-units")
  @ApiOperation({ summary: "List campuses, faculties, departments, sessions & cohorts" })
  listOrgUnits() {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated institution session required."
    });
  }

  @Post("org-units")
  @ApiOperation({ summary: "Create org hierarchy unit within active tenant" })
  createOrgUnit(@Body() _body: CreateOrgUnitDto) {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated institution admin session required."
    });
  }

  @Patch("org-units/:id")
  @ApiOperation({ summary: "Rename or archive org hierarchy unit" })
  updateOrgUnit(@Param("id") _id: string) {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated institution admin session required."
    });
  }

  @Get("config")
  @ApiOperation({ summary: "Read active tenant configuration version" })
  getConfig() {
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated institution session required."
    });
  }

  @Post("config")
  @ApiOperation({ summary: "Create new versioned tenant config (enforces suppressionFloorK >= 5)" })
  updateConfig(@Body() body: TenantConfigDto) {
    const check = validateSuppressionFloorK(body.suppressionFloorK);
    if (!check.valid) {
      throw new DomainError({
        code: ERROR_CODES.ERR_SUPPRESSION_FLOOR_INVALID,
        status: 422,
        title: "Invalid Suppression Floor",
        message: check.message
      });
    }
    throw new DomainError({
      code: ERROR_CODES.ERR_AUTH_INVALID_CREDENTIALS,
      status: 401,
      title: "Authentication Required",
      message: "Authenticated institution admin session required."
    });
  }
}
