import { Inject, Injectable } from "@nestjs/common";
import { withTenantTransaction } from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";

export interface NotificationRow {
  readonly id: string;
  readonly tenantId: string;
  readonly recipientUserId: string;
  readonly channel: "in_app" | "email" | "sms";
  readonly category: string;
  readonly subject: string;
  readonly body: string;
  readonly status: string;
  readonly attemptCount: number;
  readonly maxAttempts: number;
  readonly lastErrorCode: string | null;
  readonly readAtUtc: string | null;
  readonly sentAtUtc: string | null;
  readonly createdAtUtc: string;
}

function mapRow(r: Record<string, unknown>): NotificationRow {
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    recipientUserId: String(r.recipient_user_id),
    channel: String(r.channel) as "in_app" | "email" | "sms",
    category: String(r.category),
    subject: String(r.subject),
    body: String(r.body),
    status: String(r.status),
    attemptCount: Number(r.attempt_count ?? 0),
    maxAttempts: Number(r.max_attempts ?? 3),
    lastErrorCode: r.last_error_code ? String(r.last_error_code) : null,
    readAtUtc: r.read_at_utc ? new Date(String(r.read_at_utc)).toISOString() : null,
    sentAtUtc: r.sent_at_utc ? new Date(String(r.sent_at_utc)).toISOString() : null,
    createdAtUtc: new Date(String(r.created_at_utc)).toISOString()
  };
}

@Injectable()
export class CommsRepository {
  constructor(@Inject(DatabaseService) private readonly dbSvc: DatabaseService) {}

  async listOwnNotifications(actor: SessionActor): Promise<NotificationRow[]> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT id, tenant_id, recipient_user_id, channel, category, subject, body,
                 status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
          FROM notifications
          WHERE recipient_user_id = ${actor.userId}
          ORDER BY created_at_utc DESC
          LIMIT 50
        `);
        return res.rows.map((r) => mapRow(r as Record<string, unknown>));
      }
    );
  }

  async markRead(actor: SessionActor, id: string): Promise<NotificationRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          UPDATE notifications
          SET status = 'read',
              read_at_utc = COALESCE(read_at_utc, now()),
              updated_at_utc = now()
          WHERE id = ${id}
            AND recipient_user_id = ${actor.userId}
          RETURNING id, tenant_id, recipient_user_id, channel, category, subject, body,
                    status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
        `);
        return res.rows[0] ? mapRow(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  async getPreferences(actor: SessionActor): Promise<{
    emailEnabled: boolean;
    smsEnabled: boolean;
    inAppEnabled: boolean;
  }> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT email_enabled, sms_enabled, in_app_enabled
          FROM notification_preferences
          WHERE user_id = ${actor.userId}
          LIMIT 1
        `);
        const row = res.rows[0];
        if (!row) {
          return { emailEnabled: true, smsEnabled: true, inAppEnabled: true };
        }
        return {
          emailEnabled: Boolean(row.email_enabled),
          smsEnabled: Boolean(row.sms_enabled),
          inAppEnabled: Boolean(row.in_app_enabled)
        };
      }
    );
  }

  async upsertPreferences(
    actor: SessionActor,
    prefs: { emailEnabled: boolean; smsEnabled: boolean; inAppEnabled: boolean }
  ): Promise<{ emailEnabled: boolean; smsEnabled: boolean; inAppEnabled: boolean }> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        await tx.execute(sql`
          INSERT INTO notification_preferences (id, tenant_id, user_id, email_enabled, sms_enabled, in_app_enabled, updated_at_utc)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${prefs.emailEnabled}, ${prefs.smsEnabled}, ${prefs.inAppEnabled}, now())
          ON CONFLICT (tenant_id, user_id) DO UPDATE
          SET email_enabled = EXCLUDED.email_enabled,
              sms_enabled = EXCLUDED.sms_enabled,
              in_app_enabled = EXCLUDED.in_app_enabled,
              updated_at_utc = now()
        `);
        return prefs;
      }
    );
  }

  async createNotification(
    actor: SessionActor,
    input: {
      id: string;
      recipientUserId: string;
      channel: "in_app" | "email" | "sms";
      category: string;
      subject: string;
      body: string;
      status: string;
      attemptCount: number;
      lastErrorCode: string | null;
      correlationId: string;
    }
  ): Promise<NotificationRow> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          INSERT INTO notifications (
            id, tenant_id, recipient_user_id, channel, category, subject, body,
            status, attempt_count, last_error_code, correlation_id, sent_at_utc
          ) VALUES (
            ${input.id}, ${actor.activeTenantId}, ${input.recipientUserId}, ${input.channel},
            ${input.category}, ${input.subject}, ${input.body}, ${input.status},
            ${input.attemptCount}, ${input.lastErrorCode}, ${input.correlationId},
            ${input.status === "delivered" ? new Date().toISOString() : null}
          )
          RETURNING id, tenant_id, recipient_user_id, channel, category, subject, body,
                    status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'COMMS_DISPATCHED', 'notification', ${input.id}, ${input.status}, ${input.correlationId})
        `);
        return mapRow(res.rows[0] as Record<string, unknown>);
      }
    );
  }

  async listDlq(actor: SessionActor): Promise<NotificationRow[]> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT id, tenant_id, recipient_user_id, channel, category, subject, body,
                 status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
          FROM notifications
          WHERE status IN ('dlq', 'failed')
          ORDER BY updated_at_utc DESC
          LIMIT 100
        `);
        return res.rows.map((r) => mapRow(r as Record<string, unknown>));
      }
    );
  }

  async findById(actor: SessionActor, id: string): Promise<NotificationRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          SELECT id, tenant_id, recipient_user_id, channel, category, subject, body,
                 status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
          FROM notifications
          WHERE id = ${id}
          LIMIT 1
        `);
        return res.rows[0] ? mapRow(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }

  async recordRetryResult(
    actor: SessionActor,
    input: { id: string; nextStatus: string; nextAttemptCount: number; lastErrorCode: string | null }
  ): Promise<NotificationRow | null> {
    const conn = this.dbSvc.getAppConnection();
    return withTenantTransaction(
      conn,
      { tenantId: actor.activeTenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const res = await tx.execute(sql`
          UPDATE notifications
          SET status = ${input.nextStatus},
              attempt_count = ${input.nextAttemptCount},
              last_error_code = ${input.lastErrorCode},
              sent_at_utc = CASE WHEN ${input.nextStatus} = 'delivered' THEN now() ELSE sent_at_utc END,
              updated_at_utc = now()
          WHERE id = ${input.id}
          RETURNING id, tenant_id, recipient_user_id, channel, category, subject, body,
                    status, attempt_count, max_attempts, last_error_code, read_at_utc, sent_at_utc, created_at_utc
        `);
        await tx.execute(sql`
          INSERT INTO audit_events (id, tenant_id, actor_user_id, actor_role, action, resource_type, resource_id, new_state, correlation_id)
          VALUES (${generateUuidV7()}, ${actor.activeTenantId}, ${actor.userId}, ${actor.role}, 'COMMS_DLQ_RETRY', 'notification', ${input.id}, ${input.nextStatus}, ${generateUuidV7()})
        `);
        return res.rows[0] ? mapRow(res.rows[0] as Record<string, unknown>) : null;
      }
    );
  }
}
