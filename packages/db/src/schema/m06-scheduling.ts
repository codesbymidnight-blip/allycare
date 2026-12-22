import { integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";
import { users } from "./m01-identity.js";
import { partnerLabs } from "./m05-provider.js";

export const slotTemplates = pgTable("slot_templates", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id),
  programmeVersionId: uuid("programme_version_id").notNull(),
  partnerLabId: uuid("partner_lab_id")
    .notNull()
    .references(() => partnerLabs.id),
  labLocationId: uuid("lab_location_id").notNull(),
  dayOfWeekMask: integer("day_of_week_mask").array().notNull(),
  startMinuteWat: integer("start_minute_wat").notNull(),
  endMinuteWat: integer("end_minute_wat").notNull(),
  slotDurationMinutes: integer("slot_duration_minutes").notNull(),
  capacityPerSlot: integer("capacity_per_slot").notNull(),
  blackoutDates: text("blackout_dates").array().notNull().default([]),
  status: text("status").notNull().default("active"),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const appointmentSlots = pgTable(
  "appointment_slots",
  {
    id: uuid("id").primaryKey(),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id),
    programmeVersionId: uuid("programme_version_id").notNull(),
    partnerLabId: uuid("partner_lab_id")
      .notNull()
      .references(() => partnerLabs.id),
    labLocationId: uuid("lab_location_id").notNull(),
    templateId: uuid("template_id"),
    slotStartUtc: timestamp("slot_start_utc", { withTimezone: true }).notNull(),
    slotEndUtc: timestamp("slot_end_utc", { withTimezone: true }).notNull(),
    capacity: integer("capacity").notNull(),
    bookedCount: integer("booked_count").notNull().default(0),
    status: text("status").notNull().default("open"),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [
    unique("uq_slots_tenant_id_id").on(table.tenantId, table.id),
    unique("uq_slots_unique_window").on(table.tenantId, table.labLocationId, table.slotStartUtc)
  ]
);

export const appointments = pgTable("appointments", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id")
    .notNull()
    .references(() => tenants.id),
  studentId: uuid("student_id").notNull(),
  studentUserId: uuid("student_user_id").references(() => users.id),
  programmeVersionId: uuid("programme_version_id").notNull(),
  partnerLabId: uuid("partner_lab_id")
    .notNull()
    .references(() => partnerLabs.id),
  labLocationId: uuid("lab_location_id").notNull(),
  slotId: uuid("slot_id").notNull(),
  rescheduledFromId: uuid("rescheduled_from_id"),
  status: text("status").notNull().default("booked"),
  scheduledStartUtc: timestamp("scheduled_start_utc", { withTimezone: true }).notNull(),
  scheduledEndUtc: timestamp("scheduled_end_utc", { withTimezone: true }).notNull(),
  idempotencyKey: text("idempotency_key"),
  attendanceMarkedByUserId: uuid("attendance_marked_by_user_id").references(() => users.id),
  attendanceMarkedAtUtc: timestamp("attendance_marked_at_utc", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});
