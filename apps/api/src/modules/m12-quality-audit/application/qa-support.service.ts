import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, generateUuidV7 } from "@ap-care/shared";
import { z } from "zod";
import {
  DomainError,
  forbiddenError,
  notFoundAntiEnumError
} from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import {
  canCloseCapa,
  canDecideBreakGlass,
  computeSlaDueAt,
  isConfidentialClinicalCategory
} from "../domain/qa-support.policy.js";
import { QaSupportRepository } from "../infrastructure/qa-support.repository.js";

const createTicketSchema = z.object({
  category: z.enum([
    "general_inquiry",
    "booking_help",
    "payment_query",
    "result_dispute_appeal",
    "technical_issue"
  ]),
  subject: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(2000),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal")
});

const updateTicketSchema = z.object({
  status: z.enum(["in_review", "resolved", "closed"]),
  resolutionNote: z.string().trim().max(1000).optional()
});

const createIncidentSchema = z.object({
  partnerLabId: z.string().uuid().nullable().optional(),
  incidentType: z.enum([
    "specimen_rejection_spike",
    "tat_breach",
    "amended_result_review",
    "eqa_deficiency",
    "privacy_near_miss",
    "other"
  ]),
  severity: z.enum(["low", "medium", "high", "critical"]),
  title: z.string().trim().min(3).max(200),
  rootCause: z.string().trim().max(1000).optional(),
  correctiveAction: z.string().trim().max(1000).optional()
});

const closeIncidentSchema = z.object({
  evidenceObjectRef: z.string().trim().min(3).max(300),
  correctiveAction: z.string().trim().max(1000).optional()
});

const createBreakGlassSchema = z.object({
  targetResourceType: z.enum(["result", "screening_order", "support_appeal"]),
  targetResourceId: z.string().uuid(),
  justification: z.string().trim().min(10).max(500),
  durationMinutes: z.number().int().min(5).max(240).default(30)
});

const decideBreakGlassSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  decisionNote: z.string().trim().max(500).optional()
});

@Injectable()
export class QaSupportService {
  constructor(
    @Inject(QaSupportRepository) private readonly repo: QaSupportRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine
  ) {}

  // --- Support & Confidential Clinical Appeals ---
  async createTicket(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "support:create");
    const parsed = createTicketSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Support Ticket",
        message: "Please provide valid category, subject, description, and priority."
      });
    }
    const isConfidentialClinical = isConfidentialClinicalCategory(parsed.data.category);
    return this.repo.createTicket(actor, {
      id: generateUuidV7(),
      category: parsed.data.category,
      isConfidentialClinical,
      subject: parsed.data.subject,
      description: parsed.data.description,
      priority: parsed.data.priority,
      slaDueAtUtc: computeSlaDueAt(parsed.data.priority)
    });
  }

  async listTickets(actor: SessionActor) {
    this.policy.assertCan(actor, "support:read");
    const items = await this.repo.listTickets(actor);
    return { items };
  }

  async getTicket(actor: SessionActor, id: string) {
    this.policy.assertCan(actor, "support:read");
    const row = await this.repo.findTicketById(actor, id);
    if (!row) throw notFoundAntiEnumError();
    if (actor.role === "OPS_SUPPORT" && row.isConfidentialClinical) {
      throw forbiddenError(
        ERROR_CODES.ERR_CONFIDENTIAL_APPEAL_RESTRICTED,
        "Confidential clinical appeals are restricted from general operations support."
      );
    }
    return row;
  }

  async updateTicket(actor: SessionActor, id: string, input: unknown) {
    this.policy.assertCan(actor, "support:manage");
    const parsed = updateTicketSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Ticket Update",
        message: "Please provide a valid ticket status."
      });
    }
    const updated = await this.repo.updateTicket(actor, id, parsed.data);
    if (!updated) throw notFoundAntiEnumError();
    return updated;
  }

  // --- Quality Incidents & CAPA (FR-054) ---
  async createIncident(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "qa:incident_manage");
    const parsed = createIncidentSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Quality Incident",
        message: "Please provide valid incident type, severity, and title."
      });
    }
    return this.repo.createIncident(actor, {
      id: generateUuidV7(),
      partnerLabId: parsed.data.partnerLabId ?? actor.providerLabId ?? null,
      incidentType: parsed.data.incidentType,
      severity: parsed.data.severity,
      title: parsed.data.title,
      rootCause: parsed.data.rootCause,
      correctiveAction: parsed.data.correctiveAction
    });
  }

  async listIncidents(actor: SessionActor) {
    this.policy.assertCan(actor, "qa:incident_read");
    const items = await this.repo.listIncidents(actor);
    return { items };
  }

  async closeIncident(actor: SessionActor, id: string, input: unknown) {
    this.policy.assertCan(actor, "qa:incident_close");
    const parsed = closeIncidentSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid CAPA Closure",
        message: "An evidence reference is required to verify and close a CAPA."
      });
    }

    const existing = await this.repo.findIncidentById(actor, id);
    if (!existing) throw notFoundAntiEnumError();

    const check = canCloseCapa({
      ownerUserId: existing.ownerUserId,
      verifierUserId: actor.userId,
      evidenceObjectRef: parsed.data.evidenceObjectRef
    });
    if (!check.allowed) {
      throw new DomainError({
        code:
          check.reason === "sod_violation"
            ? ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION
            : ERROR_CODES.ERR_VALIDATION_FAILED,
        status: check.reason === "sod_violation" ? 403 : 422,
        title: check.reason === "sod_violation" ? "Dual-Control Violation" : "Evidence Required",
        message:
          check.reason === "sod_violation"
            ? "The CAPA owner cannot independently verify and close their own incident."
            : "Evidence object reference is required before closing a CAPA."
      });
    }

    const closed = await this.repo.closeIncident(actor, id, parsed.data);
    if (!closed) throw notFoundAntiEnumError();
    return closed;
  }

  // --- Dual-Approved Expiring Break-Glass (FR-055) ---
  async requestBreakGlass(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "break_glass:request");
    const parsed = createBreakGlassSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Break-Glass Request",
        message: "Provide target resource, justification (>=10 chars), and duration (5–240 minutes)."
      });
    }
    return this.repo.createBreakGlassRequest(actor, {
      id: generateUuidV7(),
      ...parsed.data
    });
  }

  async listBreakGlass(actor: SessionActor) {
    this.policy.assertCan(actor, "break_glass:decide");
    const items = await this.repo.listBreakGlassRequests(actor);
    return { items };
  }

  async decideBreakGlass(actor: SessionActor, id: string, input: unknown) {
    this.policy.assertCan(actor, "break_glass:decide");
    const parsed = decideBreakGlassSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Break-Glass Decision",
        message: "Decision must be approved or rejected."
      });
    }

    const existing = await this.repo.findBreakGlassById(actor, id);
    if (!existing) throw notFoundAntiEnumError();
    if (existing.status !== "pending") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Break-Glass Already Decided",
        message: "Only pending break-glass requests can be decided."
      });
    }

    const check = canDecideBreakGlass({
      requesterUserId: existing.requesterUserId,
      approverUserId: actor.userId,
      durationMinutes: existing.durationMinutes
    });
    if (!check.allowed) {
      throw forbiddenError(
        ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION,
        "A requester cannot approve or reject their own break-glass request."
      );
    }

    const decided = await this.repo.decideBreakGlass(actor, id, {
      status: parsed.data.decision,
      decisionNote: parsed.data.decisionNote,
      durationMinutes: existing.durationMinutes
    });
    if (!decided) throw notFoundAntiEnumError();
    return decided;
  }
}
