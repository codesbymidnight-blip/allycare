import { Inject, Injectable } from "@nestjs/common";
import { withTenantTransaction } from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

export interface SupportTicketRow {
  readonly id: string;
  readonly tenantId: string;
  readonly requesterUserId: string;
  readonly category: string;
  readonly isConfidentialClinical: boolean;
  readonly subject: string;
  readonly description: string;
  readonly status: string;
  readonly priority: string;
  readonly resolutionNote: string | null;
  readonly slaDueAtUtc: string;
  readonly createdAtUtc: string;
}

export interface QaIncidentRow {
  readonly id: string;
  readonly tenantId: string;
  readonly partnerLabId: string | null;
  readonly incidentType: string;
  readonly severity: string;
  readonly title: string;
  readonly rootCause: string | null;
  readonly correctiveAction: string | null;
  readonly evidenceObjectRef: string | null;
  readonly status: string;
  readonly ownerUserId: string;
  readonly verifierUserId: string | null;
  readonly verifiedAtUtc: string | null;
  readonly createdAtUtc: string;
}

export interface BreakGlassRow {
  readonly id: string;
  readonly tenantId: string;
  readonly requesterUserId: string;
  readonly approverUserId: string | null;
  readonly targetResourceType: string;
  readonly targetResourceId: string;
  readonly justification: string;
  readonly status: string;
  readonly durationMinutes: number;
  readonly approvedAtUtc: string | null;
  readonly expiresAtUtc: string | null;
  readonly decisionNote: string | null;
  readonly createdAtUtc: string;
}

function mapTicket(r: Record<string, unknown>): SupportTicketRow {
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    requesterUserId: String(r.requester_user_id),
    category: String(r.category),
    isConfidentialClinical: Boolean(r.is_confidential_clinical),
    subject: String(r.subject),
    description: String(r.description),
    status: String(r.status),
    priority: String(r.priority),
    resolutionNote: r.resolution_note ? String(r.resolution_note) : null,
    slaDueAtUtc: new Date(String(r.sla_due_at_utc)).toISOString(),
    createdAtUtc: new Date(String(r.created_at_utc)).toISOString()
  };
}

function mapIncident(r: Record<string, unknown>): QaIncidentRow {
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    partnerLabId: r.partner_lab_id ? String(r.partner_lab_id) : null,
    incidentType: String(r.incident_type),
    severity: String(r.severity),
    title: String(r.title),
    rootCause: r.root_cause ? String(r.root_cause) : null,
    correctiveAction: r.corrective_action ? String(r.corrective_action) : null,
    evidenceObjectRef: r.evidence_object_ref ? String(r.evidence_object_ref) : null,
    status: String(r.status),
    ownerUserId: String(r.owner_user_id),
    verifierUserId: r.verifier_user_id ? String(r.verifier_user_id) : null,
    verifiedAtUtc: r.verified_at_utc ? new Date(String(r.verified_at_utc)).toISOString() : null,
    createdAtUtc: new Date(String(r.created_at_utc)).toISOString()
  };
}

function mapBreakGlass(r: Record<string, unknown>): BreakGlassRow {
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    requesterUserId: String(r.requester_user_id),
    approverUserId: r.approver_user_id ? String(r.approver_user_id) : null,
    targetResourceType: String(r.target_resource_type),
    targetResourceId: String(r.target_resource_id),
    justification: String(r.justification),
    status: String(r.status),
    durationMinutes: Number(r.duration_minutes),
    approvedAtUtc: r.approved_at_utc ? new Date(String(r.approved_at_utc)).toISOString() : null,
    expiresAtUtc: r.expires_at_utc ? new Date(String(r.expires_at_utc)).toISOString() : null,
    decisionNote: r.decision_note ? String(r.decision_note) : null,
    createdAtUtc: new Date(String(r.created_at_utc)).toISOString()
  };
}

@Injectable()
export class QaSupportRepository {
  constructor(@Inject(DatabaseService) private readonly dbSvc: DatabaseService) {}

