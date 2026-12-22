import { boolean, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";

export const importBatches = pgTable("import_batches", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id),
  programmeVersionId: uuid("programme_version_id").notNull(),
  uploadedByUserId: uuid("uploaded_by_user_id")
    .notNull()
    .references(() => users.id),
  mode: text("mode").notNull(),
  totalRows: integer("total_rows").notNull(),
  validRows: integer("valid_rows").notNull(),
  errorRows: integer("error_rows").notNull(),
  errorSummaryJson: jsonb("error_summary_json").$type<unknown[]>().notNull().default([]),
  status: text("status").notNull(),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    userId: uuid("user_id").references(() => users.id),
    orgUnitId: uuid("org_unit_id"),
    importBatchId: uuid("import_batch_id"),
    institutionalRef: text("institutional_ref").notNull(),
    secondaryVerifierHash: text("secondary_verifier_hash").notNull(),
    displayName: text("display_name").notNull(),
    emailNormalized: text("email_normalized"),
    phoneE164: text("phone_e164"),
    eligibilityStatus: text("eligibility_status").notNull().default("pending"),
    eligibilityReason: text("eligibility_reason"),
    accommodationNote: text("accommodation_note"),
    isSynthetic: boolean("is_synthetic").notNull().default(true),
    version: integer("version").notNull().default(1),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_students_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_students_tenant_ref").on(table.tenantId, table.institutionalRef)
  ]
);

export const privacyNotices = pgTable(
  "privacy_notices",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    programmeVersionId: uuid("programme_version_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    title: text("title").notNull(),
    bodyMarkdown: text("body_markdown").notNull(),
    status: text("status").notNull().default("draft"),
    publishedAtUtc: timestamp("published_at_utc", { withTimezone: true }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_privacy_notices_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_privacy_notices_prog_ver").on(table.tenantId, table.programmeVersionId, table.versionNumber)
  ]
);

export const studentAuthorisations = pgTable(
  "student_authorisations",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    studentId: uuid("student_id").notNull(),
    privacyNoticeId: uuid("privacy_notice_id").notNull(),
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => users.id),
    lawfulBasis: text("lawful_basis").notNull(),
    captureMethod: text("capture_method").notNull().default("portal_checkbox"),
    correlationId: uuid("correlation_id").notNull(),
    recordedAtUtc: timestamp("recorded_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_student_auth_tenant_student_notice").on(table.tenantId, table.studentId, table.privacyNoticeId)
  ]
);
