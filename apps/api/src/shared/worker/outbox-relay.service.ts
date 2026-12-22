import { sql } from "drizzle-orm";
import { withWorkerTransaction, type DatabaseConnection } from "@ap-care/db";

export interface OutboxRelayResult {
  readonly claimed: number;
  readonly published: number;
  readonly failed: number;
}

export interface SessionSweepResult {
  readonly revokedCount: number;
}

const MAX_OUTBOX_ATTEMPTS = 5;

/**
 * R-03 Closure: Durable PostgreSQL outbox relay & expired-session sweeper.
 * Runs strictly under `ally_worker` (NOBYPASSRLS) with `SYSTEM_WORKER` tx context.
 * Uses `FOR UPDATE SKIP LOCKED` so concurrent worker replicas never double-dispatch events.
 */
export async function relayPendingOutboxBatch(
  workerConn: DatabaseConnection,
  batchSize = 25,
  dispatcher?: (event: {
    readonly id: string;
    readonly tenantId: string | null;
    readonly eventType: string;
    readonly aggregateType: string;
    readonly aggregateId: string;
    readonly payloadJson: Record<string, unknown>;
  }) => Promise<void>
): Promise<OutboxRelayResult> {
  return withWorkerTransaction(workerConn, async (tx) => {
    const claimedRes = await tx.execute(sql`
      SELECT id, tenant_id, event_type, aggregate_type, aggregate_id, payload_json, attempt_count
      FROM outbox_events
      WHERE status = 'pending'
      ORDER BY occurred_at_utc ASC
      LIMIT ${batchSize}
      FOR UPDATE SKIP LOCKED
    `);

    let published = 0;
    let failed = 0;

    for (const row of claimedRes.rows) {
      const id = String(row.id);
      const nextAttempts = Number(row.attempt_count ?? 0) + 1;
      try {
        if (dispatcher) {
          await dispatcher({
            id,
            tenantId: row.tenant_id ? String(row.tenant_id) : null,
            eventType: String(row.event_type),
            aggregateType: String(row.aggregate_type),
            aggregateId: String(row.aggregate_id),
            payloadJson: (row.payload_json ?? {}) as Record<string, unknown>
          });
        }
        await tx.execute(sql`
          UPDATE outbox_events
          SET status = 'published',
              attempt_count = ${nextAttempts},
              published_at_utc = now()
          WHERE id = ${id}
        `);
        published += 1;
      } catch {
        const nextStatus = nextAttempts >= MAX_OUTBOX_ATTEMPTS ? "failed" : "pending";
        await tx.execute(sql`
          UPDATE outbox_events
          SET status = ${nextStatus},
              attempt_count = ${nextAttempts},
              next_retry_at_utc = now() + interval '60 seconds'
          WHERE id = ${id}
        `);
        failed += 1;
      }
    }

    return { claimed: claimedRes.rows.length, published, failed };
  });
}

/**
 * Marks expired active auth sessions as revoked (zero DELETE — preserves audit trail).
 */
export async function sweepExpiredSessions(workerConn: DatabaseConnection): Promise<SessionSweepResult> {
  return withWorkerTransaction(workerConn, async (tx) => {
    const res = await tx.execute(sql`
      UPDATE auth_sessions
      SET revoked_at_utc = now(),
          revoke_reason = 'expired_swept'
      WHERE expires_at_utc <= now()
        AND revoked_at_utc IS NULL
      RETURNING id
    `);
    return { revokedCount: res.rows.length };
  });
}