  // --- Support Tickets & Confidential Clinical Appeals ---
  async createTicket(
    actor: SessionActor,
    input: {
      id: string;
      category: string;
      isConfidentialClinical: boolean;
      subject: string;
      description: string;
      priority: string;
      slaDueAtUtc: Date;
    }
  ): Promise<SupportTicketRow> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          INSERT INTO support_tickets (
            id, tenant_id, requester_user_id, category, is_confidential_clinical,
            subject, description, priority, sla_due_at_utc
          ) VALUES (
            ${input.id}, ${actor.activeTenantId}, ${actor.userId}, ${input.category},
            ${input.isConfidentialClinical}, ${input.subject}, ${input.description},
            ${input.priority}, ${input.slaDueAtUtc.toISOString()}
          )
          RETURNING *
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'SUPPORT_TICKET_CREATED', 'support_ticket', ${input.id}, ${input.category}, ${generateUuidV7()})
        `);
        return mapTicket(res.rows[0] as Record<string, unknown>);
      }
    );
  }

  async listTickets(actor: SessionActor): Promise<SupportTicketRow[]> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM support_tickets ORDER BY created_at_utc DESC LIMIT 100
        `);
        return res.rows.map((r) => mapTicket(r as Record<string, unknown>));
      }
    );
  }

  async findTicketById(actor: SessionActor, id: string): Promise<SupportTicketRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM support_tickets WHERE id = ${id} LIMIT 1
        `);
        return res.rows[0] ? mapTicket(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  async updateTicket(
    actor: SessionActor,
    id: string,
    input: { status: string; resolutionNote?: string | undefined }
  ): Promise<SupportTicketRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          UPDATE support_tickets
          SET status = ${input.status},
              resolution_note = COALESCE(${input.resolutionNote ?? null}, resolution_note),
              resolved_at_utc = CASE WHEN ${input.status} IN ('resolved', 'closed') THEN now() ELSE resolved_at_utc END,
              assigned_to_user_id = COALESCE(assigned_to_user_id, ${actor.userId}),
              updated_at_utc = now()
          WHERE id = ${id}
          RETURNING *
        `);
        if (res.rows[0]) {
          await tx.execute(sql`
            INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
            VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'SUPPORT_TICKET_UPDATED', 'support_ticket', ${id}, ${input.status}, ${generateUuidV7()})
          `);
        }
        return res.rows[0] ? mapTicket(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  // --- Quality Incidents & CAPA (FR-054) ---
  async createIncident(
    actor: SessionActor,
    input: {
      id: string;
      partnerLabId: string | null;
      incidentType: string;
      severity: string;
      title: string;
      rootCause?: string | undefined;
      correctiveAction?: string | undefined;
    }
  ): Promise<QaIncidentRow> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const res = await tx.execute(sql`
          INSERT INTO quality_incidents_capas (
            id, tenant_id, partner_lab_id, incident_type, severity, title,
            root_cause, corrective_action, owner_user_id
          ) VALUES (
            ${input.id}, ${actor.activeTenantId}, ${input.partnerLabId}, ${input.incidentType},
            ${input.severity}, ${input.title}, ${input.rootCause ?? null}, ${input.correctiveAction ?? null},
            ${actor.userId}
          )
          RETURNING *
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'QA_CAPA_CREATED', 'quality_incident_capa', ${input.id}, 'open', ${generateUuidV7()})
        `);
        return mapIncident(res.rows[0] as Record<string, unknown>);
      }
    );
  }

  async listIncidents(actor: SessionActor): Promise<QaIncidentRow[]> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM quality_incidents_capas ORDER BY created_at_utc DESC LIMIT 100
        `);
        return res.rows.map((r) => mapIncident(r as Record<string, unknown>));
      }
    );
  }

  async findIncidentById(actor: SessionActor, id: string): Promise<QaIncidentRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM quality_incidents_capas WHERE id = ${id} LIMIT 1
        `);
        return res.rows[0] ? mapIncident(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  async closeIncident(
    actor: SessionActor,
    id: string,
    input: { evidenceObjectRef: string; correctiveAction?: string | undefined }
  ): Promise<QaIncidentRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          UPDATE quality_incidents_capas
          SET status = 'verified_closed',
              verifier_user_id = ${actor.userId},
              evidence_object_ref = ${input.evidenceObjectRef},
              corrective_action = COALESCE(${input.correctiveAction ?? null}, corrective_action),
              verified_at_utc = now(),
              updated_at_utc = now()
          WHERE id = ${id}
          RETURNING *
        `);
        if (res.rows[0]) {
          await tx.execute(sql`
            INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
            VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'QA_CAPA_VERIFIED_CLOSED', 'quality_incident_capa', ${id}, 'verified_closed', ${generateUuidV7()})
          `);
        }
        return res.rows[0] ? mapIncident(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  // --- Dual-Approved Expiring Break-Glass (FR-055) ---
  async createBreakGlassRequest(
    actor: SessionActor,
    input: {
      id: string;
      targetResourceType: string;
      targetResourceId: string;
      justification: string;
      durationMinutes: number;
    }
  ): Promise<BreakGlassRow> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          INSERT INTO break_glass_requests (
            id, tenant_id, requester_user_id, target_resource_type, target_resource_id,
            justification, duration_minutes
          ) VALUES (
            ${input.id}, ${actor.activeTenantId}, ${actor.userId},
            ${input.targetResourceType}, ${input.targetResourceId},
            ${input.justification}, ${input.durationMinutes}
          )
          RETURNING *
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'BREAK_GLASS_REQUESTED', 'break_glass_request', ${input.id}, 'pending', ${generateUuidV7()})
        `);
        return mapBreakGlass(res.rows[0] as Record<string, unknown>);
      }
    );
  }

  async listBreakGlassRequests(actor: SessionActor): Promise<BreakGlassRow[]> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM break_glass_requests ORDER BY created_at_utc DESC LIMIT 100
        `);
        return res.rows.map((r) => mapBreakGlass(r as Record<string, unknown>));
      }
    );
  }

  async findBreakGlassById(actor: SessionActor, id: string): Promise<BreakGlassRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM break_glass_requests WHERE id = ${id} LIMIT 1
        `);
        return res.rows[0] ? mapBreakGlass(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  async decideBreakGlass(
    actor: SessionActor,
    id: string,
    input: {
      status: "approved" | "rejected";
      decisionNote?: string | undefined;
      durationMinutes: number;
    }
  ): Promise<BreakGlassRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const approvedAt = input.status === "approved" ? new Date() : null;
        const expiresAt = approvedAt
          ? new Date(approvedAt.getTime() + input.durationMinutes * 60_000)
          : null;
        const res = await tx.execute(sql`
          UPDATE break_glass_requests
          SET status = ${input.status},
              approver_user_id = ${actor.userId},
              approved_at_utc = ${approvedAt ? approvedAt.toISOString() : null},
              expires_at_utc = ${expiresAt ? expiresAt.toISOString() : null},
              decision_note = ${input.decisionNote ?? null}
          WHERE id = ${id}
            AND status = 'pending'
          RETURNING *
        `);
        if (res.rows[0]) {
          await tx.execute(sql`
            INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
            VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, ${input.status === "approved" ? "BREAK_GLASS_APPROVED" : "BREAK_GLASS_REJECTED"}, 'break_glass_request', ${id}, ${input.status}, ${generateUuidV7()})
          `);
        }
        return res.rows[0] ? mapBreakGlass(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }
}
