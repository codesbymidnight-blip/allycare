import { integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";

/**
 * M11 — Dashboards, k-Suppressed Analytics & Dual-Checked Async Exports (Phase 5 / FR-051).
 */
export const asyncExports = pgTable(
  "async_exports",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    requestedByUserId: uuid("requested_by_user_id")
      .notNull()
      .references(() => users.id),
    requestedRoleCode: text("requested_role_code").notNull(),
    exportType: text("export_type").notNull(),
    status: text("status").notNull().default("queued"),
    suppressionFloorK: integer("suppression_floor_k").notNull().default(5),
    watermarkText: text("watermark_text").notNull(),
    payloadCsv: text("payload_csv"),
    rowCount: integer("row_count").notNull().default(0),
    expiresAtUtc: timestamp("expires_at_utc", { withTimezone: true }).notNull(),
    downloadedCount: integer("downloaded_count").notNull().default(0),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    completedAtUtc: timestamp("completed_at_utc", { withTimezone: true })
  },
  (table) => [unique("uq_async_exports_tenant_id_id").on(table.tenantId, table.id)]
);
