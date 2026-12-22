import { Inject, Injectable } from "@nestjs/common";
import { withAuthServiceTransaction, withTenantTransaction } from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

export interface ExportJobRow {
  readonly id: string;
  readonly tenantId: string;
  readonly requestedByUserId: string;
  readonly requestedRoleCode: string;
  readonly exportType: "cohort_aggregate_csv" | "finance_ledger_csv" | "audit_summary_csv";
  readonly status: string;
  readonly suppressionFloorK: number;
  readonly watermarkText: string;
  readonly payloadCsv: string | null;
  readonly rowCount: number;
  readonly expiresAtUtc: Date;
  readonly downloadedCount: number;
  readonly createdAtUtc: Date;
  readonly completedAtUtc: Date | null;
}

function mapExport(r: Record<string, unknown>): ExportJobRow {
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    requestedByUserId: String(r.requested_by_user_id),
    requestedRoleCode: String(r.requested_role_code),
    exportType: String(r.export_type) as ExportJobRow["exportType"],
    status: String(r.status),
    suppressionFloorK: Number(r.suppression_floor_k ?? 5),
    watermarkText: String(r.watermark_text),
    payloadCsv: r.payload_csv === null || r.payload_csv === undefined ? null : String(r.payload_csv),
    rowCount: Number(r.row_count ?? 0),
    expiresAtUtc: new Date(String(r.expires_at_utc)),
    downloadedCount: Number(r.downloaded_count ?? 0),
    createdAtUtc: new Date(String(r.created_at_utc)),
    completedAtUtc: r.completed_at_utc ? new Date(String(r.completed_at_utc)) : null
  };
}

@Injectable()
export class ReportingRepository {
  constructor(@Inject(DatabaseService) private readonly dbSvc: DatabaseService) {}

