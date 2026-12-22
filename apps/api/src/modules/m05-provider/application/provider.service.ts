import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, forbiddenError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import { CREDENTIAL_TYPES, evaluateLabReadiness } from "../domain/provider-credential.policy.js";
import { ProviderRepository } from "../infrastructure/provider.repository.js";

const createLabSchema = z.object({
  code: z.string().trim().regex(/^[A-Z0-9][A-Z0-9-]{2,31}$/),
  legalName: z.string().trim().min(3).max(160),
  displayName: z.string().trim().min(3).max(160),
  supportsPrimary: z.boolean().default(true),
  supportsConfirmatory: z.boolean().default(false)
});

const labStatusSchema = z.object({
  status: z.enum(["active", "suspended", "offboarded"])
});

const locationSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  addressLine: z.string().trim().min(3).max(240),
  stateCode: z.string().trim().min(2).max(4).transform((v) => v.toUpperCase())
});

const submitCredentialSchema = z.object({
  partnerLabId: z.string().uuid(),
  credentialType: z.enum(CREDENTIAL_TYPES),
  licenceNumber: z.string().trim().min(3).max(64),
  expiresAtUtc: z.string().datetime(),
  evidenceStorageKey: z.string().max(256).nullable().optional()
});

const verifyCredentialSchema = z.object({
  decision: z.enum(["verified", "rejected"]),
  rejectionReason: z.string().max(300).nullable().optional()
});

@Injectable()
export class ProviderService {
  constructor(
    @Inject(ProviderRepository) private readonly repo: ProviderRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async listLabs(actor: SessionActor) {
    this.policy.assertCan(actor, "provider:read");
    return this.repo.listLabs(actor);
  }

  async createLab(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "provider:manage");
    const parsed = createLabSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Lab Request",
        message: "Partner laboratory payload failed validation."
      });
    }
    return this.repo.createLab(actor, parsed.data);
  }

  async updateLabStatus(actor: SessionActor, labId: string, input: unknown) {
    this.policy.assertCan(actor, "provider:manage");
    if (!z.string().uuid().safeParse(labId).success) throw notFoundAntiEnumError();
    const parsed = labStatusSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Lab Status",
        message: "status must be active, suspended, or offboarded."
      });
    }
    const updated = await this.repo.updateLabStatus(actor, labId, parsed.data.status);
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }

  async createLocation(actor: SessionActor, labId: string, input: unknown) {
    this.policy.assertCan(actor, "provider:manage");
    if (!z.string().uuid().safeParse(labId).success) throw notFoundAntiEnumError();
    const parsed = locationSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Location Request",
        message: "Location payload failed validation."
      });
    }
    return this.repo.createLocation(actor, labId, parsed.data);
  }

  async submitCredential(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "credential:submit");
    const parsed = submitCredentialSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Credential Request",
        message: "Credential payload failed validation."
      });
    }
    this.policy.assertCan(actor, "credential:submit", { resourceLabId: parsed.data.partnerLabId });
    return this.repo.submitCredential(actor, {
      ...parsed.data,
      expiresAtUtc: new Date(parsed.data.expiresAtUtc)
    });
  }

  async verifyCredential(actor: SessionActor, credentialId: string, input: unknown) {
    this.policy.assertCan(actor, "credential:verify");
    if (!z.string().uuid().safeParse(credentialId).success) throw notFoundAntiEnumError();
    const parsed = verifyCredentialSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Verification Decision",
        message: "decision must be verified or rejected."
      });
    }
    const existing = await this.repo.findCredentialById(actor, credentialId);
    if (!existing) throw notFoundAntiEnumError();
    if (existing.submittedByUserId === actor.userId) {
      throw forbiddenError(
        ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION,
        "Credential submitter cannot verify or reject their own submission."
      );
    }
    return this.repo.verifyCredential(actor, credentialId, parsed.data.decision, parsed.data.rejectionReason);
  }

  async assertLabReadyForRole(
    actor: SessionActor,
    partnerLabId: string,
    serviceRole: "primary" | "confirmatory"
  ): Promise<void> {
    // Narrow internal read under SYSTEM_WORKER so callers like UNI_PROG_ADMIN
    // can satisfy the FR-022 publish readiness gate without gaining SELECT
    // visibility over raw provider_credentials rows, licence numbers, or storage keys.
    const internalReadActor: SessionActor = {
      userId: actor.userId,
      role: "SYSTEM_WORKER",
      activeTenantId: actor.activeTenantId,
      providerLabId: actor.providerLabId,
      mfaVerified: actor.mfaVerified
    };
    const found = await this.repo.findLabWithCredentials(internalReadActor, partnerLabId);
    if (!found) throw notFoundAntiEnumError();

    const readiness = evaluateLabReadiness({
      labStatus: found.lab.status,
      supportsPrimary: found.lab.supportsPrimary,
      supportsConfirmatory: found.lab.supportsConfirmatory,
      serviceRole,
      credentials: found.credentials
    });

    if (!readiness.ready) {
      const code =
        readiness.code === "credential_expired"
          ? ERROR_CODES.ERR_CREDENTIAL_EXPIRED
          : ERROR_CODES.ERR_CREDENTIAL_UNVERIFIED;
      throw new DomainError({
        code,
        status: 422,
        title: "Provider Readiness Gate Failed",
        message: readiness.message
      });
    }
  }
}
