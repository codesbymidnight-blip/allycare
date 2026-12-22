import { boolean, integer, jsonb, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";
import { partnerLabs } from "./m05-provider.js";

export const programmes = pgTable(
  "programmes",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    code: text("code").notNull(),
    name: text("name").notNull(),
    programmeType: text("programme_type").notNull(),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_programmes_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_programmes_tenant_code").on(table.tenantId, table.code)
  ]
);

export const programmeVersions = pgTable(
  "programme_versions",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    programmeId: uuid("programme_id").notNull(),
    versionNumber: integer("version_number").notNull(),
    status: text("status").notNull().default("draft"),
    confirmatoryMethod: text("confirmatory_method"),
    requiresDualControlMls: boolean("requires_dual_control_mls").notNull().default(true),
    rescheduleCutoffHours: integer("reschedule_cutoff_hours").notNull().default(24),
    rulesJson: jsonb("rules_json").$type<Record<string, unknown>>().notNull().default({}),
    publishedAtUtc: timestamp("published_at_utc", { withTimezone: true }),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id),
    version: integer("version").notNull().default(1),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_prog_versions_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_prog_versions_prog_ver").on(table.tenantId, table.programmeId, table.versionNumber)
  ]
);

export const programmeLabAssignments = pgTable(
  "programme_lab_assignments",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    programmeVersionId: uuid("programme_version_id").notNull(),
    partnerLabId: uuid("partner_lab_id")
      .notNull()
      .references(() => partnerLabs.id),
    serviceRole: text("service_role").notNull(),
    status: text("status").notNull().default("active"),
    assignedByUserId: uuid("assigned_by_user_id").references(() => users.id),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_prog_lab_assign").on(table.tenantId, table.programmeVersionId, table.partnerLabId, table.serviceRole)
  ]
);
