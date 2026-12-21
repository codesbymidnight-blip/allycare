# Ally Care — Three-Way Financial Reconciliation Specification

| Field | Value |
|---|---|
| **Document ID** | `DAT-009` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Operations Lead |
| **Source References** | `SRC-001` (Sections 9, 12, 16) |
| **Dependencies** | [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md), [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md), [`../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md) |

---

## 1. Purpose & Three-Way Reconciliation Model

Ally Care executes **automated daily + formal monthly (`BD+5`) three-way reconciliation** confirming that **zero kobo** goes missing, double-counted, or mis-allocated across:

1. **Leg A — Internal Double-Entry Ledger:** `payment_transactions`, `ledger_journals`, and `ledger_entries` (PostgreSQL source of truth).
2. **Leg B — Gateway Statement & Webhook Log:** `webhook_events` + downloaded/API-fetched official PSP transaction/settlement reports (Paystack / Monnify / Flutterwave / Remita).
3. **Leg C — Bank Settlement Statement:** Actual bank credit/debit statement for the **Ring-Fenced Settlement Account (`1010`)**.

> **Hard Release Gate:** A `settlement_batches` payout batch (to a partner laboratory, institution, or Ally Care operating sweep) **cannot** move to `approved_payout` while **`variance_kobo != 0`** or any `critical`/`high` `reconciliation_exceptions` item linked to that batch remains open (`ERR_RECON_VARIANCE_UNRESOLVED`).

---

## 2. Automated + Human Reconciliation Workflow

```mermaid
flowchart TD
    IN1["Leg A: Internal Ledger Extract<br/>(payment_transactions + ledger_entries)"]
    IN2["Leg B: PSP Settlement & Webhook Log<br/>(CSV/API Statement + webhook_events)"]
    IN3["Leg C: Ring-Fenced Bank Statement<br/>(Actual Deposits / Payout Debits)"]

    ING["Automated Match Engine<br/>(Immutable Hash Stored per Statement)"]
    M1{"Match Rule 1:<br/>provider_reference + exact kobo<br/>+ currency + settlement batch?"}
    M2{"Match Rule 2:<br/>Bank deposit == Sum(PSP net batch)<br/>within T+0..T+2 window?"}

    OK["Matched -> Mark Batch 'balanced'<br/>(variance_kobo = 0)"]
    EXC["Create reconciliation_exceptions Row<br/>(Classify Category + Severity + SLA Timer)"]

    TRIAGE["Ops Finance Maker Investigates<br/>(Collects PSP Ref / Bank Advice / Audit Log)"]
    ACT{"Adjustment Needed?"}
    REV["Prepare Compensating Reversal /<br/>Missing-Payment Journal (NO SQL edits!)"]
    CHK["Distinct Finance Checker (MFA)<br/>Reviews Evidence & Approves"]
    CLOSE["Close Exception + Append Audit Event"]
    PAY["Dual-Control Payout Batch Release<br/>(Lab / Institution / Earned Fee Sweep)"]

    IN1 --> ING
    IN2 --> ING
    IN3 --> ING
    ING --> M1
    M1 -- "Yes" --> M2
    M1 -- "No" --> EXC
    M2 -- "Yes" --> OK
    M2 -- "No" --> EXC
    EXC --> TRIAGE --> ACT
    ACT -- "Timing / Duplicate Ignored" --> CLOSE
    ACT -- "Ledger Entry Required" --> REV --> CHK --> CLOSE
    CLOSE --> OK
    OK --> PAY
```

---

## 3. Automated Matching Rules

The matching engine runs deterministically on integer **kobo** (`BIGINT`), matching strictly within tenant boundaries and immutable statement imports (SHA-256 hashed on upload so statements cannot be swapped silently):

| Pass | Key Tuple Matched | Tolerance | Outcome |
|---|---|---|---|
| **Pass 1 — Exact Transaction Match** | `(provider_code, provider_reference, currency_code, amount_kobo)` between Leg A (`verified_paid`) and Leg B (`success`) | **`0 kobo`** | Marks transaction `matched_psp`. |
| **Pass 2 — Gateway Fee & VAT Check** | Leg B `(gateway_fee_kobo + gateway_vat_kobo)` vs. Leg A (`5010 + 5015`) and contracted fee schedule formula | **`0 kobo`** *(any `>= 1 kobo` diff flagged!)* | Confirms net receivable (`1020`) matches PSP payout figure. |
| **Pass 3 — Batch-to-Bank Sweep Match** | Sum of `net_settlement_kobo` for Leg B `settlement_batch_ref` == Leg C bank credit line on expected value date (`T+0` to `T+2`) | **`0 kobo`** *(note any EMTL/stamp duty line separately!)* | Clears `1020 → 1010` (`balanced`). |
| **Pass 4 — Refund & Payout Match** | Leg A `refund_requests` / `settlement_batches` (`bank_transfer_ref`) == Leg B refund / Leg C bank debit | **`0 kobo`** | Confirms counterparty disbursement cleared. |

---

## 4. Exception Categories, Resolution Actions & Escalation SLAs (`PROPOSED`)

*SLAs below are `PROPOSED` operational targets pending founder staffing review and Pilot #1 volume calibration.*

| Exception Category | How Detected | Automated First Step | Human Resolution Path (Dual Control) | Severity | Escalation SLA (`PROPOSED`) |
|---|---|---|---|---|---|
| **`missing_webhook`** | Leg B shows `success` (or student shows receipt); Leg A still `initiated` / `verification_pending` | Trigger immediate S2S `GET /verify` against PSP adapter; if verified, auto-post idempotent journal! | If S2S fails/manual bank transfer, Maker attaches bank/PSP proof → Checker approves posting journal | `HIGH` *(blocks student booking!)* | **Auto-check < 15 min**; human resolve **< 2 business hrs** |
| **`duplicate_webhook`** | Multiple webhook deliveries with same or distinct `event_id` for already-settled `provider_reference` | Deduplication constraint rejects second posting (`200 OK` no-op); logs count | If PSP actually **charged student twice** (2 distinct `provider_reference`s), initiate priority **100% refund** via Maker-Checker | `LOW` *(if idempotent replay)* / `CRITICAL` *(if double charge!)* | Double charge refund initiated **< 4 business hrs** |
| **`amount_mismatch`** | Leg B captured `amount_kobo != invoice.total_due_kobo` (or wrong currency) | Freeze booking unlock; hold receipt in suspense; alert Ops Finance | Verify whether underpayment (request balance/refund) or overpayment (refund excess via Maker-Checker); never silently absorb! | `CRITICAL` | Triage **< 2 hrs**; resolve **< 1 business day** |
| **`fee_variance`** | PSP deducted fee or 7.5% VAT differs from contracted formula / expected `5010+5015` | Flag exact `variance_kobo` against PSP invoice | Confirm if PSP changed tariff, cap+VAT rule, or EMTL applied; post true-up journal to `5010/5015` + update fee schedule config if needed | `MEDIUM` | Resolve **< 2 business days** (pre-month-end) |
| **`delayed_settlement`** | Leg B shows `success` beyond contracted window (`T+0` / `T+1` / `T+2`), zero matching Leg C bank credit | Keep receivable open in `1020`; monitor next day's bank feed automatically | Escalate ticket to PSP merchant support citing `settlement_batch_ref`; escalate to Founder if unresolved > `T+3` business days | `MEDIUM` → `HIGH` (> `T+3`) | Follow-up **BD+1**; escalate **BD+3** |
| **`chargeback_dispute`** | PSP sends dispute/chargeback notice (fraud claim, student bank reversal) | Move disputed amount into `2060 Chargeback Suspense`; notify Ops Finance + Founder | Gather non-PHI proof of service/authorisation (opaque invoice, attendance timestamp — **NEVER send clinical test outcomes to banks!**); Maker-Checker resolves win/loss journal | `CRITICAL` | Submit evidence **before bank deadline** (target **< 24 hrs** internal triage) |

> **Privacy Guardrail in Chargebacks (`NFR-004`):** When submitting dispute evidence to a payment processor or issuing bank, attach **strictly non-clinical proof** (signed timestamp of checkout acceptance, privacy notice version ref, appointment check-in confirmation). **Never** share screening analyte details or test results with any bank or payment processor!

---

## 5. Dual-Control Exception Resolution & Audit Trail (`FR-044`, `FR-052`)

1. **No Direct Database Edits:** Zero SQL `UPDATE`/`DELETE` patches against `payment_transactions`, `ledger_journals`, or `ledger_entries`. Every financial adjustment creates an immutable compensating journal (`reversal_of_journal_id`) linked back to `reconciliation_exceptions.resolution_journal_id`.
2. **Strict Maker–Checker Separation:** The Finance operator who prepares a true-up journal, refund, or manual bank-receipt match (`maker_user_id`) **cannot** approve it (`checker_user_id != maker_user_id`, MFA verified).
3. **Evidence Preservation:** Every closed exception retains: raw statement SHA-256 digest, PSP/bank advice file ref (private KMS-encrypted object storage), structured reason code, Maker/Checker user IDs & UTC timestamps, linked journal ID, and immutable `audit_events` entry.
4. **Monthly Close-Out Pack (`BD+5` per `FIN-001`):** Generates signed PDF/CSV summary showing: Opening Ring-Fenced Balance + Verified Collections − Refunds − Lab Payouts − Institution Payouts − Earned Fee Sweeps = Closing Balance (`Variance = ₦0.00`), verified against `2010–2050` liability sub-ledgers and archived for tax/institutional audit.

---

## 6. Cross-References

- Ledger schema & worked double-entry examples: [`FINANCIAL_LEDGER_DESIGN.md`](FINANCIAL_LEDGER_DESIGN.md)
- Payment flow & PSP webhook security: [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md)
- Governance, SoD matrix & ring-fencing rules: [`../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Error codes (`ERR_RECON_VARIANCE_UNRESOLVED`, `ERR_DUAL_CONTROL_VIOLATION`): [`API_ERROR_STANDARDS.md`](API_ERROR_STANDARDS.md)
