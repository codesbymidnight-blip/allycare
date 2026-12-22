import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";
import { partnerLabs } from "./m05-provider.js";

/**
 * M12 — Support/Confidential Appeals, Quality Incidents/CAPA (FR-054) & Break-Glass (FR-055).
 */
export const supportTickets = pgTable(
  "support_tickets",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    requesterUserId: uuid("requester_user_id")
      .notNull()
      .references(() => users.id),
    category: text("category").notNull(),
    isConfidentialClinical: boolean("is_confidential_clinical").notNull().default(false),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    status: text("status").notNull().default("open"),
    priority: text("priority").notNull().default("normal"),
    assignedToUserId: uuid("assigned_to_user_id").references(() => users.id),
    resolutionNote: text("resolution_note"),
    slaDueAtUtc: timestamp("sla_due_at_utc", { withTimezone: true }).notNull(),
    resolvedAtUtc: timestamp("resolved_at_utc", { withTimezone: true }),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_support_tickets_tenant_id_id").on(table.tenantId, table.id)]
);

export const qualityIncidentsCapas = pgTable(
  "quality_incidents_capas",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    partnerLabId: uuid("partner_lab_id").references(() => partnerLabs.id),
    incidentType: text("incident_type").notNull(),
    severity: text("severity").notNull(),
    title: text("title").notNull(),
    rootCause: text("root_cause"),
    correctiveAction: text("corrective_action"),
    evidenceObjectRef: text("evidence_object_ref"),
    status: text("status").notNull().default("open"),
    ownerUserId: uuid("owner_user_id")
      .notNull()
      .references(() => users.id),
    verifierUserId: uuid("verifier_user_id").references(() => users.id),
    verifiedAtUtc: timestamp("verified_at_utc", { withTimezone: true }),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_quality_incidents_tenant_id_id").on(table.tenantId, table.id)]
);

export const breakGlassRequests = pgTable(
  "break_glass_requests",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    requesterUserId: uuid("requester_user_id")
      .notNull()
      .references(() => users.id),
    approverUserId: uuid("approver_user_id").references(() => users.id),
    targetResourceType: text("target_resource_type").notNull(),
    targetResourceId: uuid("target_resource_id").notNull(),
    justification: text("justification").notNull(),
    status: text("status").notNull().default("pending"),
    durationMinutes: integer("duration_minutes").notNull(),
    approvedAtUtc: timestamp("approved_at_utc", { withTimezone: true }),
    expiresAtUtc: timestamp("expires_at_utc", { withTimezone: true }),
    decisionNote: text("decision_note"),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_break_glass_tenant_id_id").on(table.tenantId, table.id)]
);
