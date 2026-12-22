import { boolean, integer, pgTable, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { tenants } from "./m02-tenant.js";

/**
 * M01 — Identity & Membership (DATABASE_DESIGN.md / DAT-001)
 */
export const users = pgTable("users", {
  id: uuid("id").primaryKey(),
  emailNormalized: text("email_normalized").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  displayName: text("display_name").notNull(),
  status: text("status").notNull().default("active"),
  mfaEnabled: boolean("mfa_enabled").notNull().default(false),
  mfaSecretRef: text("mfa_secret_ref"),
  failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
  lockedUntilUtc: timestamp("locked_until_utc", { withTimezone: true }),
  isSynthetic: boolean("is_synthetic").notNull().default(false),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const authSessions = pgTable("auth_sessions", {
  id: uuid("id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id),
  activeMembershipId: uuid("active_membership_id"),
  activeTenantId: uuid("active_tenant_id").references(() => tenants.id),
  activeRole: text("active_role").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  mfaVerifiedAtUtc: timestamp("mfa_verified_at_utc", { withTimezone: true }),
  lastSeenAtUtc: timestamp("last_seen_at_utc", { withTimezone: true }).notNull().defaultNow(),
  expiresAtUtc: timestamp("expires_at_utc", { withTimezone: true }).notNull(),
  revokedAtUtc: timestamp("revoked_at_utc", { withTimezone: true }),
  revokeReason: text("revoke_reason"),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const tenantMemberships = pgTable(
  "tenant_memberships",
  {
    id: uuid("id").primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    tenantId: uuid("tenant_id").references(() => tenants.id),
    providerLabId: uuid("provider_lab_id"),
    roleCode: text("role_code").notNull(),
    status: text("status").notNull().default("active"),
    grantedByUserId: uuid("granted_by_user_id"),
    createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
    revokedAtUtc: timestamp("revoked_at_utc", { withTimezone: true })
  },
  (table) => [
    unique("uq_memberships_user_tenant_role").on(table.userId, table.tenantId, table.roleCode)
  ]
);
