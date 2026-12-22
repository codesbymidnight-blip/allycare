import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import {
  auditEvents,
  feeSchedules,
  invoices,
  ledgerEntries,
  ledgerJournals,
  outboxEvents,
  paymentTransactions,
  reconciliationExceptions,
  refundRequests,
  settlementBatches,
  students,
  webhookEvents,
  withTenantTransaction
} from "@ap-care/db";
import { generateUuidV7 } from "@ap-care/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import { DatabaseService } from "../../../shared/database/database.service.js";
import { getCorrelationId } from "../../../shared/observability/correlation.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import {
  computeProportionalRefundSplitKobo,
  computeSplitKobo,
  type RoundingRecipient,
  type SandboxPspProvider
} from "../domain/finance.policy.js";

function sha256Hex(raw: Buffer | string): string {
  return createHash("sha256").update(raw).digest("hex");
}

@Injectable()
export class FinanceRepository {
  constructor(@Inject(DatabaseService) private readonly dbService: DatabaseService) {}

  private get appConn() {
    return this.dbService.getAppConnection();
  }

  async listFeeSchedules(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      (tx) =>
        tx
          .select()
          .from(feeSchedules)
          .where(eq(feeSchedules.tenantId, tenantId))
          .orderBy(desc(feeSchedules.createdAtUtc))
          .limit(100)
    );
  }

  async createFeeSchedule(
    actor: SessionActor,
    params: {
      readonly programmeVersionId: string;
      readonly grossAmountKobo: bigint;
      readonly labShareBps: number;
      readonly institutionShareBps: number;
      readonly allyCareShareBps: number;
      readonly taxShareBps: number;
      readonly roundingRecipient: RoundingRecipient;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [latest] = await tx
          .select({ versionNumber: feeSchedules.versionNumber })
          .from(feeSchedules)
          .where(
            and(
              eq(feeSchedules.tenantId, tenantId),
              eq(feeSchedules.programmeVersionId, params.programmeVersionId)
            )
          )
          .orderBy(desc(feeSchedules.versionNumber))
          .limit(1);

        // Supersede previous active schedule
        await tx
          .update(feeSchedules)
          .set({ status: "superseded" })
          .where(
            and(
              eq(feeSchedules.tenantId, tenantId),
              eq(feeSchedules.programmeVersionId, params.programmeVersionId),
              eq(feeSchedules.status, "active")
            )
          );

        const id = generateUuidV7();
        const [created] = await tx
          .insert(feeSchedules)
          .values({
            id,
            tenantId,
            programmeVersionId: params.programmeVersionId,
            versionNumber: (latest?.versionNumber ?? 0) + 1,
            currencyCode: "NGN",
            grossAmountKobo: params.grossAmountKobo,
            labShareBps: params.labShareBps,
            institutionShareBps: params.institutionShareBps,
            allyCareShareBps: params.allyCareShareBps,
            taxShareBps: params.taxShareBps,
            roundingRecipient: params.roundingRecipient,
            status: "active",
            createdByUserId: actor.userId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "FEE_SCHEDULE_CREATED",
          resourceType: "fee_schedule",
          resourceId: id,
          newState: "active",
          correlationId: corrId,
          metadataJson: {
            programmeVersionId: params.programmeVersionId,
            grossAmountKobo: params.grossAmountKobo.toString()
          }
        });
        return created!;
      }
    );
  }

  async createStudentInvoice(
    actor: SessionActor,
    params: {
      readonly programmeVersionId: string;
      readonly idempotencyKey?: string | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        if (params.idempotencyKey) {
          const [replay] = await tx
            .select()
            .from(invoices)
            .where(and(eq(invoices.tenantId, tenantId), eq(invoices.idempotencyKey, params.idempotencyKey)))
            .limit(1);
          if (replay) return replay;
        }

        const [student] = await tx
          .select({ id: students.id, userId: students.userId })
          .from(students)
          .where(and(eq(students.tenantId, tenantId), eq(students.userId, actor.userId)))
          .limit(1);
        if (!student) return { kind: "student_missing" as const };

        const [schedule] = await tx
          .select()
          .from(feeSchedules)
          .where(
            and(
              eq(feeSchedules.tenantId, tenantId),
              eq(feeSchedules.programmeVersionId, params.programmeVersionId),
              eq(feeSchedules.status, "active")
            )
          )
          .orderBy(desc(feeSchedules.versionNumber))
          .limit(1);
        if (!schedule) return { kind: "schedule_missing" as const };

        const id = generateUuidV7();
        const [created] = await tx
          .insert(invoices)
          .values({
            id,
            tenantId,
            studentId: student.id,
            studentUserId: actor.userId,
            programmeVersionId: params.programmeVersionId,
            feeScheduleId: schedule.id,
            currencyCode: schedule.currencyCode,
            grossAmountKobo: schedule.grossAmountKobo,
            waiverAmountKobo: 0n,
            totalDueKobo: schedule.grossAmountKobo,
            status: "unpaid",
            idempotencyKey: params.idempotencyKey ?? null
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "INVOICE_CREATED",
          resourceType: "invoice",
          resourceId: id,
          newState: "unpaid",
          correlationId: corrId,
          metadataJson: { feeScheduleId: schedule.id }
        });
        return created!;
      }
    );
  }

  async findInvoiceForStudent(actor: SessionActor, invoiceId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(invoices)
          .where(and(eq(invoices.id, invoiceId), eq(invoices.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async createPaymentTransaction(
    actor: SessionActor,
    params: {
      readonly invoiceId: string;
      readonly providerCode: SandboxPspProvider;
      readonly providerReference: string;
      readonly hostedCheckoutUrl: string;
      readonly expectedAmountKobo: bigint;
      readonly currencyCode: string;
      readonly idempotencyKey?: string | undefined;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        if (params.idempotencyKey) {
          const [replay] = await tx
            .select()
            .from(paymentTransactions)
            .where(
              and(
                eq(paymentTransactions.tenantId, tenantId),
                eq(paymentTransactions.idempotencyKey, params.idempotencyKey)
              )
            )
            .limit(1);
          if (replay) return replay;
        }
        const [created] = await tx
          .insert(paymentTransactions)
          .values({
            id: generateUuidV7(),
            tenantId,
            invoiceId: params.invoiceId,
            studentUserId: actor.userId,
            providerCode: params.providerCode,
            providerReference: params.providerReference,
            hostedCheckoutUrl: params.hostedCheckoutUrl,
            expectedAmountKobo: params.expectedAmountKobo,
            currencyCode: params.currencyCode,
            status: "initiated",
            idempotencyKey: params.idempotencyKey ?? null
          })
          .returning();
        return created!;
      }
    );
  }

  async findPaymentById(actor: SessionActor, txnId: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [row] = await tx
          .select()
          .from(paymentTransactions)
          .where(and(eq(paymentTransactions.id, txnId), eq(paymentTransactions.tenantId, tenantId)))
          .limit(1);
        return row ?? null;
      }
    );
  }

  async recordInvalidWebhook(params: {
    readonly providerCode: string;
    readonly rawBody: Buffer;
  }) {
    const syntheticEventId = `invalid-${sha256Hex(params.rawBody).slice(0, 24)}-${generateUuidV7().slice(-8)}`;
    await withTenantTransaction(this.appConn, { role: "SYSTEM_WORKER" }, async (tx) => {
      await tx
        .insert(webhookEvents)
        .values({
          id: generateUuidV7(),
          tenantId: null,
          providerCode: params.providerCode,
          providerEventId: syntheticEventId,
          providerReference: null,
          signatureValid: false,
          payloadSha256: sha256Hex(params.rawBody),
          processingStatus: "invalid_signature"
        })
        .onConflictDoNothing();
    });
  }

  /**
   * Idempotent webhook settlement inside ONE ACID transaction (DAT-007, DAT-008):
   * - Deduplicates `(provider_code, provider_event_id)` in `webhook_events`.
   * - Locks `payment_transactions` row with `FOR UPDATE` so distinct-event_id replays NEVER double-post!
   * - Posts balanced JRN-1 (Receipt Clearing) & JRN-2 (Split Accrual) atomically.
   */
  async processVerifiedWebhook(params: {
    readonly providerCode: string;
    readonly providerEventId: string;
    readonly providerReference: string;
    readonly capturedAmountKobo: bigint;
    readonly gatewayFeeKobo: bigint;
    readonly gatewayVatKobo: bigint;
    readonly currencyCode: string;
    readonly status: "success" | "failed";
    readonly rawBody: Buffer;
  }) {
    const corrId = getCorrelationId();
    const payloadHash = sha256Hex(params.rawBody);

    return withTenantTransaction(this.appConn, { role: "SYSTEM_WORKER" }, async (tx) => {
      // 1. Atomic webhook_events claim (duplicate delivery returns 200 no-op!)
      const claimed = await tx
        .insert(webhookEvents)
        .values({
          id: generateUuidV7(),
          tenantId: null,
          providerCode: params.providerCode,
          providerEventId: params.providerEventId,
          providerReference: params.providerReference,
          signatureValid: true,
          payloadSha256: payloadHash,
          processingStatus: "processed"
        })
        .onConflictDoNothing()
        .returning({ id: webhookEvents.id });

      if (claimed.length === 0) {
        return { outcome: "duplicate" as const };
      }

      // 2a. Plain SELECT (NO FOR UPDATE) resolves tenant_id under SYSTEM_WORKER.
      const meta = await tx.execute(sql`
        SELECT tenant_id
        FROM payment_transactions
        WHERE provider_reference = ${params.providerReference}
        LIMIT 1
      `);
      const tenantId = (meta.rows[0] as { tenant_id?: string } | undefined)?.tenant_id;
      if (!tenantId) {
        return { outcome: "unknown_reference" as const };
      }

      // 2b. Bind transaction-local tenant_id so pay_txns_update & all child RLS match strictly.
      await tx.execute(sql`SELECT set_config('app.current_tenant_id', ${tenantId}, true)`);

      // 2c. Lock payment transaction row to prevent parallel distinct-event_id double credits!
      const locked = await tx.execute(sql`
        SELECT id, tenant_id, invoice_id, expected_amount_kobo, currency_code, status
        FROM payment_transactions
        WHERE tenant_id = ${tenantId} AND provider_reference = ${params.providerReference}
        FOR UPDATE
      `);
      const txnRow = locked.rows[0] as {
        id: string;
        tenant_id: string;
        invoice_id: string;
        expected_amount_kobo: string;
        currency_code: string;
        status: string;
      } | undefined;

      if (!txnRow) {
        return { outcome: "unknown_reference" as const };
      }

      const expectedKobo = BigInt(txnRow.expected_amount_kobo);

      if (txnRow.status === "verified_paid") {
        return { outcome: "already_settled" as const };
      }

      if (params.status === "failed") {
        await tx
          .update(paymentTransactions)
          .set({ status: "failed", updatedAtUtc: new Date() })
          .where(eq(paymentTransactions.id, txnRow.id));
        return { outcome: "failed" as const };
      }

      // 3. Exact amount + currency check (DAT-007 §2.1)
      if (params.capturedAmountKobo !== expectedKobo || params.currencyCode !== txnRow.currency_code) {
        const varianceKobo = params.capturedAmountKobo - expectedKobo;
        await tx
          .update(paymentTransactions)
          .set({
            status: "amount_mismatch",
            capturedAmountKobo: params.capturedAmountKobo,
            updatedAtUtc: new Date()
          })
          .where(eq(paymentTransactions.id, txnRow.id));
        await tx
          .update(invoices)
          .set({ status: "payment_mismatch", updatedAtUtc: new Date() })
          .where(eq(invoices.id, txnRow.invoice_id));

        await tx.insert(reconciliationExceptions).values({
          id: generateUuidV7(),
          tenantId,
          category: "amount_mismatch",
          severity: "critical",
          varianceKobo,
          providerReference: params.providerReference,
          statementSha256: payloadHash,
          notes: `Expected ${expectedKobo.toString()} ${txnRow.currency_code}, captured ${params.capturedAmountKobo.toString()} ${params.currencyCode}.`,
          status: "open",
          makerUserId: "01950000-0000-7000-8000-000000000105" // system sentinel/ops admin ref
        });

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorRole: "SYSTEM_WORKER",
          action: "PAYMENT_AMOUNT_MISMATCH",
          resourceType: "payment_transaction",
          resourceId: txnRow.id,
          newState: "amount_mismatch",
          correlationId: corrId,
          metadataJson: { varianceKobo: varianceKobo.toString() }
        });

        return { outcome: "amount_mismatch" as const, varianceKobo: varianceKobo.toString() };
      }

      // 4. Load invoice + fee schedule for exact split calculation
      const [inv] = await tx.select().from(invoices).where(eq(invoices.id, txnRow.invoice_id)).limit(1);
      if (!inv) return { outcome: "unknown_reference" as const };

      const [sched] = await tx
        .select()
        .from(feeSchedules)
        .where(eq(feeSchedules.id, inv.feeScheduleId))
        .limit(1);
      if (!sched) return { outcome: "unknown_reference" as const };

      const splitRes = computeSplitKobo({
        grossKobo: expectedKobo,
        labShareBps: sched.labShareBps,
        institutionShareBps: sched.institutionShareBps,
        allyCareShareBps: sched.allyCareShareBps,
        taxShareBps: sched.taxShareBps,
        roundingRecipient: sched.roundingRecipient as RoundingRecipient
      });
      if (!splitRes.ok) {
        throw new Error(splitRes.message);
      }
      const { shares } = splitRes;
      const totalGwFee = params.gatewayFeeKobo + params.gatewayVatKobo;
      const netReceivableKobo = expectedKobo - totalGwFee;

      // Mark transaction & invoice verified_paid
      await tx
        .update(paymentTransactions)
        .set({
          status: "verified_paid",
          capturedAmountKobo: params.capturedAmountKobo,
          gatewayFeeKobo: params.gatewayFeeKobo,
          gatewayVatKobo: params.gatewayVatKobo,
          verifiedAtUtc: new Date(),
          updatedAtUtc: new Date()
        })
        .where(eq(paymentTransactions.id, txnRow.id));

      await tx
        .update(invoices)
        .set({ status: "verified_paid", version: inv.version + 1, updatedAtUtc: new Date() })
        .where(eq(invoices.id, inv.id));

      // JRN-1: Collection / Clearing Receipt (draft -> entries -> posted, checked by deferred trigger!)
      const jrn1Id = generateUuidV7();
      await tx.insert(ledgerJournals).values({
        id: jrn1Id,
        tenantId,
        sourceEventType: "payment_verified",
        sourceEventId: params.providerReference,
        status: "draft",
        description: `Verified payment collection (${params.providerCode})`,
        correlationId: corrId
      });

      const jrn1Entries: Array<typeof ledgerEntries.$inferInsert> = [
        {
          id: generateUuidV7(),
          tenantId,
          journalId: jrn1Id,
          accountCode: "1020",
          componentTag: "NET_SETTLEMENT",
          entrySide: "DEBIT",
          amountKobo: netReceivableKobo,
          counterpartyRef: `psp:${params.providerCode}`
        },
        {
          id: generateUuidV7(),
          tenantId,
          journalId: jrn1Id,
          accountCode: "2000",
          componentTag: "GROSS_AMOUNT",
          entrySide: "CREDIT",
          amountKobo: expectedKobo,
          counterpartyRef: `invoice:${inv.id}`
        }
      ];
      if (params.gatewayFeeKobo > 0n) {
        jrn1Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn1Id,
          accountCode: "5010",
          componentTag: "GATEWAY_FEE",
          entrySide: "DEBIT",
          amountKobo: params.gatewayFeeKobo,
          counterpartyRef: `psp:${params.providerCode}`
        });
      }
      if (params.gatewayVatKobo > 0n) {
        jrn1Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn1Id,
          accountCode: "5015",
          componentTag: "TAXES_LEVIES",
          entrySide: "DEBIT",
          amountKobo: params.gatewayVatKobo,
          counterpartyRef: `psp:${params.providerCode}`
        });
      }
      await tx.insert(ledgerEntries).values(jrn1Entries);
      await tx
        .update(ledgerJournals)
        .set({ status: "posted", postedAtUtc: new Date() })
        .where(eq(ledgerJournals.id, jrn1Id));

      // JRN-2: Contract Split Accrual (draft -> entries -> posted)
      const jrn2Id = generateUuidV7();
      await tx.insert(ledgerJournals).values({
        id: jrn2Id,
        tenantId,
        sourceEventType: "payment_split_accrual",
        sourceEventId: params.providerReference,
        status: "draft",
        description: `Outcome-independent split accrual for invoice ${inv.id}`,
        correlationId: corrId
      });

      const jrn2Entries: Array<typeof ledgerEntries.$inferInsert> = [
        {
          id: generateUuidV7(),
          tenantId,
          journalId: jrn2Id,
          accountCode: "2000",
          componentTag: "GROSS_AMOUNT",
          entrySide: "DEBIT",
          amountKobo: expectedKobo,
          counterpartyRef: `invoice:${inv.id}`
        }
      ];
      if (shares.labKobo > 0n) {
        jrn2Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn2Id,
          accountCode: "2010",
          componentTag: "LAB_PAYABLE",
          entrySide: "CREDIT",
          amountKobo: shares.labKobo,
          counterpartyRef: `programme_version:${inv.programmeVersionId}`
        });
      }
      if (shares.institutionKobo > 0n) {
        jrn2Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn2Id,
          accountCode: "2020",
          componentTag: "INSTITUTION_ALLOCATION",
          entrySide: "CREDIT",
          amountKobo: shares.institutionKobo,
          counterpartyRef: `tenant:${tenantId}`
        });
      }
      if (shares.allyCareKobo > 0n) {
        jrn2Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn2Id,
          accountCode: "4010",
          componentTag: "ALLY_CARE_FEE",
          entrySide: "CREDIT",
          amountKobo: shares.allyCareKobo,
          counterpartyRef: "ap_care"
        });
      }
      if (shares.taxKobo > 0n) {
        jrn2Entries.push({
          id: generateUuidV7(),
          tenantId,
          journalId: jrn2Id,
          accountCode: "2040",
          componentTag: "TAXES_LEVIES",
          entrySide: "CREDIT",
          amountKobo: shares.taxKobo,
          counterpartyRef: "tax_reserve"
        });
      }
      await tx.insert(ledgerEntries).values(jrn2Entries);
      await tx
        .update(ledgerJournals)
        .set({ status: "posted", postedAtUtc: new Date() })
        .where(eq(ledgerJournals.id, jrn2Id));

      await tx.insert(outboxEvents).values({
        id: generateUuidV7(),
        tenantId,
        eventType: "payment.verified",
        aggregateType: "invoice",
        aggregateId: inv.id,
        correlationId: corrId,
        payloadJson: { invoiceId: inv.id, status: "verified_paid" }
      });

      await tx.insert(auditEvents).values({
        id: generateUuidV7(),
        tenantId,
        actorRole: "SYSTEM_WORKER",
        action: "PAYMENT_VERIFIED_AND_POSTED",
        resourceType: "payment_transaction",
        resourceId: txnRow.id,
        newState: "verified_paid",
        correlationId: corrId,
        metadataJson: { journalIds: [jrn1Id, jrn2Id] }
      });

      return { outcome: "settled" as const, journalIds: [jrn1Id, jrn2Id] };
    });
  }

  async listJournalsWithTrialBalance(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const journals = await tx
          .select()
          .from(ledgerJournals)
          .where(eq(ledgerJournals.tenantId, tenantId))
          .orderBy(desc(ledgerJournals.createdAtUtc))
          .limit(100);

        const entries = await tx
          .select()
          .from(ledgerEntries)
          .where(eq(ledgerEntries.tenantId, tenantId))
          .orderBy(ledgerEntries.createdAtUtc);

        let totalDebit = 0n;
        let totalCredit = 0n;
        for (const e of entries) {
          if (e.entrySide === "DEBIT") totalDebit += e.amountKobo;
          else totalCredit += e.amountKobo;
        }

        return {
          trialBalanceDeltaKobo: (totalDebit - totalCredit).toString(),
          totalDebitKobo: totalDebit.toString(),
          totalCreditKobo: totalCredit.toString(),
          journals: journals.map((j) => ({
            ...j,
            entries: entries
              .filter((e) => e.journalId === j.id)
              .map((e) => ({ ...e, amountKobo: e.amountKobo.toString() }))
          }))
        };
      }
    );
  }

  async createRefundRequest(
    actor: SessionActor,
    params: { readonly invoiceId: string; readonly paymentTransactionId: string; readonly amountKobo: bigint; readonly reason: string }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [txn] = await tx
          .select()
          .from(paymentTransactions)
          .where(and(eq(paymentTransactions.id, params.paymentTransactionId), eq(paymentTransactions.tenantId, tenantId)))
          .limit(1);
        if (!txn || txn.invoiceId !== params.invoiceId || txn.status !== "verified_paid") {
          return { kind: "not_found" as const };
        }

        const existingRefunds = await tx
          .select({ amountKobo: refundRequests.amountKobo, status: refundRequests.status })
          .from(refundRequests)
          .where(and(eq(refundRequests.tenantId, tenantId), eq(refundRequests.invoiceId, params.invoiceId)));

        let cumulative = 0n;
        for (const r of existingRefunds) {
          if (r.status === "pending_approval" || r.status === "approved") {
            cumulative += r.amountKobo;
          }
        }
        const captured = txn.capturedAmountKobo ?? 0n;
        if (cumulative + params.amountKobo > captured) {
          return { kind: "exceeds_original" as const, remainingKobo: (captured - cumulative).toString() };
        }

        const id = generateUuidV7();
        const [created] = await tx
          .insert(refundRequests)
          .values({
            id,
            tenantId,
            invoiceId: params.invoiceId,
            paymentTransactionId: params.paymentTransactionId,
            amountKobo: params.amountKobo,
            reason: params.reason,
            status: "pending_approval",
            makerUserId: actor.userId
          })
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "REFUND_REQUESTED",
          resourceType: "refund_request",
          resourceId: id,
          newState: "pending_approval",
          correlationId: corrId,
          metadataJson: { amountKobo: params.amountKobo.toString() }
        });

        return { kind: "ok" as const, refund: created! };
      }
    );
  }

  async decideRefund(
    actor: SessionActor,
    params: { readonly refundId: string; readonly decision: "approved" | "rejected"; readonly decisionNote?: string | undefined }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [req] = await tx
          .select()
          .from(refundRequests)
          .where(and(eq(refundRequests.id, params.refundId), eq(refundRequests.tenantId, tenantId)))
          .limit(1);
        if (!req) return { kind: "not_found" as const };
        if (req.status !== "pending_approval") return { kind: "already_decided" as const };
        if (req.makerUserId === actor.userId) return { kind: "sod_violation" as const };

        if (params.decision === "rejected") {
          const [updated] = await tx
            .update(refundRequests)
            .set({
              status: "rejected",
              checkerUserId: actor.userId,
              decisionNote: params.decisionNote ?? null,
              decidedAtUtc: new Date(),
              updatedAtUtc: new Date()
            })
            .where(eq(refundRequests.id, req.id))
            .returning();
          return { kind: "ok" as const, refund: updated! };
        }

        // Post immutable compensating reversal journal (JRN-SYN-004 pattern)
        const [inv] = await tx.select().from(invoices).where(eq(invoices.id, req.invoiceId)).limit(1);
        const [sched] = await tx.select().from(feeSchedules).where(eq(feeSchedules.id, inv!.feeScheduleId)).limit(1);
        const [txn] = await tx.select().from(paymentTransactions).where(eq(paymentTransactions.id, req.paymentTransactionId)).limit(1);
        const [origSplitJrn] = await tx
          .select()
          .from(ledgerJournals)
          .where(
            and(
              eq(ledgerJournals.tenantId, tenantId),
              eq(ledgerJournals.sourceEventType, "payment_split_accrual"),
              eq(ledgerJournals.sourceEventId, txn!.providerReference)
            )
          )
          .limit(1);

        const origSplit = computeSplitKobo({
          grossKobo: inv!.grossAmountKobo,
          labShareBps: sched!.labShareBps,
          institutionShareBps: sched!.institutionShareBps,
          allyCareShareBps: sched!.allyCareShareBps,
          taxShareBps: sched!.taxShareBps,
          roundingRecipient: sched!.roundingRecipient as RoundingRecipient
        });
        if (!origSplit.ok) throw new Error(origSplit.message);

        const revShares = computeProportionalRefundSplitKobo({
          originalShares: origSplit.shares,
          grossKobo: inv!.grossAmountKobo,
          refundKobo: req.amountKobo,
          roundingRecipient: sched!.roundingRecipient as RoundingRecipient
        });

        const revJrnId = generateUuidV7();
        await tx.insert(ledgerJournals).values({
          id: revJrnId,
          tenantId,
          sourceEventType: "refund_reversal",
          sourceEventId: req.id,
          reversalOfJournalId: origSplitJrn?.id ?? null,
          status: "draft",
          description: `Dual-approved refund reversal (${req.id})`,
          postedByUserId: actor.userId,
          correlationId: corrId
        });

        const revEntries: Array<typeof ledgerEntries.$inferInsert> = [
          {
            id: generateUuidV7(),
            tenantId,
            journalId: revJrnId,
            accountCode: "2050",
            componentTag: "REFUNDS_ADJUSTMENTS",
            entrySide: "CREDIT",
            amountKobo: req.amountKobo,
            counterpartyRef: `refund:${req.id}`
          }
        ];
        if (revShares.labKobo > 0n) {
          revEntries.push({
            id: generateUuidV7(),
            tenantId,
            journalId: revJrnId,
            accountCode: "2010",
            componentTag: "REFUNDS_ADJUSTMENTS",
            entrySide: "DEBIT",
            amountKobo: revShares.labKobo,
            counterpartyRef: `refund:${req.id}`
          });
        }
        if (revShares.institutionKobo > 0n) {
          revEntries.push({
            id: generateUuidV7(),
            tenantId,
            journalId: revJrnId,
            accountCode: "2020",
            componentTag: "REFUNDS_ADJUSTMENTS",
            entrySide: "DEBIT",
            amountKobo: revShares.institutionKobo,
            counterpartyRef: `refund:${req.id}`
          });
        }
        if (revShares.allyCareKobo > 0n) {
          revEntries.push({
            id: generateUuidV7(),
            tenantId,
            journalId: revJrnId,
            accountCode: "4090",
            componentTag: "REFUNDS_ADJUSTMENTS",
            entrySide: "DEBIT",
            amountKobo: revShares.allyCareKobo,
            counterpartyRef: `refund:${req.id}`
          });
        }
        if (revShares.taxKobo > 0n) {
          revEntries.push({
            id: generateUuidV7(),
            tenantId,
            journalId: revJrnId,
            accountCode: "2040",
            componentTag: "TAXES_LEVIES",
            entrySide: "DEBIT",
            amountKobo: revShares.taxKobo,
            counterpartyRef: `refund:${req.id}`
          });
        }
        await tx.insert(ledgerEntries).values(revEntries);
        await tx
          .update(ledgerJournals)
          .set({ status: "posted", postedAtUtc: new Date() })
          .where(eq(ledgerJournals.id, revJrnId));

        const [updated] = await tx
          .update(refundRequests)
          .set({
            status: "approved",
            checkerUserId: actor.userId,
            reversalJournalId: revJrnId,
            decisionNote: params.decisionNote ?? null,
            decidedAtUtc: new Date(),
            updatedAtUtc: new Date()
          })
          .where(eq(refundRequests.id, req.id))
          .returning();

        const totalApprovedRows = await tx
          .select({ amountKobo: refundRequests.amountKobo })
          .from(refundRequests)
          .where(
            and(
              eq(refundRequests.tenantId, tenantId),
              eq(refundRequests.invoiceId, req.invoiceId),
              eq(refundRequests.status, "approved")
            )
          );
        const totalRefunded = totalApprovedRows.reduce((acc, r) => acc + r.amountKobo, 0n);
        const nextInvStatus = totalRefunded >= inv!.grossAmountKobo ? "refunded_full" : "refunded_partial";
        await tx
          .update(invoices)
          .set({ status: nextInvStatus, version: inv!.version + 1, updatedAtUtc: new Date() })
          .where(eq(invoices.id, inv!.id));

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "REFUND_APPROVED_AND_POSTED",
          resourceType: "refund_request",
          resourceId: req.id,
          priorState: "pending_approval",
          newState: "approved",
          correlationId: corrId,
          metadataJson: { reversalJournalId: revJrnId, invoiceStatus: nextInvStatus }
        });

        return { kind: "ok" as const, refund: updated! };
      }
    );
  }

  async runReconciliation(
    actor: SessionActor,
    params: {
      readonly batchRef: string;
      readonly periodStartUtc: Date;
      readonly periodEndUtc: Date;
      readonly bankNetKobo: bigint;
      readonly statementRawText: string;
    }
  ) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    const stmtHash = sha256Hex(params.statementRawText);

    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        // Compute expected net receivable from verified payment transactions inside period
        const txns = await tx
          .select({
            capturedAmountKobo: paymentTransactions.capturedAmountKobo,
            gatewayFeeKobo: paymentTransactions.gatewayFeeKobo,
            gatewayVatKobo: paymentTransactions.gatewayVatKobo
          })
          .from(paymentTransactions)
          .where(and(eq(paymentTransactions.tenantId, tenantId), eq(paymentTransactions.status, "verified_paid")));

        let expectedNetKobo = 0n;
        for (const t of txns) {
          expectedNetKobo += (t.capturedAmountKobo ?? 0n) - t.gatewayFeeKobo - t.gatewayVatKobo;
        }
        const varianceKobo = params.bankNetKobo - expectedNetKobo;
        const batchStatus = varianceKobo === 0n ? "balanced" : "open_exceptions";

        const batchId = generateUuidV7();
        const [batch] = await tx
          .insert(settlementBatches)
          .values({
            id: batchId,
            tenantId,
            batchRef: params.batchRef,
            periodStartUtc: params.periodStartUtc,
            periodEndUtc: params.periodEndUtc,
            statementSha256: stmtHash,
            expectedNetKobo,
            bankNetKobo: params.bankNetKobo,
            varianceKobo,
            status: batchStatus,
            makerUserId: actor.userId
          })
          .returning();

        let exceptionRow = null;
        if (varianceKobo !== 0n) {
          const [exc] = await tx
            .insert(reconciliationExceptions)
            .values({
              id: generateUuidV7(),
              tenantId,
              category: "fee_variance",
              severity: "high",
              varianceKobo,
              statementSha256: stmtHash,
              notes: `3-way batch ${params.batchRef} variance: bank ${params.bankNetKobo.toString()} vs expected ${expectedNetKobo.toString()}.`,
              status: "open",
              makerUserId: actor.userId
            })
            .returning();
          exceptionRow = exc!;
        }

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "RECONCILIATION_RUN_COMPLETED",
          resourceType: "settlement_batch",
          resourceId: batchId,
          newState: batchStatus,
          correlationId: corrId,
          metadataJson: { varianceKobo: varianceKobo.toString() }
        });

        return { batch: batch!, exception: exceptionRow };
      }
    );
  }

  async listExceptions(actor: SessionActor) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      (tx) =>
        tx
          .select()
          .from(reconciliationExceptions)
          .where(eq(reconciliationExceptions.tenantId, tenantId))
          .orderBy(desc(reconciliationExceptions.createdAtUtc))
          .limit(100)
    );
  }

  async resolveException(actor: SessionActor, exceptionId: string, notes: string) {
    const tenantId = actor.activeTenantId!;
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [exc] = await tx
          .select()
          .from(reconciliationExceptions)
          .where(and(eq(reconciliationExceptions.id, exceptionId), eq(reconciliationExceptions.tenantId, tenantId)))
          .limit(1);
        if (!exc) return { kind: "not_found" as const };
        if (exc.makerUserId === actor.userId) return { kind: "sod_violation" as const };
        const [updated] = await tx
          .update(reconciliationExceptions)
          .set({
            status: "resolved",
            checkerUserId: actor.userId,
            notes,
            resolvedAtUtc: new Date(),
            updatedAtUtc: new Date()
          })
          .where(eq(reconciliationExceptions.id, exc.id))
          .returning();
        return { kind: "ok" as const, exception: updated! };
      }
    );
  }

  async approveSettlementBatch(actor: SessionActor, batchId: string) {
    const tenantId = actor.activeTenantId!;
    const corrId = getCorrelationId();
    return withTenantTransaction(
      this.appConn,
      { tenantId, userId: actor.userId, role: actor.role },
      async (tx) => {
        const [batch] = await tx
          .select()
          .from(settlementBatches)
          .where(and(eq(settlementBatches.id, batchId), eq(settlementBatches.tenantId, tenantId)))
          .limit(1);
        if (!batch) return { kind: "not_found" as const };
        if (batch.makerUserId === actor.userId) return { kind: "sod_violation" as const };
        if (batch.varianceKobo !== 0n || batch.status !== "balanced") {
          return { kind: "variance_unresolved" as const, varianceKobo: batch.varianceKobo.toString() };
        }

        const [updated] = await tx
          .update(settlementBatches)
          .set({
            status: "approved_payout",
            checkerUserId: actor.userId,
            approvedAtUtc: new Date(),
            updatedAtUtc: new Date()
          })
          .where(eq(settlementBatches.id, batch.id))
          .returning();

        await tx.insert(auditEvents).values({
          id: generateUuidV7(),
          tenantId,
          actorUserId: actor.userId,
          actorRole: actor.role,
          action: "SETTLEMENT_BATCH_APPROVED",
          resourceType: "settlement_batch",
          resourceId: batch.id,
          priorState: batch.status,
          newState: "approved_payout",
          correlationId: corrId,
          metadataJson: { varianceKobo: "0" }
        });

        return { kind: "ok" as const, batch: updated! };
      }
    );
  }
}
