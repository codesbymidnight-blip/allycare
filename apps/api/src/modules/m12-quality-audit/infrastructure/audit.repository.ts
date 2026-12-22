import { Inject, Injectable } from "@nestjs/common";
import { auditEvents, withTenantTransaction } from "@ap-care/db";
import { and, desc, eq, lt, or } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

export interface AuditCursor {
  readonly recordedAtUtc: string;
  readonly id: string;
}

export function encodeAuditCursor(cursor: AuditCursor): string {
  return Buffer.from(JSON.stringify(cursor), "utf8").toString("base64url");
}

export function decodeAuditCursor(raw: string): AuditCursor | null {
  try {
    const parsed = JSON.parse(Buffer.from(raw, "base64url").toString("utf8")) as Partial<AuditCursor>;
    if (typeof parsed.recordedAtUtc !== "string" || typeof parsed.id !== "string") return null;
    if (Number.isNaN(Date.parse(parsed.recordedAtUtc))) return null;
    return { recordedAtUtc: parsed.recordedAtUtc, id: parsed.id };
  } catch {
    return null;
  }
}

/**
 * M12 Read-only Audit repository strictly executing as `ally_app_rw`.
 * Database RLS enforces SELECT ONLY for QA_AUDITOR and OPS_SUPER_ADMIN.
 */
@Injectable()
export class AuditRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listAuditEvents(
    actor: SessionActor,
    params: {
      readonly limit: number;
      readonly cursor?: AuditCursor | null | undefined;
      readonly correlationId?: string | undefined;
    }
  ) {
    return withTenantTransaction(
      this.appConn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const filters = [];
        if (params.correlationId) {
          filters.push(eq(auditEvents.correlationId, params.correlationId));
        }
        if (params.cursor) {
          const ts = new Date(params.cursor.recordedAtUtc);
          filters.push(
            or(
              lt(auditEvents.recordedAtUtc, ts),
              and(eq(auditEvents.recordedAtUtc, ts), lt(auditEvents.id, params.cursor.id))
            )
          );
        }

        const rows = await tx
          .select({
            id: auditEvents.id,
            tenantId: auditEvents.tenantId,
            actorUserId: auditEvents.actorUserId,
            actorRole: auditEvents.actorRole,
            action: auditEvents.action,
            resourceType: auditEvents.resourceType,
            resourceId: auditEvents.resourceId,
            priorState: auditEvents.priorState,
            newState: auditEvents.newState,
            reasonCode: auditEvents.reasonCode,
            correlationId: auditEvents.correlationId,
            recordedAtUtc: auditEvents.recordedAtUtc
          })
          .from(auditEvents)
          .where(filters.length > 0 ? and(...filters) : undefined)
          .orderBy(desc(auditEvents.recordedAtUtc), desc(auditEvents.id))
          .limit(params.limit + 1);

        const hasMore = rows.length > params.limit;
        const items = hasMore ? rows.slice(0, params.limit) : rows;
        const last = items[items.length - 1];
        const nextCursor =
          hasMore && last
            ? encodeAuditCursor({ recordedAtUtc: last.recordedAtUtc.toISOString(), id: last.id })
            : null;

        return { items, nextCursor };
      }
    );
  }
}
