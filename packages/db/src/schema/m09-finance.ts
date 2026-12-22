import { bigint, boolean, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { users } from "./m01-identity.js";
import { tenants } from "./m02-tenant.js";
import { programmeVersions } from "./m03-programme.js";
import { students } from "./m04-onboarding.js";

/**
 * M09 — Financial Integrity, Invoices, PSP Webhooks & Double-Entry Ledger Drizzle Schemas.
 * Matches `0006_phase4_finance_ledger.sql`. All monetary columns use `bigint` (`mode: "bigint"`).
 */
export const chartOfAccounts = pgTable("chart_of_accounts", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  accountType: text("account_type").notNull(),
  normalBalance: text("normal_balance").notNull(),
  isPassThrough: boolean("is_pass_through").notNull().default(false),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const feeSchedules = pgTable("fee_schedules", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  programmeVersionId: uuid("programme_version_id").notNull().references(() => programmeVersions.id),
  versionNumber: integer("version_number").notNull(),
  currencyCode: text("currency_code").notNull().default("NGN"),
  grossAmountKobo: bigint("gross_amount_kobo", { mode: "bigint" }).notNull(),
  labShareBps: integer("lab_share_bps").notNull(),
  institutionShareBps: integer("institution_share_bps").notNull(),
  allyCareShareBps: integer("ally_care_share_bps").notNull(),
  taxShareBps: integer("tax_share_bps").notNull(),
  roundingRecipient: text("rounding_recipient").notNull().default("ALLY_CARE_FEE"),
  status: text("status").notNull().default("active"),
  effectiveFromUtc: timestamp("effective_from_utc", { withTimezone: true }).notNull().defaultNow(),
  createdByUserId: uuid("created_by_user_id").notNull().references(() => users.id),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const invoices = pgTable("invoices", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  studentId: uuid("student_id").notNull().references(() => students.id),
  studentUserId: uuid("student_user_id").references(() => users.id),
  programmeVersionId: uuid("programme_version_id").notNull().references(() => programmeVersions.id),
  feeScheduleId: uuid("fee_schedule_id").notNull().references(() => feeSchedules.id),
  currencyCode: text("currency_code").notNull().default("NGN"),
  grossAmountKobo: bigint("gross_amount_kobo", { mode: "bigint" }).notNull(),
  waiverAmountKobo: bigint("waiver_amount_kobo", { mode: "bigint" }).notNull().default(0n),
  totalDueKobo: bigint("total_due_kobo", { mode: "bigint" }).notNull(),
  waiverFundingSource: text("waiver_funding_source"),
  status: text("status").notNull().default("unpaid"),
  idempotencyKey: text("idempotency_key"),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const paymentTransactions = pgTable("payment_transactions", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id),
  studentUserId: uuid("student_user_id").references(() => users.id),
  providerCode: text("provider_code").notNull(),
  providerReference: text("provider_reference").notNull(),
  hostedCheckoutUrl: text("hosted_checkout_url").notNull(),
  currencyCode: text("currency_code").notNull().default("NGN"),
  expectedAmountKobo: bigint("expected_amount_kobo", { mode: "bigint" }).notNull(),
  capturedAmountKobo: bigint("captured_amount_kobo", { mode: "bigint" }),
  gatewayFeeKobo: bigint("gateway_fee_kobo", { mode: "bigint" }).notNull().default(0n),
  gatewayVatKobo: bigint("gateway_vat_kobo", { mode: "bigint" }).notNull().default(0n),
  status: text("status").notNull().default("initiated"),
  idempotencyKey: text("idempotency_key"),
  verifiedAtUtc: timestamp("verified_at_utc", { withTimezone: true }),
  version: integer("version").notNull().default(1),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const webhookEvents = pgTable("webhook_events", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").references(() => tenants.id),
  providerCode: text("provider_code").notNull(),
  providerEventId: text("provider_event_id").notNull(),
  providerReference: text("provider_reference"),
  signatureValid: boolean("signature_valid").notNull(),
  payloadSha256: text("payload_sha256").notNull(),
  processingStatus: text("processing_status").notNull(),
  receivedAtUtc: timestamp("received_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const ledgerJournals = pgTable("ledger_journals", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  sourceEventType: text("source_event_type").notNull(),
  sourceEventId: text("source_event_id").notNull(),
  reversalOfJournalId: uuid("reversal_of_journal_id"),
  status: text("status").notNull().default("draft"),
  description: text("description").notNull(),
  postedByUserId: uuid("posted_by_user_id").references(() => users.id),
  correlationId: uuid("correlation_id").notNull(),
  postedAtUtc: timestamp("posted_at_utc", { withTimezone: true }),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const ledgerEntries = pgTable("ledger_entries", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  journalId: uuid("journal_id").notNull().references(() => ledgerJournals.id),
  accountCode: text("account_code").notNull().references(() => chartOfAccounts.code),
  componentTag: text("component_tag").notNull(),
  entrySide: text("entry_side").notNull(),
  amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
  counterpartyRef: text("counterparty_ref").notNull(),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const refundRequests = pgTable("refund_requests", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  invoiceId: uuid("invoice_id").notNull().references(() => invoices.id),
  paymentTransactionId: uuid("payment_transaction_id").notNull().references(() => paymentTransactions.id),
  amountKobo: bigint("amount_kobo", { mode: "bigint" }).notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending_approval"),
  makerUserId: uuid("maker_user_id").notNull().references(() => users.id),
  checkerUserId: uuid("checker_user_id").references(() => users.id),
  reversalJournalId: uuid("reversal_journal_id").references(() => ledgerJournals.id),
  decisionNote: text("decision_note"),
  decidedAtUtc: timestamp("decided_at_utc", { withTimezone: true }),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const reconciliationExceptions = pgTable("reconciliation_exceptions", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  varianceKobo: bigint("variance_kobo", { mode: "bigint" }).notNull(),
  providerReference: text("provider_reference"),
  statementSha256: text("statement_sha256"),
  notes: text("notes"),
  status: text("status").notNull().default("open"),
  resolutionJournalId: uuid("resolution_journal_id").references(() => ledgerJournals.id),
  makerUserId: uuid("maker_user_id").notNull().references(() => users.id),
  checkerUserId: uuid("checker_user_id").references(() => users.id),
  resolvedAtUtc: timestamp("resolved_at_utc", { withTimezone: true }),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});

export const settlementBatches = pgTable("settlement_batches", {
  id: uuid("id").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id),
  batchRef: text("batch_ref").notNull(),
  periodStartUtc: timestamp("period_start_utc", { withTimezone: true }).notNull(),
  periodEndUtc: timestamp("period_end_utc", { withTimezone: true }).notNull(),
  statementSha256: text("statement_sha256").notNull(),
  expectedNetKobo: bigint("expected_net_kobo", { mode: "bigint" }).notNull(),
  bankNetKobo: bigint("bank_net_kobo", { mode: "bigint" }).notNull(),
  varianceKobo: bigint("variance_kobo", { mode: "bigint" }).notNull(),
  status: text("status").notNull().default("draft"),
  makerUserId: uuid("maker_user_id").notNull().references(() => users.id),
  checkerUserId: uuid("checker_user_id").references(() => users.id),
  approvedAtUtc: timestamp("approved_at_utc", { withTimezone: true }),
  createdAtUtc: timestamp("created_at_utc", { withTimezone: true }).notNull().defaultNow(),
  updatedAtUtc: timestamp("updated_at_utc", { withTimezone: true }).notNull().defaultNow()
});
