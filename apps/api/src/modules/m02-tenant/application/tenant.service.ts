import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { isValidTenantCode, validateSuppressionFloorK } from "../domain/tenant-config.policy.js";
import { TenantRepository } from "../infrastructure/tenant.repository.js";

const createTenantSchema = z.object({
  code: z.string().trim().refine(isValidTenantCode, "Tenant code must be 3-32 uppercase alphanumeric/hyphen chars."),
  displayName: z.string().trim().min(3).max(160),
  institutionType: z.enum(["university", "polytechnic", "college_of_education", "other_tertiary"])
});

const createOrgUnitSchema = z.object({
  unitType: z.enum(["campus", "faculty", "department", "academic_session", "cohort"]),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  parentUnitId: z.string().uuid().nullable().optional()
});

const updateOrgUnitSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  status: z.enum(["active", "archived"]).optional(),
  expectedVersion: z.number().int().min(1)
});

const configSchema = z.object({
  suppressionFloorK: z.number().int(),
  allowComplementarySuppression: z.boolean().default(true)
});

@Injectable()
export class TenantService {
  constructor(
    @Inject(TenantRepository) private readonly tenantRepo: TenantRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async listTenants(actor: SessionActor) {
    this.policy.assertCan(actor, "tenant:list");
    return this.tenantRepo.listTenants(actor);
  }

  async createTenant(actor: SessionActor, input: unknown) {
    // Authenticate & authorize BEFORE validating payload fields (F-07c).
    this.policy.assertCan(actor, "tenant:create");
    const parsed = createTenantSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Tenant Request",
        message: "Tenant payload failed validation."
      });
    }
    return this.tenantRepo.createTenant(actor, parsed.data);
  }

  async listOrgUnits(actor: SessionActor) {
    this.policy.assertCan(actor, "org_unit:read");
    return this.tenantRepo.listOrgUnits(actor);
  }

  async createOrgUnit(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "org_unit:write");
    const parsed = createOrgUnitSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Org Unit Request",
        message: "Org unit payload failed validation."
      });
    }
    return this.tenantRepo.createOrgUnit(actor, parsed.data);
  }

  async updateOrgUnit(actor: SessionActor, id: string, input: unknown) {
    this.policy.assertCan(actor, "org_unit:write");
    if (!z.string().uuid().safeParse(id).success) {
      throw notFoundAntiEnumError();
    }
    const parsed = updateOrgUnitSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Org Unit Update",
        message: "Org unit update payload failed validation."
      });
    }
    const res = await this.tenantRepo.updateOrgUnit(actor, id, parsed.data);
    if (res.kind === "not_found") {
      throw notFoundAntiEnumError();
    }
    if (res.kind === "conflict") {
      throw new DomainError({
        code: ERROR_CODES.ERR_CONCURRENCY_STALE,
        status: 409,
        title: "Concurrency Conflict",
        message: "Record was modified by another request. Please refresh and retry.",
        retryable: true
      });
    }
    return res.row;
  }

  async getActiveConfig(actor: SessionActor) {
    this.policy.assertCan(actor, "tenant_config:read");
    const config = await this.tenantRepo.getActiveConfig(actor);
    if (!config) {
      throw notFoundAntiEnumError();
    }
    return config;
  }

  async updateConfig(actor: SessionActor, input: unknown) {
    // Authenticate & authorize BEFORE validating suppression floor (F-07c).
    this.policy.assertCan(actor, "tenant_config:write");
    const parsed = configSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Tenant Config",
        message: "Tenant config payload failed validation."
      });
    }
    const check = validateSuppressionFloorK(parsed.data.suppressionFloorK);
    if (!check.valid) {
      throw new DomainError({
        code: ERROR_CODES.ERR_SUPPRESSION_FLOOR_INVALID,
        status: 422,
        title: "Invalid Suppression Floor",
        message: check.message
      });
    }
    return this.tenantRepo.createConfigVersion(actor, parsed.data);
  }
}
