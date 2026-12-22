import { integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";

/**
 * M12 — Append-Only Audit Events & Transactional Outbox (DAT-001, ADR-005).
 * DB role `ally_app_rw` holds SELECT + INSERT ONLY on `audit_events` (NO UPDATE/DELETE!).
 */
export const auditEvents = pgTable("audit_events", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").references(() => tenants.id),
  actorUserId: uuid("actor_user_id"),
  actorRole: text("actor_role").notNull(),
  action: text("action").notNull(),
  resourceType: text("resource_type").notNull(),
  resourceId: text("resource_id"),
  priorState: text("prior_state"),
  newState: text("new_state"),
  reasonCode: text("reason_code"),
  policyVersion: text("policy_version"),
  correlationId: uuid("correlation_id").notNull(),
  metadataJson: jsonb("metadata_json").$type<Record<string, unknown>>().notNull().default({}),
  recordedAtUtc: timestamp("recorded_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const outboxEvents = pgTable("outbox_events", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").references(() => tenants.id),
  eventType: text("event_type").notNull(),
  aggregateType: text("aggregate_type").notNull(),
  aggregateId: uuid("aggregate_id").notNull(),
  correlationId: uuid("correlation_id").notNull(),
  payloadJson: jsonb("payload_json").$type<Record<string, unknown>>().notNull().default({}),
  status: text("status").notNull().default("pending"),
  attemptCount: integer("attempt_count").notNull().default(0),
  nextRetryAtUtc: timestamp("next_retry_at_utc", { withTimezone: true }),
  publishedAtUtc: timestamp("published_at_utc", { withTimezone: true }),
  occurredAtUtc: timestamp("occurred_at_utc", { withTimezone: true }).notNull().defaultNow()
});
