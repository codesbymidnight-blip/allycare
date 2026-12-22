import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";
import { partnerLabs } from "./m05-provider.js";
import { screeningOrders, specimens } from "./m07-screening.js";

/**
 * M08 — Results, Immutable Versions & Releases Drizzle Schemas.
 * Matches `0005_phase3_clinical_safety.sql`.
 */
export const results = pgTable("results", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  screeningOrderId: uuid("screening_order_id").notNull().references(() => screeningOrders.id),
  studentUserId: uuid("student_user_id").references(() => users.id),
  specimenId: uuid("specimen_id").notNull().references(() => specimens.id),
  stage: text("stage").notNull(),
  performingLabId: uuid("performing_lab_id").notNull().references(() => partnerLabs.id),
  confirmatoryLabId: uuid("confirmatory_lab_id").references(() => partnerLabs.id),
  parentResultId: uuid("parent_result_id"),
  confirmatoryMethod: text("confirmatory_method"),
  workflowStatus: text("workflow_status").notNull().default("draft"),
  currentVersionNumber: integer("current_version_number").notNull().default(1),
  enteredByUserId: uuid("entered_by_user_id").notNull().references(() => users.id),
  primaryAuthoriserUserId: uuid("primary_authoriser_user_id").references(() => users.id),
  secondaryAuthoriserUserId: uuid("secondary_authoriser_user_id").references(() => users.id),
  releasedAtUtc: timestamp("released_at_utc", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const resultVersions = pgTable("result_versions", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  resultId: uuid("result_id").notNull().references(() => results.id),
  screeningOrderId: uuid("screening_order_id").notNull().references(() => screeningOrders.id),
  versionNumber: integer("version_number").notNull(),
  parentVersionId: uuid("parent_version_id"),
  stage: text("stage").notNull(),
  outcomeCode: text("outcome_code").notNull(),
  isAmendment: boolean("is_amendment").notNull().default(false),
  correctionReasonCode: text("correction_reason_code"),
  correctionNote: text("correction_note"),
  clinicalSummary: text("clinical_summary").notNull(),
  authorUserId: uuid("author_user_id").notNull().references(() => users.id),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const resultReleases = pgTable("result_releases", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  resultId: uuid("result_id").notNull().references(() => results.id),
  resultVersionId: uuid("result_version_id").notNull().references(() => resultVersions.id),
  screeningOrderId: uuid("screening_order_id").notNull().references(() => screeningOrders.id),
  recipientScope: text("recipient_scope").notNull(),
  releasedByUserId: uuid("released_by_user_id").notNull().references(() => users.id),
  correlationId: uuid("correlation_id").notNull(),
  releasedAtUtc: timestamp("released_at_utc", { withTimezone: true }).notNull().defaultNow()
});
