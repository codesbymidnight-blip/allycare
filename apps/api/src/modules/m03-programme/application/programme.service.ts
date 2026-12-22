import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { PolicyEngine } from "../../../shared/security/policy.engine.js";
import { ProviderFacade } from "../../m05-provider/application/provider.facade.js";
import {
  assertDrugScreeningPublishReady,
  PROGRAMME_TYPES,
  resolveProgrammeTransition,
  type ProgrammeVersionStatus
} from "../domain/programme.policy.js";
import { ProgrammeRepository } from "../infrastructure/programme.repository.js";

const createProgrammeSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9][A-Z0-9-]{2,31}$/),
  name: z.string().trim().min(3).max(160),
  programmeType: z.enum(PROGRAMME_TYPES),
  confirmatoryMethod: z.enum(["gc_ms", "lc_ms_ms", "none_not_required"]).nullable().optional(),
  requiresDualControlMls: z.boolean().optional(),
  rescheduleCutoffHours: z.number().int().min(0).max(720).optional()
});

const patchVersionSchema = z.object({
  confirmatoryMethod: z.enum(["gc_ms", "lc_ms_ms", "none_not_required"]).nullable().optional(),
  requiresDualControlMls: z.boolean().optional(),
  rescheduleCutoffHours: z.number().int().min(0).max(720).optional(),
  rulesJson: z.record(z.string(), z.unknown()).optional()
});

const transitionSchema = z.object({
  action: z.enum(["submit", "approve", "request_changes", "pause", "resume", "close"])
});

const assignLabSchema = z.object({
  partnerLabId: z.string().uuid(),
  serviceRole: z.enum(["primary", "confirmatory"])
});

@Injectable()
export class ProgrammeService {
  constructor(
    @Inject(ProgrammeRepository) private readonly repo: ProgrammeRepository,
    @Inject(ProviderFacade) private readonly providerFacade: ProviderFacade,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async listProgrammes(actor: SessionActor) {
    this.policy.assertCan(actor, "programme:read");
    return this.repo.listProgrammes(actor);
  }

  async createProgramme(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "programme:write");
    const parsed = createProgrammeSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Programme Request",
        message: "Programme payload failed validation."
      });
    }
    return this.repo.createProgrammeWithDraftVersion(actor, parsed.data);
  }

  async createNewVersion(actor: SessionActor, programmeId: string) {
    this.policy.assertCan(actor, "programme:write");
    if (!z.string().uuid().safeParse(programmeId).success) throw notFoundAntiEnumError();
    const created = await this.repo.createNewVersion(actor, programmeId);
    if (!created) throw notFoundAntiEnumError();
    return created;
  }

  async updateDraftVersion(actor: SessionActor, versionId: string, input: unknown) {
    this.policy.assertCan(actor, "programme:write");
    if (!z.string().uuid().safeParse(versionId).success) throw notFoundAntiEnumError();
    const parsed = patchVersionSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Version Patch",
        message: "Programme version payload failed validation."
      });
    }
    const found = await this.repo.findVersionWithProgrammeAndAssignments(actor, versionId);
    if (!found) throw notFoundAntiEnumError();
    if (found.version.status === "published" || found.version.status === "closed") {
      throw new DomainError({
        code: ERROR_CODES.ERR_PROG_VERSION_IMMUTABLE,
        status: 409,
        title: "Programme Version Immutable",
        message: "Published programme versions cannot be edited. Create a new draft version."
      });
    }
    return this.repo.updateDraftVersion(actor, versionId, parsed.data);
  }

  async assignLab(actor: SessionActor, versionId: string, input: unknown) {
    this.policy.assertCan(actor, "programme:assign_lab");
    if (!z.string().uuid().safeParse(versionId).success) throw notFoundAntiEnumError();
    const parsed = assignLabSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Lab Assignment",
        message: "Lab assignment payload failed validation."
      });
    }
    const found = await this.repo.findVersionWithProgrammeAndAssignments(actor, versionId);
    if (!found) throw notFoundAntiEnumError();

    // Enforce FR-022 credential expiry & verification gate before assigning!
    await this.providerFacade.assertLabReadyForRole(actor, parsed.data.partnerLabId, parsed.data.serviceRole);
    return this.repo.assignLab(actor, versionId, parsed.data.partnerLabId, parsed.data.serviceRole);
  }

  async transitionVersion(actor: SessionActor, versionId: string, input: unknown) {
    this.policy.assertCan(actor, "programme:transition");
    if (!z.string().uuid().safeParse(versionId).success) throw notFoundAntiEnumError();
    const parsed = transitionSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Transition",
        message: "action must be a valid lifecycle action."
      });
    }
    const found = await this.repo.findVersionWithProgrammeAndAssignments(actor, versionId);
    if (!found) throw notFoundAntiEnumError();

    const current = found.version.status as ProgrammeVersionStatus;
    const next = resolveProgrammeTransition(current, parsed.data.action);
    if (!next) {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invalid State Transition",
        message: `Cannot apply '${parsed.data.action}' from state '${current}'.`
      });
    }

    if (next === "published") {
      const primaryIds = found.assignments.filter((a) => a.serviceRole === "primary").map((a) => a.partnerLabId);
      const confIds = found.assignments.filter((a) => a.serviceRole === "confirmatory").map((a) => a.partnerLabId);
      const check = assertDrugScreeningPublishReady({
        programmeType: found.programme.programmeType,
        confirmatoryMethod: found.version.confirmatoryMethod,
        activePrimaryLabIds: primaryIds,
        activeConfirmatoryLabIds: confIds
      });
      if (!check.ok) {
        throw new DomainError({
          code: ERROR_CODES.ERR_PROG_CONFIRMATORY_PATH_REQUIRED,
          status: 422,
          title: "Programme Publish Gate Failed",
          message: check.message
        });
      }
      // Re-check all assigned lab credentials at publish time (FR-022).
      for (const id of primaryIds) {
        await this.providerFacade.assertLabReadyForRole(actor, id, "primary");
      }
      for (const id of confIds) {
        await this.providerFacade.assertLabReadyForRole(actor, id, "confirmatory");
      }
    }

    return this.repo.transitionVersion(actor, versionId, next, current);
  }

  async getPublishedVersionForBooking(actor: SessionActor, versionId: string) {
    const found = await this.repo.findVersionWithProgrammeAndAssignments(actor, versionId);
    if (!found || found.version.status !== "published") {
      throw new DomainError({
        code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND,
        status: 404,
        title: "Programme Not Available",
        message: "Published programme version could not be found."
      });
    }
    return found;
  }

  async getVersionClinicalConfig(actor: SessionActor, versionId: string) {
    const internalActor: SessionActor = {
      userId: actor.userId,
      role: "SYSTEM_WORKER",
      activeTenantId: actor.activeTenantId,
      providerLabId: actor.providerLabId,
      mfaVerified: actor.mfaVerified
    };
    const found = await this.repo.findVersionWithProgrammeAndAssignments(internalActor, versionId);
    if (!found) {
      throw new DomainError({
        code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND,
        status: 404,
        title: "Programme Not Available",
        message: "Programme version could not be found."
      });
    }
    return {
      programmeVersionId: found.version.id,
      status: found.version.status,
      programmeType: found.programme.programmeType,
      requiresDualControlMls: found.version.requiresDualControlMls,
      confirmatoryMethod: found.version.confirmatoryMethod,
      primaryLabIds: found.assignments.filter((a) => a.serviceRole === "primary").map((a) => a.partnerLabId),
      confirmatoryLabIds: found.assignments.filter((a) => a.serviceRole === "confirmatory").map((a) => a.partnerLabId)
    };
  }
}
