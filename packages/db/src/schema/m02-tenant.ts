import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";

/**
 * M02 — Tenant & Institution (DATABASE_DESIGN.md / DAT-001)
 */
export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey(),
  code: text("code").notNull().unique(),
  displayName: text("display_name").notNull(),
  institutionType: text("institution_type").notNull(),
  status: text("status").notNull().default("onboarding"),
  displayTimezone: text("display_timezone").notNull().default("Africa/Lagos"),
  isSynthetic: boolean("is_synthetic").notNull().default(false),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow(),
  archivedAtUtc: timestamp("archived_at_utc", { withTimezone: true })
});

export const institutionOrgUnits = pgTable(
  "institution_org_units",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    parentUnitId: uuid("parent_unit_id"),
    unitType: text("unit_type").notNull(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_org_units_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_org_units_tenant_code").on(table.tenantId, table.code)
  ]
);

export const tenantConfigs = pgTable(
  "tenant_configs",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    versionNumber: integer("version_number").notNull(),
    suppressionFloorK: integer("suppression_floor_k").notNull().default(5),
    allowComplementarySuppression: boolean("allow_complementary_suppression").notNull().default(true),
    status: text("status").notNull().default("active"),
    createdByUserId: uuid("created_by_user_id"),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_tenant_configs_tenant_version").on(table.tenantId, table.versionNumber)]
);
