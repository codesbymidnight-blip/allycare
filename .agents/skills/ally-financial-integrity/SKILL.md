---
name: ally-financial-integrity
description: "Governs Ally Care's immutable double-entry kobo ledger (ADR-008), configurable fee schedules, ring-fenced pass-through accounting, multi-PSP webhook verification, settlement payouts, refunds, and daily reconciliation."
---

# Ally Care — Financial Integrity Skill

## Purpose

Ensure every Naira and kobo flowing through Ally Care is **mathematically balanced, strictly segregated, immutable, idempotent, outcome-independent, and auditable** across multiple Nigerian payment gateways (`Paystack`, `Monnify`, `Flutterwave`, `Remita`) without ever hardcoding historic pilot pricing or mixing pass-through funds with operating cash.

## When to Use (Trigger Conditions)

- Designing or auditing `fee_schedules`, split formulas, chart of accounts, or journal postings (`ledger_journals`, `ledger_entries`).
- Specifying PSP checkout flows, signed webhook verification, server-to-server (S2S) re-verification, idempotency, retries, refunds, or chargebacks.
- Working on lab/institution settlement batches, payout approvals (maker-checker), or daily/monthly reconciliation workflows.
- Reviewing unit economics, VAT/WHT/EMTL/stamp-duty placeholders, or confirming zero outcome-linked pricing.

## Required Reading (Doc References)

- [`FINANCIAL_LEDGER_DESIGN.md`](../../../docs/08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md) — CoA, invariants, worked synthetic journal example.
- [`PAYMENT_ARCHITECTURE.md`](../../../docs/08-data-and-integrations/PAYMENT_ARCHITECTURE.md) — hosted checkout, multi-PSP adapter, webhook security.
- [`FINANCIAL_RECONCILIATION.md`](../../../docs/08-data-and-integrations/FINANCIAL_RECONCILIATION.md) — exception queue & close controls.
- [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../../../docs/12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md) & [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../../../docs/12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md).
- [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../../../docs/12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md).
- [`PRICING_FRAMEWORK.md`](../../../docs/02-business-strategy/PRICING_FRAMEWORK.md) & [`REVENUE_MODEL.md`](../../../docs/02-business-strategy/REVENUE_MODEL.md).

## Step-by-Step Procedure

1. **Enforce core ledger invariants (`FR-043`, `NFR-017`):**
   - Use **`amount_kobo BIGINT > 0`** with explicit `entry_side IN ('DEBIT', 'CREDIT')` — **never** floating-point (`NUMERIC`/`FLOAT` misuse) and never negative amounts.
   - Assert **`SUM(DEBIT amount_kobo) == SUM(CREDIT amount_kobo)`** with `≥ 2` lines before commit (deferred DB constraint trigger pattern).
   - Treat posted journals as **strictly immutable** (no `UPDATE`/`DELETE`); correct errors, refunds, or chargebacks exclusively via **compensating reversal journals** referencing `reversal_of_journal_id`.
2. **Tag every line using the canonical 8-component taxonomy:** `GROSS_AMOUNT`, `TAXES_LEVIES`, `GATEWAY_FEE`, `LAB_PAYABLE`, `ALLY_CARE_FEE`, `INSTITUTION_ALLOCATION`, `REFUNDS_ADJUSTMENTS`, or `NET_SETTLEMENT`.
3. **Preserve ring-fenced cash segregation:** Route partner lab payables (`2010`), institution allocations (`2020`), confirmatory reserves (`2030`), taxes (`2040`), refunds (`2050`), and chargebacks (`2060`) exclusively through dedicated liability accounts and **Ring-Fenced Settlement Cash (`1010`)** — completely separate from **Ally Care Operating Cash (`1030`)**.
4. **Verify deterministic odd-kobo rounding:** When percentage splits use basis points (`*_bps` summing to `10000`), calculate `floor(gross_kobo * bps / 10000)` and route any `1–2 kobo` remainder to the contract-designated rounding account so `SUM(shares) === gross_kobo` with **`0 kobo` variance**.
5. **Harden payment flows (`ADR-009`):**
   - Hosted PSP checkout only — **zero raw card fields (PCI scope avoided)**.
   - Verify HMAC webhook signature on raw request body + check timestamp/replay + **perform S2S verify call** checking exact `reference`, `currency == NGN`, and `amount_kobo == invoice.amount_kobo` before marking paid or posting journals.
   - Enforce `UNIQUE` idempotency keys on webhooks, payments, refunds, and payouts so retries/replays never double-post or double-payout.
6. **Verify outcome-neutrality (`SRC-001` §3):** Confirm zero columns, conditions, fee formulas, or bonus rules reference clinical results (`presumptive_positive`, `confirmed_positive`, `negative`, etc.).
7. **Require dual control & reconciliation:** Maker-checker approval for settlement payouts, manual adjustments, and refunds above policy threshold; automated daily PSP-statement vs. ledger reconciliation flagging variances into an exception queue — **no silent auto-write-offs**.
8. **Flag Nigerian tax/accounting sign-off (`FIN-001`):** Note that agent vs. principal revenue recognition, VAT (7.5%), WHT, and EMTL/stamp duty treatments **must** be confirmed in writing by a qualified Nigerian Chartered Accountant / Tax Practitioner before live invoicing.

## Hard Guardrails / Prohibitions

- **Never** hardcode historic AE-FUNAI `₦30,000` pricing or `30/70` revenue split as defaults (`DEC-004`).
- **Never** present synthetic worked-example figures (e.g., `₦20,000`) as quoted or market pricing.
- **Never** tie Ally Care fees, lab payouts, institutional allocations, or staff incentives to positive/negative test outcomes.
- **Never** trust browser redirect query params (`?status=success`) to mark an invoice paid or unlock appointment fulfilment.
- **Never** hardcode a single PSP SDK inside domain logic — preserve `PaymentProviderPort` swappability (Paystack, Monnify, Flutterwave, Remita).
- **Never** present ledger/accounting notes as formal Nigerian tax or audit advice.

## Expected Outputs

- Balanced debit/credit journal tables proving **`Total Debit == Total Credit` (`0 kobo` variance)** for every financial event.
- Explicit payment state machine / failure / duplicate-webhook handling matrix (`TC-FIN-xx`).
- Reconciliation variance rules, maker-checker approval matrix, and `FIN-001` accountant sign-off flags.

## Quality Checks / Exit Criteria

- Every worked journal balances to the exact single kobo (`0 kobo` variance).
- Zero floating-point math, zero mutable posted journals, zero outcome-linked columns.
- Duplicate webhook replay, underpayment/amount-mismatch, refund reversal, and odd-kobo rounding cases explicitly handled.
- Qualified Nigerian accountant/tax disclaimer present.
