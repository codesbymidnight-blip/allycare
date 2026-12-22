import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";

/**
 * M10 — Privacy-Safe Communications & DLQ (Phase 5 / FR-045, WNT-003).
 */
export const notificationTemplates = pgTable(
  "notification_templates",
  {
    id: uuid("id").primaryKey(),
    templateCode: text("template_code").notNull(),
    version: integer("version").notNull().default(1),
    channel: text("channel").notNull(),
    category: text("category").notNull(),
    subjectTemplate: text("subject_template").notNull(),
    bodyTemplate: text("body_template").notNull(),
    status: text("status").notNull().default("draft"),
    createdByUserId: uuid("created_by_user_id")
      .notNull()
      .references(() => users.id),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_notification_templates_code_ver").on(table.templateCode, table.version)]
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    recipientUserId: uuid("recipient_user_id")
      .notNull()
      .references(() => users.id),
    templateId: uuid("template_id").references(() => notificationTemplates.id),
    channel: text("channel").notNull(),
    category: text("category").notNull(),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    status: text("status").notNull().default("queued"),
    attemptCount: integer("attempt_count").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(3),
    lastErrorCode: text("last_error_code"),
    correlationId: uuid("correlation_id"),
    readAtUtc: timestamp("read_at_utc", { withTimezone: true }),
    sentAtUtc: timestamp("sent_at_utc", { withTimezone: true }),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_notifications_tenant_id_id").on(table.tenantId, table.id)]
);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    emailEnabled: boolean("email_enabled").notNull().default(true),
    smsEnabled: boolean("sms_enabled").notNull().default(true),
    inAppEnabled: boolean("in_app_enabled").notNull().default(true),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_notification_prefs_tenant_user").on(table.tenantId, table.userId)]
);
