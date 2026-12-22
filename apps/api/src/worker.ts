import { Queue } from "bullmq";
import { loadEnv } from "./shared/config/env.js";
import { createRedactedLogger } from "./shared/observability/logger.js";

/**
 * Phase 1 BullMQ worker entrypoint skeleton (BACKGROUND_PROCESSING.md / ARC-010).
 * Defines canonical queue names without running HTTP listeners.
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

async function startWorker(): Promise<void> {
  const env = loadEnv();
  const logger = createRedactedLogger({ level: env.LOG_LEVEL });
  logger.info({ queues: CANONICAL_QUEUES, appEnv: env.APP_ENV }, "AP Care worker skeleton ready (awaiting Phase 2+ job processors)");
  // Keep Redis queue registry reference typed cleanly without auto-connecting on unit import.
  void Queue;
}

startWorker().catch((err: unknown) => {
  console.error("Worker failed:", err);
  process.exit(1);
});
