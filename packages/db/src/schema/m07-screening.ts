import { boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";
import { programmeVersions } from "./m03-programme.js";
import { studentAuthorisations, students } from "./m04-onboarding.js";
import { partnerLabs } from "./m05-provider.js";
import { appointments } from "./m06-scheduling.js";

/**
 * M07 — Screening Coordination & Chain-of-Custody Drizzle Schemas.
 * Matches `0005_phase3_clinical_safety.sql`.
 */
export const screeningOrders = pgTable("screening_orders", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  studentId: uuid("student_id").notNull().references(() => students.id),
  studentUserId: uuid("student_user_id").references(() => users.id),
  programmeVersionId: uuid("programme_version_id").notNull().references(() => programmeVersions.id),
  authorisationId: uuid("authorisation_id").notNull().references(() => studentAuthorisations.id),
  appointmentId: uuid("appointment_id").references(() => appointments.id),
  assignedLabId: uuid("assigned_lab_id").notNull().references(() => partnerLabs.id),
  confirmatoryLabId: uuid("confirmatory_lab_id").references(() => partnerLabs.id),
  status: text("status").notNull().default("created"),
  recollectionCount: integer("recollection_count").notNull().default(0),
  recollectionFeeWaived: boolean("recollection_fee_waived").notNull().default(true),
  isSynthetic: boolean("is_synthetic").notNull().default(true),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const specimens = pgTable("specimens", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  screeningOrderId: uuid("screening_order_id").notNull().references(() => screeningOrders.id),
  partnerLabId: uuid("partner_lab_id").notNull().references(() => partnerLabs.id),
  specimenCode: text("specimen_code").notNull(),
  specimenType: text("specimen_type").notNull().default("urine"),
  sealBarcode: text("seal_barcode"),
  temperatureOk: boolean("temperature_ok"),
  splitSample: boolean("split_sample").notNull().default(false),
  collectionStatus: text("collection_status").notNull().default("assigned"),
  rejectionReasonCode: text("rejection_reason_code"),
  rejectionNote: text("rejection_note"),
  collectedByUserId: uuid("collected_by_user_id").references(() => users.id),
  collectedAtUtc: timestamp("collected_at_utc", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const chainOfCustodyEvents = pgTable("chain_of_custody_events", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  screeningOrderId: uuid("screening_order_id").notNull().references(() => screeningOrders.id),
  specimenId: uuid("specimen_id").notNull().references(() => specimens.id),
  partnerLabId: uuid("partner_lab_id").notNull().references(() => partnerLabs.id),
  eventType: text("event_type").notNull(),
  actorUserId: uuid("actor_user_id").notNull().references(() => users.id),
  sealIntact: boolean("seal_intact"),
  courierRef: text("courier_ref"),
  notes: text("notes"),
  correlationId: uuid("correlation_id").notNull(),
  occurredAtUtc: timestamp("occurred_at_utc", { withTimezone: true }).notNull().defaultNow()
});