  async getTenantSuppressionFloor(actor: SessionActor): Promise<number> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT suppression_floor_k
          FROM tenant_configs
          WHERE status = 'active'
          ORDER BY version_number DESC
          LIMIT 1
        `);
        const raw = Number(res.rows[0]?.suppression_floor_k ?? 5);
        return Number.isInteger(raw) && raw >= 5 ? raw : 5;
      }
    );
  }

  async getCohortStageCounts(actor: SessionActor): Promise<{
    enrolled: number;
    eligible: number;
    ineligible: number;
    pending: number;
  }> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT eligibility_status, count(*)::int AS cnt
          FROM students
          GROUP BY eligibility_status
        `);
        let eligible = 0;
        let ineligible = 0;
        let pending = 0;
        for (const r of res.rows) {
          const status = String(r.eligibility_status);
          const cnt = Number(r.cnt ?? 0);
          if (status === "eligible") eligible += cnt;
          else if (status === "ineligible") ineligible += cnt;
          else pending += cnt;
        }
        return {
          enrolled: eligible + ineligible + pending,
          eligible,
          ineligible,
          pending
        };
      }
    );
  }

  async getStudentBootstrapSummary(actor: SessionActor) {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const unreadNotifs = await tx.execute(sql`
          SELECT count(*)::int AS cnt
          FROM notifications
          WHERE recipient_user_id = ${actor.userId} AND status <> 'read'
        `);
        const tickets = await tx.execute(sql`
          SELECT count(*)::int AS cnt
          FROM support_tickets
          WHERE requester_user_id = ${actor.userId} AND status IN ('open', 'in_review')
        `);
        const programmes = await tx.execute(sql`
          SELECT count(*)::int AS cnt
          FROM programmes
          WHERE status = 'active'
        `);
        return {
          unreadNotifications: Number(unreadNotifs.rows[0]?.cnt ?? 0),
          openSupportTickets: Number(tickets.rows[0]?.cnt ?? 0),
          activeProgrammes: Number(programmes.rows[0]?.cnt ?? 0)
        };
      }
    );
  }

  async getLabBootstrapSummary(actor: SessionActor) {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role, labId: actor.providerLabId },
      async (tx) => {
        const orders = await tx.execute(sql`
          SELECT status, count(*)::int AS cnt FROM screening_orders GROUP BY status
        `);
        const counts = new Map<string, number>();
        for (const r of orders.rows) counts.set(String(r.status), Number(r.cnt ?? 0));
        return {
          partnerLabId: actor.providerLabId,
          awaitingCheckIn: counts.get("scheduled") ?? 0,
          inProcessing: (counts.get("checked_in") ?? 0) + (counts.get("specimen_collected") ?? 0),
          completedOrders: counts.get("completed") ?? 0
        };
      }
    );
  }

  async getOpsBootstrapSummary(actor: SessionActor) {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const tenantsRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM tenants`);
        let dlqCount = 0;
        let openTickets = 0;
        let pendingBreakGlass = 0;
        if (actor.activeTenantId) {
          const dlqRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM notifications WHERE status IN ('dlq', 'failed')`);
          dlqCount = Number(dlqRes.rows[0]?.cnt ?? 0);
          const ticketRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM support_tickets WHERE status IN ('open', 'in_review')`);
          openTickets = Number(ticketRes.rows[0]?.cnt ?? 0);
          const bgRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM break_glass_requests WHERE status = 'pending'`);
          pendingBreakGlass = Number(bgRes.rows[0]?.cnt ?? 0);
        }
        return {
          totalTenants: Number(tenantsRes.rows[0]?.cnt ?? 0),
          commsDlqCount: dlqCount,
          openSupportTickets: openTickets,
          pendingBreakGlassRequests: pendingBreakGlass,
          blanketClinicalAccess: false
        };
      }
    );
  }

  async getQaBootstrapSummary(actor: SessionActor) {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const auditsRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM audit_events`);
        let openCapas = 0;
        let pendingBreakGlass = 0;
        let confidentialAppeals = 0;
        if (actor.activeTenantId) {
          const capaRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM quality_incidents_capas WHERE status <> 'verified_closed'`);
          openCapas = Number(capaRes.rows[0]?.cnt ?? 0);
          const bgRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM break_glass_requests WHERE status = 'pending'`);
          pendingBreakGlass = Number(bgRes.rows[0]?.cnt ?? 0);
          const appRes = await tx.execute(sql`SELECT count(*)::int AS cnt FROM support_tickets WHERE is_confidential_clinical = true AND status IN ('open', 'in_review')`);
          confidentialAppeals = Number(appRes.rows[0]?.cnt ?? 0);
        }
        return {
          auditEventCount: Number(auditsRes.rows[0]?.cnt ?? 0),
          openCapas,
          pendingBreakGlassApprovals: pendingBreakGlass,
          openConfidentialAppeals: confidentialAppeals
        };
      }
    );
  }

  async createExportJob(
    actor: SessionActor,
    input: {
      id: string;
      exportType: ExportJobRow["exportType"];
      suppressionFloorK: number;
      watermarkText: string;
      payloadCsv: string;
      rowCount: number;
      expiresAtUtc: Date;
    }
  ): Promise<ExportJobRow> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          INSERT INTO async_exports (
            id, tenant_id, requested_by_user_id, requested_role_code, export_type,
            status, suppression_floor_k, watermark_text, payload_csv, row_count,
            expires_at_utc, completed_at_utc
          ) VALUES (
            ${input.id}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, ${input.exportType},
            'ready', ${input.suppressionFloorK}, ${input.watermarkText}, ${input.payloadCsv}, ${input.rowCount},
            ${input.expiresAtUtc.toISOString()}, now()
          )
          RETURNING *
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'EXPORT_CREATED', 'async_export', ${input.id}, ${input.exportType}, ${generateUuidV7()})
        `);
        return mapExport(res.rows[0] as Record<string, unknown>);
      }
    );
  }

  async findExportById(actor: SessionActor, jobId: string): Promise<ExportJobRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT * FROM async_exports WHERE id = ${jobId} LIMIT 1
        `);
        return res.rows[0] ? mapExport(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  /**
   * Dual-Point AuthZ Verification (FR-051):
   * Checks live `tenant_memberships` via `ally_auth_svc` at download time so role changes
   * or revocations between request and download immediately block CSV retrieval!
   */
  async hasActiveMembershipForRole(userId: string, tenantId: string, roleCode: string): Promise<boolean> {
    const authConn = this.dbSvc.getAuthConnection();
    return withAuthServiceTransaction(authConn, { userId, tenantId }, async (tx) => {
      const res = await tx.execute(sql`
        SELECT 1
        FROM tenant_memberships
        WHERE user_id = ${userId}
          AND tenant_id = ${tenantId}
          AND role_code = ${roleCode}
          AND status = 'active'
          AND revoked_at_utc IS NULL
        LIMIT 1
      `);
      return res.rows.length > 0;
    });
  }

  async recordExportDownloadAudit(
    actor: SessionActor,
    jobId: string,
    outcome: "EXPORT_DOWNLOADED" | "EXPORT_DOWNLOAD_REVOKED"
  ): Promise<void> {
    const conn = this.dbSvc.getAppConnection();
    await withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        if (outcome === "EXPORT_DOWNLOADED") {
          await tx.execute(sql`
            UPDATE async_exports
            SET downloaded_count = downloaded_count + 1
            WHERE id = ${jobId}
          `);
        }
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, ${outcome}, 'async_export', ${jobId}, ${outcome}, ${generateUuidV7()})
        `);
      }
    );
  }
}
