# Ally Care — Product Monetization & Commercial Configurability Requirements

| Field | Value |
|---|---|
| **Document ID** | `PRD-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product & Finance Lead |
| **Source References** | `SRC-001` (Sections 2–3, 7, 9, 18) |
| **Dependencies** | [`../02-business-strategy/BUSINESS_MODEL.md`](../02-business-strategy/BUSINESS_MODEL.md), [`../02-business-strategy/PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md), [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md) |

> **Scope Note (Anti-Duplication):** Strategic unit economics, market positioning, revenue streams, and pricing governance live in [`../02-business-strategy/BUSINESS_MODEL.md`](../02-business-strategy/BUSINESS_MODEL.md) and [`../02-business-strategy/PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md). This document defines **strictly the product-level monetization, billing, settlement, and configurability requirements** that the software must support.

---

## 1. Non-Negotiable Commercial Rules Reflected in Product Design

1. **Zero Outcome-Linked Pricing (`SRC-001` §3, §9):** No fee line, commission, partner payable, institution allocation, refund rule, or internal staff incentive may ever depend on whether a screening outcome is `negative`, `presumptive positive`, `confirmed`, `invalid`, or `inconclusive`. The fee-schedule data model contains **no fields** referencing result outcomes.
2. **No Hardcoded Historic Defaults (`DEC-004`; `SRC-001` §2, §9):** Historic AE-FUNAI proposed figures (e.g., `₦30,000` component or `30/70` split) must **never** be seeded as national defaults, hardcoded constants, or UI placeholder prices. Every charge comes from a versioned, contract-backed fee schedule approved per institution and programme.
3. **Separate Itemisation (`SRC-001` §9):** Gross student/sponsor charge, applicable taxes/levies, payment-gateway fees, partner laboratory payable, confirmatory referral payable (if billed separately), Ally Care coordination fee, institution allocation, refunds, and net settlement must be modelled as **distinct immutable ledger entries**.
4. **Zero Raw Card Storage (`SRC-001` §9):** Checkout uses hosted or tokenised redirects of licensed Nigerian PSPs only. Product APIs never accept or store PAN, CVV, or card PINs.

---

## 2. Product Configurability Requirements

### 2.1 Configurable Fee Schedules (`FR-040`)
Each active programme version binds to a **versioned, effective-dated Fee Schedule** supporting:
- **Payer Models:**
  - *Student-paid:* Individual student pays approved fee online prior to booking confirmation (default Phase 1 option, configurable).
  - *Institution-sponsored / Co-funded:* Institution covers full or partial fee; student pays remainder (or `₦0` invoice settled against sponsor ledger).
  - *Third-party voucher / Waiver / Exemption:* Authorised bursary or hardship waiver reduces payable component with mandatory reason code, approver ID, and audit log.
- **Fee Component Modes:**
  - Fixed amount (NGN minor units — kobo — stored as integers to avoid floating-point errors).
  - Percentage split (basis points, strictly validated to sum to `10,000 bps` / 100% of allocated base).
  - Hybrid (e.g., fixed lab service payable + fixed Ally Care coordination fee + configurable remainder allocation + explicitly computed tax/levy lines).
- **Gateway Fee Bearer Configuration:** Explicitly configure whether PSP transaction fees are *absorbed by Ally Care*, *deducted from gross before split*, or *itemised/passed through* (subject to legal/institutional contract and PSP terms).
- **Confirmatory Testing Fee Policy:** Configurable separately from preliminary screening—supporting (a) *bundled/reserved pool* inside initial programme fee, (b) *institution-covered confirmatory testing*, or (c) *separately invoiced confirmatory fee*—always strictly clinical-pathway driven, never punitive or outcome-profiting (`OPEN DECISION` per contract, `SRC-001` §18).

### 2.2 Invoicing & Checkout Experience (`FR-041`)
- Server-computed invoices lock the exact `fee_schedule_version_id` and component breakdown at invoice creation time so later contract updates never mutate past obligations.
- Student Checkout (`SCR-STU-05`) displays a plain-English, transparent itemised summary (gross total, waiver/sponsorship credit if applicable, gateway fee disclosure if passed through, net payable) before redirecting to the PSP.
- Every payment initiation generates a server-side **idempotency key** preventing double-charging on slow mobile connections or repeated taps.
- Students receive privacy-safe downloadable receipts (`SCR-STU-06`) containing invoice reference, timestamp, payment status, and itemised charge description—**never** clinical status or sensitive screening outcomes.

### 2.3 Server-Side Verification & Immutable Ledger (`FR-042`, `FR-043`)
- Browser redirect returns show *"Verifying payment…"* until confirmed by either a **cryptographically signed PSP webhook** or a **server-to-server verification query**.
- Webhook processing enforces signature verification, timestamp/replay window checks, idempotency deduplication, and atomic ledger posting.
- Every verified payment posts **balanced double-entry journal lines** (Debits = Credits) across distinct accounts:
  - Clearing / PSP Receivable
  - Tax / Levy Liability (where applicable; confirm tax treatment with Nigerian tax counsel)
  - Gateway Expense / Fee Account
  - Partner Laboratory Payable (sub-ledgered by provider ID)
  - Ally Care Coordination Revenue
  - Institution Allocation Payable (sub-ledgered by tenant ID)
  - Refund / Adjustment Contra Accounts
- Completed ledger entries are **append-only**. Corrections, chargebacks, or fee adjustments post new compensating reversal/adjustment entries linked to the original transaction ID.

### 2.4 Refunds, Exemptions & Waivers (`FR-044`)
- **Supported Refund Types:** Full refund (e.g., cancelled before collection / duplicate payment / programme cancellation) and partial refund (e.g., unperformed optional/add-on service or approved administrative adjustment).
- **Eligibility Rules:** Driven by programme policy version (cutoff hours, whether specimen collection occurred, duplicate-payment auto-flagging).
- **Approval Controls:** Dual-control approval (`Finance Maker` initiates → `Finance Checker` approves) for manual refunds above configurable policy threshold (threshold = `OPEN DECISION` per contract).
- **Ledger Integrity:** Reversing refunds unwind provider payable, Ally Care fee, and institution allocation proportionally according to the original posted split rules—never silently eating one party's balance.
- **Waivers / Exemptions:** Require role-scoped institutional or Ops authorisation, structured reason code (e.g., scholarship, duplicate offline receipt verified, hardship exemption), optional expiry date, and immutable audit entry.

### 2.5 Reconciliation & Settlement Visibility (`FR-044`, `FR-048`)
- Automated/scheduled ingestion of PSP settlement reports or API payouts matched against internal ledger entries by reference, amount (minor units), and currency (`NGN`).
- **Exception Queue (`SCR-OPS-07`):** Flags unmatched gateway settlements, amount variances, missing webhooks, delayed settlements, and chargebacks/disputes for Ops Finance resolution.
- **Role-Scoped Finance Views:**
  - *University Dashboard (`SCR-UNI-07`):* Read-only approved summaries of institution-relevant paid counts, waivers issued, gross collected, and institution allocation payable/settled—**zero** access to internal Ally Care vendor margins unless contractually disclosed.
  - *Partner Lab View (within `SCR-LAB-01`/`09` scope or contracted statement export):* Completed service count and payable summary only—strictly neutral of positive/negative result counts.
  - *Ops Finance (`SCR-OPS-07`, `SCR-OPS-08`):* Full balanced ledger, split verification, settlement batches, discrepancy queue, and refund approvals.

---

## 3. Open Commercial Configuration Decisions (Contract-Specific)

The software must remain unblocked while these items are finalised per pilot contract (`SRC-001` §18):
1. Exact pilot fee amounts, partner lab payable, Ally Care coordination fee, and institution allocation (`DEC-004`).
2. Applicable Nigerian tax treatment (e.g., VAT exemptions/obligations on healthcare vs. tech coordination fees) — requires qualified Nigerian tax adviser sign-off.
3. Confirmatory testing funding model (bundled reserve vs. institution-sponsored vs. separately invoiced).
4. Approved PSP selection, settlement cadence (T+1 / weekly / monthly), and fee-bearer rule.
5. Exact refund cutoff rules and manual-refund dual-control approval threshold.
6. Whether partner lab settlements are paid out manually via bank transfer after reconciliation in MVP or automated later. *(MVP recommendation: manual bank payout backed by reconciled ledger settlement batch export, `PROPOSED`.)*

---

## 4. Cross-References

- Business Model & Revenue Streams: [`../02-business-strategy/BUSINESS_MODEL.md`](../02-business-strategy/BUSINESS_MODEL.md)
- Pricing Governance & Contract Structure: [`../02-business-strategy/PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md)
- Functional Requirements (`FR-040`–`FR-044`): [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md)
- Payment & Ledger Technical Design: [`../08-data-and-integrations/PAYMENT_ARCHITECTURE.md`](../08-data-and-integrations/PAYMENT_ARCHITECTURE.md), [`../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md)
