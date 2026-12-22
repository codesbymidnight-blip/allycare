import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { users } from "./m01-identity.js";

export const partnerLabs = pgTable("partner_labs", {
  id: uuid("id").primaryKey(),
  code: text("code").notNull().unique(),
  legalName: text("legal_name").notNull(),
  displayName: text("display_name").notNull(),
  status: text("status").notNull().default("onboarding"),
  supportsPrimary: boolean("supports_primary").notNull().default(false),
  supportsConfirmatory: boolean("supports_confirmatory").notNull().default(false),
  isSynthetic: boolean("is_synthetic").notNull().default(false),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const labLocations = pgTable(
  "lab_locations",
  {
    id: uuid("id").primaryKey(),
    partnerLabId: uuid("partner_lab_id")
      .notNull()
      .references(() => partnerLabs.id),
    code: text("code").notNull().unique(),
    name: text("name").notNull(),
    addressLine: text("address_line").notNull(),
    stateCode: text("state_code").notNull(),
    status: text("status").notNull().default("active"),
    version: integer("version").notNull().default(1),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
  },
  (table) => [unique("uq_lab_locations_lab_id_id").on(table.partnerLabId, table.id)]
);

export const providerCredentials = pgTable("provider_credentials", {
  id: uuid("id").primaryKey(),
  partnerLabId: uuid("partner_lab_id")
    .notNull()
    .references(() => partnerLabs.id),
  credentialType: text("credential_type").notNull(),
  licenceNumber: text("licence_number").notNull(),
  evidenceStorageKey: text("evidence_storage_key"),
  verificationStatus: text("verification_status").notNull().default("pending"),
  submittedByUserId: uuid("submitted_by_user_id")
    .notNull()
    .references(() => users.id),
  verifiedByUserId: uuid("verified_by_user_id").references(() => users.id),
  verifiedAtUtc: timestamp("verified_at_utc", { withTimezone: true }),
  expiresAtUtc: timestamp("expires_at_utc", { withTimezone: true }).notNull(),
  rejectionReason: text("rejection_reason"),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});
