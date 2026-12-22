import { Body, Controller, Get, Headers, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentActor } from "../../../shared/security/actor.decorator.js";
import { AuthGuard } from "../../../shared/security/auth.guard.js";
import { CsrfGuard } from "../../../shared/security/csrf.guard.js";
import type { SessionActor } from "../../../shared/security/policy.engine.js";
import { FinanceService } from "../application/finance.service.js";

@ApiTags("finance")
@Controller("api/v1")
@UseGuards(AuthGuard)
export class FinanceController {
  constructor(@Inject(FinanceService) private readonly service: FinanceService) {}

  @Get("ops/finance/fee-schedules")
  @ApiOperation({ summary: "List configurable kobo fee schedules (FR-040)" })
  listFeeSchedules(@CurrentActor() actor: SessionActor) {
    return this.service.listFeeSchedules(actor);
  }

  @Post("ops/finance/fee-schedules")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Create effective-dated outcome-independent fee schedule (10,000 bps)" })
  createFeeSchedule(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.createFeeSchedule(actor, body);
  }

  @Post("student/invoices")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Create server-computed kobo invoice from active fee schedule (FR-041)" })
  createInvoice(
    @CurrentActor() actor: SessionActor,
    @Body() body: unknown,
    @Headers("idempotency-key") idempotencyKey?: string
  ) {
    return this.service.createInvoice(actor, body, idempotencyKey);
  }

  @Post("student/payments/initiate")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Initiate hosted PSP checkout session (zero raw card data, FR-041)" })
  initiatePayment(
    @CurrentActor() actor: SessionActor,
    @Body() body: unknown,
    @Headers("idempotency-key") idempotencyKey?: string
  ) {
    return this.service.initiatePayment(actor, body, idempotencyKey);
  }

  @Get("student/payments/:txnId/status")
  @ApiOperation({ summary: "Poll server-verified payment status (browser redirect never settles!)" })
  getPaymentStatus(@CurrentActor() actor: SessionActor, @Param("txnId") txnId: string) {
    return this.service.getPaymentStatus(actor, txnId);
  }

  @Get("ops/finance/ledger/journals")
  @ApiOperation({ summary: "List immutable double-entry journals and trial balance delta (FR-043)" })
  listJournals(@CurrentActor() actor: SessionActor) {
    return this.service.listJournals(actor);
  }

  @Post("ops/finance/refunds")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Request partial/full refund (Maker step, FR-044)" })
  requestRefund(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.requestRefund(actor, body);
  }

  @Post("ops/finance/refunds/:id/decision")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Approve/reject refund and post reversal journal (Checker != Maker)" })
  decideRefund(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.decideRefund(actor, id, body);
  }

  @Post("ops/finance/reconciliation/runs")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Execute 3-way reconciliation run against bank statement (DAT-009)" })
  runReconciliation(@CurrentActor() actor: SessionActor, @Body() body: unknown) {
    return this.service.runReconciliation(actor, body);
  }

  @Get("ops/finance/reconciliation/exceptions")
  @ApiOperation({ summary: "List open/resolved reconciliation exceptions" })
  listExceptions(@CurrentActor() actor: SessionActor) {
    return this.service.listExceptions(actor);
  }

  @Patch("ops/finance/reconciliation/exceptions/:id")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Resolve reconciliation exception (Checker != Maker)" })
  resolveException(
    @CurrentActor() actor: SessionActor,
    @Param("id") id: string,
    @Body() body: unknown
  ) {
    return this.service.resolveException(actor, id, body);
  }

  @Post("ops/finance/settlement-batches/:id/approve")
  @UseGuards(CsrfGuard)
  @ApiOperation({ summary: "Approve payout batch (requires 0 kobo variance & Checker != Maker)" })
  approveSettlementBatch(@CurrentActor() actor: SessionActor, @Param("id") id: string) {
    return this.service.approveSettlementBatch(actor, id);
  }
}
