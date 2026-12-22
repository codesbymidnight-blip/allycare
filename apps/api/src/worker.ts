import { realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { createDatabasePool, type DatabaseConnection } from "@ap-care/db";
import { Queue } from "bullmq";
import { loadEnv } from "./shared/config/env.js";
import { createRedactedLogger } from "./shared/observability/logger.js";
import {
  relayPendingOutboxBatch,
  sweepExpiredSessions,
  type OutboxRelayResult,
  type SessionSweepResult
} from "./shared/worker/outbox-relay.service.js";

/**
 * R-03 Closure: BullMQ & PostgreSQL Outbox Relay Worker (BACKGROUND_PROCESSING.md / ARC-010).
 * Runs strictly as `ally_worker` (NOBYPASSRLS) with zero HTTP listener.
 */
export const CANONICAL_QUEUES = [
  "notifications",
  "payment-webhooks",
  "exports",
  "analytics-refresh",
  "file-scan",
  "reconciliation",
  "audit-archival"
] as const;

export interface WorkerTickResult {
  readonly outbox: OutboxRelayResult;
  readonly sessions: SessionSweepResult;
}

export async function runWorkerTick(
  workerConn: DatabaseConnection,
  logger: ReturnType<typeof createRedactedLogger>
): Promise<WorkerTickResult> {
  const outbox = await relayPendingOutboxBatch(workerConn, 25, async (event) => {
    logger.info(
      { eventId: event.id, eventType: event.eventType, aggregateType: event.aggregateType },
      "Dispatched outbox event"
    );
  });
  const sessions = await sweepExpiredSessions(workerConn);
  if (outbox.claimed > 0 || sessions.revokedCount > 0) {
    logger.info({ outbox, sessions }, "Worker tick processed work");
  }
  return { outbox, sessions };
}

async function startWorker(): Promise<void> {
  const env = loadEnv();
  const logger = createRedactedLogger({ level: env.LOG_LEVEL });
  const workerConn = createDatabasePool(env.DATABASE_WORKER_URL, 3);
  const queues = CANONICAL_QUEUES.map(
    (name) => new Queue(name, { connection: { url: env.REDIS_URL } })
  );

  logger.info(
    { queues: CANONICAL_QUEUES, appEnv: env.APP_ENV },
    "AP Care worker started (outbox relay + expired-session sweeper active)"
  );

  let stopping = false;
  const timer = setInterval(() => {
    if (stopping) return;
    void runWorkerTick(workerConn, logger).catch((err: unknown) => {
      logger.error({ err }, "Worker tick failed");
    });
  }, 10_000);

  const shutdown = async () => {
    stopping = true;
    clearInterval(timer);
    await Promise.all(queues.map((q) => q.close().catch(() => undefined)));
    await workerConn.close();
    process.exit(0);
  };

  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());

  await runWorkerTick(workerConn, logger);
}

function isExecutedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return import.meta.url === pathToFileURL(realpathSync(entry)).href;
  } catch {
    return false;
  }
}

if (isExecutedDirectly()) {
  startWorker().catch((err: unknown) => {
    console.error("Worker failed:", err);
    process.exit(1);
  });
}
