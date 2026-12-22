import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { PolicyEngine } from "../../../shared/security/policy.engine.js";
import { parseRosterCsv } from "../domain/csv-roster.policy.js";
import { ELIGIBILITY_STATUSES, evaluateBookingReadiness } from "../domain/eligibility.policy.js";
import { OnboardingRepository } from "../infrastructure/onboarding.repository.js";

const importSchema = z.object({
  programmeVersionId: z.string().uuid(),
  mode: z.enum(["dry_run", "commit"]),
  csvText: z.string().min(1).max(2_000_000),
  orgUnitId: z.string().uuid().nullable().optional()
});

const claimSchema = z.object({
  institutionalRef: z.string().trim().min(2).max(64),
  secondaryVerifier: z.string().trim().min(3).max(64)
});

const overrideSchema = z.object({
  newStatus: z.enum(ELIGIBILITY_STATUSES),
  reason: z.string().trim().min(3).max(240)
});

const noticeSchema = z.object({
  programmeVersionId: z.string().uuid(),
  title: z.string().trim().min(3).max(160),
  bodyMarkdown: z.string().trim().min(10).max(20_000)
});

const authoriseSchema = z.object({
  privacyNoticeId: z.string().uuid(),
  lawfulBasis: z.enum(["consent", "institutional_policy_ack"]).default("consent")
});

const accommodationSchema = z.object({
  note: z.string().trim().max(300).nullable()
});

function hashVerifier(raw: string): string {
  return createHash("sha256").update(raw.trim().toLowerCase()).digest("hex");
}

@Injectable()
export class OnboardingService {
  constructor(
    @Inject(OnboardingRepository) private readonly repo: OnboardingRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  async importRoster(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "roster:import");
    const parsed = importSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_IMPORT_SCHEMA_INVALID,
        status: 422,
        title: "Invalid Import Request",
        message: "Roster import payload failed validation."
      });
    }

    const csvResult = parseRosterCsv(parsed.data.csvText);
    const rejected = csvResult.errors.length > 0 && csvResult.validRows.length === 0;
    const status: "completed" | "rejected" = rejected || (parsed.data.mode === "commit" && csvResult.errors.length > 0) ? "rejected" : "completed";

    return this.repo.recordImportBatch(actor, {
      programmeVersionId: parsed.data.programmeVersionId,
      mode: parsed.data.mode,
      totalRows: csvResult.totalRows,
      validRows: csvResult.validRows.length,
      errorRows: csvResult.errors.length,
      errors: csvResult.errors,
      status,
      commitStudents:
        parsed.data.mode === "commit" && status === "completed"
          ? csvResult.validRows.map((r) => ({
              institutionalRef: r.institutionalRef,
              displayName: r.displayName,
              secondaryVerifierHash: hashVerifier(r.secondaryVerifier),
              email: r.email,
              phoneE164: r.phoneE164,
              orgUnitId: parsed.data.orgUnitId
            }))
          : []
    });
  }

  async getImportBatch(actor: SessionActor, batchId: string) {
    this.policy.assertCan(actor, "roster:import");
    if (!z.string().uuid().safeParse(batchId).success) throw notFoundAntiEnumError();
    const row = await this.repo.getImportBatch(actor, batchId);
    if (!row) throw notFoundAntiEnumError();
    return row;
  }

  async listCohortStudents(actor: SessionActor) {
    this.policy.assertCan(actor, "student:cohort_read");
    return this.repo.listCohortStudents(actor);
  }

  async claimRecord(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "student:claim");
    const parsed = claimSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Claim Failed",
        message: "We could not match your details. If you need help, contact support."
      });
    }
    const linked = await this.repo.claimStudentRecord(
      actor,
      parsed.data.institutionalRef,
      hashVerifier(parsed.data.secondaryVerifier)
    );
    if (!linked) {
      // Anti-enumeration: identical response for missing ref, wrong verifier, or already claimed!
      throw new DomainError({
        code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND,
        status: 404,
        title: "Match Not Found",
        message: "We could not match those details to an available cohort record."
      });
    }
    return linked;
  }

  async overrideEligibility(actor: SessionActor, studentId: string, input: unknown) {
    this.policy.assertCan(actor, "student:override_eligibility");
    if (!z.string().uuid().safeParse(studentId).success) throw notFoundAntiEnumError();
    const parsed = overrideSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Override Request",
        message: "newStatus and reason are required."
      });
    }
    const updated = await this.repo.overrideEligibility(actor, studentId, parsed.data.newStatus, parsed.data.reason);
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }

  async publishPrivacyNotice(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "privacy_notice:manage");
    const parsed = noticeSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Privacy Notice",
        message: "Privacy notice payload failed validation."
      });
    }
    return this.repo.createActivePrivacyNotice(actor, parsed.data);
  }

  async getActivePrivacyNotice(actor: SessionActor, programmeVersionId: string) {
    this.policy.assertCan(actor, "student:authorise");
    if (!z.string().uuid().safeParse(programmeVersionId).success) throw notFoundAntiEnumError();
    const notice = await this.repo.findActivePrivacyNotice(actor, programmeVersionId);
    if (!notice) throw notFoundAntiEnumError();
    return notice;
  }

  async recordAuthorisation(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "student:authorise");
    const parsed = authoriseSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Authorisation",
        message: "privacyNoticeId and lawfulBasis are required."
      });
    }
    const res = await this.repo.recordAuthorisation(actor, parsed.data);
    if (res.kind === "student_not_linked") {
      throw new DomainError({
        code: ERROR_CODES.ERR_STUDENT_NOT_ELIGIBLE,
        status: 422,
        title: "Account Not Linked",
        message: "Please link your cohort record before recording authorisation."
      });
    }
    if (res.kind === "notice_not_found") throw notFoundAntiEnumError();
    return res.row;
  }

  async updateAccommodation(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "student:authorise");
    const parsed = accommodationSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Accommodation Note",
        message: "note must be at most 300 characters."
      });
    }
    const updated = await this.repo.updateAccommodationNote(actor, parsed.data.note);
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }

  async assertStudentBookingReady(actor: SessionActor, programmeVersionId: string): Promise<string> {
    const state = await this.repo.getStudentBookingReadiness(actor, programmeVersionId);
    if (!state) {
      throw new DomainError({
        code: ERROR_CODES.ERR_STUDENT_NOT_ELIGIBLE,
        status: 422,
        title: "Cohort Record Required",
        message: "Please claim your institutional cohort record before booking."
      });
    }
    const check = evaluateBookingReadiness(state);
    if (!check.ready) {
      throw new DomainError({
        code:
          check.reason === "authorisation_required"
            ? ERROR_CODES.ERR_AUTHORISATION_REQUIRED
            : ERROR_CODES.ERR_STUDENT_NOT_ELIGIBLE,
        status: 422,
        title: check.reason === "authorisation_required" ? "Authorisation Required" : "Student Not Eligible",
        message: check.message
      });
    }
    return state.studentId;
  }

  async resolveAuthorisationForOrder(actor: SessionActor, studentId: string, programmeVersionId: string) {
    return this.repo.getLatestAuthorisationForOrder(actor, studentId, programmeVersionId);
  }
}
