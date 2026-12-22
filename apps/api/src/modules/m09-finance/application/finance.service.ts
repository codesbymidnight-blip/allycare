import { Inject, Injectable } from "@nestjs/common";
import { ERROR_CODES, generateUuidV7 } from "@ap-care/shared";
import { z } from "zod";
import { DomainError, forbiddenError, notFoundAntiEnumError } from "../../../shared/errors/domain-error.js";
import { PolicyEngine, type SessionActor } from "../../../shared/security/policy.engine.js";
import {
  computeSplitKobo,
  findClientAmountOverrideField,
  findOutcomePricingField,
  findProhibitedCardField,
  ROUNDING_RECIPIENTS,
  SANDBOX_PSP_PROVIDERS
} from "../domain/finance.policy.js";
import { FinanceRepository } from "../infrastructure/finance.repository.js";
import {
  PAYMENT_GATEWAY_PORT,
  type PaymentGatewayPort
} from "../infrastructure/payment-gateway.port.js";

const feeScheduleSchema = z.object({
  programmeVersionId: z.string().uuid(),
  grossAmountKobo: z.string().regex(/^[1-9][0-9]*$/),
  labShareBps: z.number().int().min(0).max(10_000),
  institutionShareBps: z.number().int().min(0).max(10_000),
  allyCareShareBps: z.number().int().min(0).max(10_000),
  taxShareBps: z.number().int().min(0).max(10_000),
  roundingRecipient: z.enum(ROUNDING_RECIPIENTS).default("ALLY_CARE_FEE")
});

const invoiceCreateSchema = z.object({
  programmeVersionId: z.string().uuid()
});

const paymentInitiateSchema = z.object({
  invoiceId: z.string().uuid(),
  providerCode: z.enum(SANDBOX_PSP_PROVIDERS).default("sandbox_paystack")
});

const refundCreateSchema = z.object({
  invoiceId: z.string().uuid(),
  paymentTransactionId: z.string().uuid(),
  amountKobo: z.string().regex(/^[1-9][0-9]*$/),
  reason: z.string().trim().min(5).max(300)
});

const refundDecisionSchema = z.object({
  decision: z.enum(["approved", "rejected"]),
  decisionNote: z.string().trim().max(300).optional()
});

const reconRunSchema = z.object({
  batchRef: z.string().trim().min(3).max(64),
  periodStartUtc: z.string().datetime(),
  periodEndUtc: z.string().datetime(),
  bankNetKobo: z.string().regex(/^[0-9]+$/),
  statementRawText: z.string().min(1).max(100_000)
});

function serializeKobo<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = typeof v === "bigint" ? v.toString() : v;
  }
  return out;
}

@Injectable()
export class FinanceService {
  constructor(
    @Inject(FinanceRepository) private readonly repo: FinanceRepository,
    @Inject(PolicyEngine) private readonly policy: PolicyEngine,
    @Inject(PAYMENT_GATEWAY_PORT) private readonly gateway: PaymentGatewayPort
  ) {}

  async listFeeSchedules(actor: SessionActor) {
    this.policy.assertCan(actor, "finance:fee_schedule_read");
    const rows = await this.repo.listFeeSchedules(actor);
    return rows.map((r) => serializeKobo(r as unknown as Record<string, unknown>));
  }

  async createFeeSchedule(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "finance:fee_schedule_manage");
    const badOutcomeKey = findOutcomePricingField(input);
    if (badOutcomeKey) {
      throw new DomainError({
        code: ERROR_CODES.ERR_OUTCOME_PRICING_FORBIDDEN,
        status: 422,
        title: "Outcome-Linked Pricing Forbidden",
        message: "Fee schedules must never depend on clinical test outcomes."
      });
    }
    const parsed = feeScheduleSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Fee Schedule",
        message: "Fee schedule payload failed validation."
      });
    }
    const grossKobo = BigInt(parsed.data.grossAmountKobo);
    const splitCheck = computeSplitKobo({
      grossKobo,
      labShareBps: parsed.data.labShareBps,
      institutionShareBps: parsed.data.institutionShareBps,
      allyCareShareBps: parsed.data.allyCareShareBps,
      taxShareBps: parsed.data.taxShareBps,
      roundingRecipient: parsed.data.roundingRecipient
    });
    if (!splitCheck.ok) {
      throw new DomainError({
        code: ERROR_CODES.ERR_FEE_SPLIT_IMBALANCE,
        status: 422,
        title: "Fee Split Imbalance",
        message: splitCheck.message
      });
    }

    const created = await this.repo.createFeeSchedule(actor, {
      programmeVersionId: parsed.data.programmeVersionId,
      grossAmountKobo: grossKobo,
      labShareBps: parsed.data.labShareBps,
      institutionShareBps: parsed.data.institutionShareBps,
      allyCareShareBps: parsed.data.allyCareShareBps,
      taxShareBps: parsed.data.taxShareBps,
      roundingRecipient: parsed.data.roundingRecipient
    });
    return serializeKobo(created as unknown as Record<string, unknown>);
  }

  async createInvoice(actor: SessionActor, input: unknown, idempotencyKey?: string) {
    this.policy.assertCan(actor, "finance:invoice_create");
    if (findClientAmountOverrideField(input)) {
      throw new DomainError({
        code: ERROR_CODES.ERR_CLIENT_AMOUNT_REJECTED,
        status: 422,
        title: "Client Amount Rejected",
        message: "Invoice totals are computed strictly server-side from the active fee schedule."
      });
    }
    const parsed = invoiceCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Invoice Request",
        message: "A valid programmeVersionId UUID is required."
      });
    }
    const res = await this.repo.createStudentInvoice(actor, {
      programmeVersionId: parsed.data.programmeVersionId,
      idempotencyKey
    });
    if ("kind" in res) {
      throw new DomainError({
        code: ERROR_CODES.ERR_RESOURCE_NOT_FOUND,
        status: 404,
        title: "Cannot Create Invoice",
        message: res.kind === "student_missing" ? "Student cohort record not found." : "No active fee schedule found."
      });
    }
    return serializeKobo(res as unknown as Record<string, unknown>);
  }

  async initiatePayment(actor: SessionActor, input: unknown, idempotencyKey?: string) {
    this.policy.assertCan(actor, "finance:payment_initiate");
    if (findProhibitedCardField(input)) {
      throw new DomainError({
        code: ERROR_CODES.ERR_CARD_DATA_REJECTED,
        status: 422,
        title: "Card Data Rejected",
        message: "Raw card fields (PAN, CVV, PIN, expiry) are strictly prohibited. Use hosted checkout."
      });
    }
    if (findClientAmountOverrideField(input)) {
      throw new DomainError({
        code: ERROR_CODES.ERR_CLIENT_AMOUNT_REJECTED,
        status: 422,
        title: "Client Amount Rejected",
        message: "Payment amounts are derived strictly server-side from the invoice."
      });
    }
    const parsed = paymentInitiateSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Payment Request",
        message: "A valid invoiceId UUID and sandbox providerCode are required."
      });
    }

    const inv = await this.repo.findInvoiceForStudent(actor, parsed.data.invoiceId);
    if (!inv) throw notFoundAntiEnumError();
    if (inv.status !== "unpaid") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Invoice Not Payable",
        message: `Cannot initiate payment for invoice in state '${inv.status}'.`
      });
    }

    const providerReference = `APSYN-${generateUuidV7().replace(/-/g, "").slice(0, 18).toUpperCase()}`;
    const checkout = await this.gateway.createHostedCheckout({
      providerCode: parsed.data.providerCode,
      providerReference,
      amountKobo: inv.totalDueKobo,
      currencyCode: inv.currencyCode
    });

    const txn = await this.repo.createPaymentTransaction(actor, {
      invoiceId: inv.id,
      providerCode: checkout.providerCode,
      providerReference: checkout.providerReference,
      hostedCheckoutUrl: checkout.hostedCheckoutUrl,
      expectedAmountKobo: inv.totalDueKobo,
      currencyCode: inv.currencyCode,
      idempotencyKey
    });

    return serializeKobo(txn as unknown as Record<string, unknown>);
  }

  async getPaymentStatus(actor: SessionActor, txnId: string) {
    this.policy.assertCan(actor, "finance:payment_read");
    if (!z.string().uuid().safeParse(txnId).success) throw notFoundAntiEnumError();
    const txn = await this.repo.findPaymentById(actor, txnId);
    if (!txn) throw notFoundAntiEnumError();
    this.policy.assertCan(actor, "finance:payment_read", {
      resourceStudentUserId: txn.studentUserId ?? ""
    });
    return serializeKobo(txn as unknown as Record<string, unknown>);
  }

  async handleWebhook(
    providerCode: string,
    rawBody: Buffer,
    signatureHeader: string | undefined
  ) {
    if (!SANDBOX_PSP_PROVIDERS.includes(providerCode as (typeof SANDBOX_PSP_PROVIDERS)[number])) {
      throw notFoundAntiEnumError();
    }
    const valid = this.gateway.verifyWebhookSignature(rawBody, signatureHeader);
    if (!valid) {
      await this.repo.recordInvalidWebhook({ providerCode, rawBody });
      throw new DomainError({
        code: ERROR_CODES.ERR_WEBHOOK_SIGNATURE_INVALID,
        status: 401,
        title: "Invalid Webhook Signature",
        message: "Webhook HMAC signature verification failed."
      });
    }
    const parsed = this.gateway.parseVerifiedWebhook(rawBody);
    if (!parsed) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Webhook Payload",
        message: "Webhook body failed schema parsing."
      });
    }
    return this.repo.processVerifiedWebhook({
      providerCode,
      ...parsed,
      rawBody
    });
  }

  async listJournals(actor: SessionActor) {
    this.policy.assertCan(actor, "finance:ledger_read");
    return this.repo.listJournalsWithTrialBalance(actor);
  }

  async requestRefund(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "finance:refund_request");
    const parsed = refundCreateSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Refund Request",
        message: "invoiceId, paymentTransactionId, positive integer amountKobo, and reason are required."
      });
    }
    const res = await this.repo.createRefundRequest(actor, {
      invoiceId: parsed.data.invoiceId,
      paymentTransactionId: parsed.data.paymentTransactionId,
      amountKobo: BigInt(parsed.data.amountKobo),
      reason: parsed.data.reason
    });
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "exceeds_original") {
      throw new DomainError({
        code: ERROR_CODES.ERR_REFUND_EXCEEDS_ORIGINAL,
        status: 422,
        title: "Refund Exceeds Original Payment",
        message: `Requested refund exceeds remaining refundable balance (${res.remainingKobo} kobo).`
      });
    }
    return serializeKobo(res.refund as unknown as Record<string, unknown>);
  }

  async decideRefund(actor: SessionActor, refundId: string, input: unknown) {
    this.policy.assertCan(actor, "finance:refund_decide");
    if (!z.string().uuid().safeParse(refundId).success) throw notFoundAntiEnumError();
    const parsed = refundDecisionSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Refund Decision",
        message: "decision must be approved or rejected."
      });
    }
    const res = await this.repo.decideRefund(actor, {
      refundId,
      decision: parsed.data.decision,
      decisionNote: parsed.data.decisionNote
    });
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "sod_violation") {
      throw forbiddenError(
        ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION,
        "Maker-Checker violation: refund requester cannot approve or reject their own request."
      );
    }
    if (res.kind === "already_decided") {
      throw new DomainError({
        code: ERROR_CODES.ERR_INVALID_STATE_TRANSITION,
        status: 409,
        title: "Refund Already Decided",
        message: "This refund request has already been finalised."
      });
    }
    return serializeKobo(res.refund as unknown as Record<string, unknown>);
  }

  async runReconciliation(actor: SessionActor, input: unknown) {
    this.policy.assertCan(actor, "finance:reconcile");
    const parsed = reconRunSchema.safeParse(input);
    if (!parsed.success) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Invalid Reconciliation Request",
        message: "batchRef, ISO period bounds, bankNetKobo, and statementRawText are required."
      });
    }
    const res = await this.repo.runReconciliation(actor, {
      batchRef: parsed.data.batchRef,
      periodStartUtc: new Date(parsed.data.periodStartUtc),
      periodEndUtc: new Date(parsed.data.periodEndUtc),
      bankNetKobo: BigInt(parsed.data.bankNetKobo),
      statementRawText: parsed.data.statementRawText
    });
    return {
      batch: serializeKobo(res.batch as unknown as Record<string, unknown>),
      exception: res.exception ? serializeKobo(res.exception as unknown as Record<string, unknown>) : null
    };
  }

  async listExceptions(actor: SessionActor) {
    this.policy.assertCan(actor, "finance:reconcile");
    const rows = await this.repo.listExceptions(actor);
    return rows.map((r) => serializeKobo(r as unknown as Record<string, unknown>));
  }

  async resolveException(actor: SessionActor, id: string, input: unknown) {
    this.policy.assertCan(actor, "finance:reconcile");
    if (!z.string().uuid().safeParse(id).success) throw notFoundAntiEnumError();
    const notes = typeof (input as { notes?: unknown })?.notes === "string"
      ? (input as { notes: string }).notes.trim()
      : "";
    if (notes.length < 3) {
      throw new DomainError({
        code: ERROR_CODES.ERR_VALIDATION_FAILED,
        status: 400,
        title: "Resolution Notes Required",
        message: "notes (>= 3 characters) are required to resolve a reconciliation exception."
      });
    }
    const res = await this.repo.resolveException(actor, id, notes);
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "sod_violation") {
      throw forbiddenError(
        ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION,
        "Maker-Checker violation: exception creator cannot resolve their own exception."
      );
    }
    return serializeKobo(res.exception as unknown as Record<string, unknown>);
  }

  async approveSettlementBatch(actor: SessionActor, batchId: string) {
    this.policy.assertCan(actor, "finance:reconcile");
    if (!z.string().uuid().safeParse(batchId).success) throw notFoundAntiEnumError();
    const res = await this.repo.approveSettlementBatch(actor, batchId);
    if (res.kind === "not_found") throw notFoundAntiEnumError();
    if (res.kind === "sod_violation") {
      throw forbiddenError(
        ERROR_CODES.ERR_DUAL_CONTROL_VIOLATION,
        "Maker-Checker violation: batch creator cannot approve their own payout batch."
      );
    }
    if (res.kind === "variance_unresolved") {
      throw new DomainError({
        code: ERROR_CODES.ERR_RECON_VARIANCE_UNRESOLVED,
        status: 409,
        title: "Reconciliation Variance Unresolved",
        message: `Settlement batch cannot be approved while variance is non-zero (${res.varianceKobo} kobo).`
      });
    }
    return serializeKobo(res.batch as unknown as Record<string, unknown>);
  }
}
