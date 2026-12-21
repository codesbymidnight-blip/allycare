# Ally Care — Revenue Model (`BUS-006`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Commercial Lead |
| **Source References** | `SRC-001` (Sections 2, 3, 9, 18); payment gateway fee benchmarks in [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md) |
| **Dependencies** | [`BUSINESS_MODEL.md`](BUSINESS_MODEL.md), [`PRICING_FRAMEWORK.md`](PRICING_FRAMEWORK.md), [`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md) |

---

## 1. Core Commercial Principles

Ally Care's revenue architecture is governed by **five non-negotiable financial integrity rules** (`SRC-001` Sections 3 & 9):

1. **Zero Outcome-Linked Revenue:** No fee, commission, rebate, platform margin, bonus, or lab payable may depend on whether a test result is positive, negative, inconclusive, or referred for confirmation.
2. **Contract-Configurable Schedules (No Hardcoded Defaults):** Every institution/programme contract defines its own fee schedule stored as effective-dated, versioned configuration. **Historical AE-FUNAI figures (e.g., `₦30,000` component or `30/70` split) must NEVER be hardcoded as system defaults or implied national benchmarks (`DEC-004`, `SRC-DISC-005`).**
3. **Full Component Transparency:** Every gross transaction must decompose cleanly into explicit, auditable ledger components — zero hidden mark-ups or silent fee absorption.
4. **Immutable Double-Entry Accounting:** Refunds, waivers, chargebacks, reversals, and settlement adjustments are posted as linked reversing/adjusting entries preserving the original transaction record ([`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md)).
5. **Tax & Regulatory Neutrality:** Nigerian tax rules (VAT, WHT, stamp duties, Finance Act provisions) evolve; all tax rates and treatments on Ally Care fees, lab payables, and gateway charges must be confirmed by a qualified Nigerian accountant/tax counsel prior to invoicing.

---

## 2. Canonical Fee Component Taxonomy

Every screening programme transaction uses this **8-component taxonomy** so Bursary teams, partner labs, auditors, and students see identical, reconciled arithmetic:

| # | Component Code (Conceptual) | Definition | Ledger Account Nature | Configurable Per Contract? |
|---|---|---|---|---|
| 1 | **`GROSS_AMOUNT`** | Total contracted charge before deductions for one eligible screening registration (or waived `₦0` gross with recorded subsidy source). | Clearing / Cash Receipt (Debit on settlement) | Yes — per institution, programme & payer category |
| 2 | **`TAXES_LEVIES`** | Applicable statutory taxes or levies required by law on specific components (e.g., VAT on taxable platform services or **7.5% VAT on gateway fees** where applicable — *confirm with Nigerian tax counsel*). | Tax Liability / Input-Output Tax | Yes — effective-dated tax rules |
| 3 | **`GATEWAY_FEE`** | Verified fee deducted by the licensed payment processor (card/transfer/virtual-account processing fee, subject to provider caps & VAT). Clearly specified in contract whether *payer-borne*, *platform-borne*, or *institution-borne*. | Processing Expense / Pass-Through | Yes — mapped to selected gateway adapter |
| 4 | **`LAB_PAYABLE`** | Fixed, outcome-independent fee owed to the MLSCN-verified partner laboratory for collection, screening execution, validation, and release (and separately line-itemised for **confirmatory testing**, if pre-funded or triggered under separate consent/policy). | Liability — Payable to Lab Partner | Yes — per lab SLA & test panel |
| 5 | **`ALLY_CARE_FEE`** | Ally Care's platform coordination fee covering software access, scheduling, routing, notifications, reconciliation, aggregate reporting, QA oversight, and support. | Platform Revenue (recognised per accounting policy on service delivery) | Yes — flat amount or contracted %, strictly outcome-independent |
| 6 | **`INSTITUTION_ALLOCATION`** | Optional contracted institutional share (e.g., campus health-centre administrative/welfare support allocation) **only** where expressly authorised in the written contract and lawfully disclosed to payers. May legitimately be `₦0`. | Liability — Payable to Institution | Yes — default `0` unless explicitly contracted |
| 7 | **`REFUNDS_ADJUSTMENTS`** | Approved reversals (duplicate payment, pre-collection cancellation, withdrawn cohort eligibility, service failure) or fee waivers/subsidies funded by institution/sponsor. Never deletes original posting. | Contra-Revenue / Reversal / Subsidy Receivable | Yes — workflow-governed under dual control |
| 8 | **`NET_SETTLEMENT`** | Final disbursed amount remitted to each counterparty (`LAB_PAYABLE` net of adjustments/applicable WHT, `INSTITUTION_ALLOCATION` net of adjustments, `ALLY_CARE_FEE` net of gateway/adjustments per contract) reconciling to zero residual balance. | Settlement Payout / Bank Transfer | Derived — must mathematically balance to `0.00` variance |

### 2.1 Algebraic Balance Invariant

For every settled transaction without reversal:

```text
GROSS_AMOUNT
  = GATEWAY_FEE (incl. gateway VAT, if deducted from gross)
  + TAXES_LEVIES (applicable output tax / statutory levies)
  + LAB_PAYABLE
  + ALLY_CARE_FEE
  + INSTITUTION_ALLOCATION
```

If gateway fees are charged *on top of* `GROSS_AMOUNT` (payer-borne convenience fee), `GROSS_CHARGED_TO_PAYER = GROSS_AMOUNT + GATEWAY_FEE_INCL_VAT`, keeping the reconciliation invariant exact to the kobo (`integer minor units / NGN kobo` — never floating-point arithmetic).

```mermaid
flowchart TD
    GROSS["Gross Payment Received (or Sponsor Invoice / Waiver Record)"]
    GW["Payment Gateway Fee (+ 7.5% VAT on fee where applicable)"]
    TAX["Applicable Statutory Taxes / Levies (Tax Counsel Verified)"]
    LAB["Partner Lab Payable (Outcome-Independent)"]
    ALLY["Ally Care Coordination Fee (Platform Revenue)"]
    INST["Institution Allocation (Optional; ₦0 if not contracted)"]
    REF["Approved Refund / Adjustment (Linked Reversing Entry Only)"]
    SET["Reconciled Net Settlement Batch (Variance = ₦0.00)"]

    GROSS --> GW
    GROSS --> TAX
    GROSS --> LAB
    GROSS --> ALLY
    GROSS --> INST
    REF -. "Dual-control reversal" .-> SET
    LAB --> SET
    ALLY --> SET
    INST --> SET
```

---

## 3. Confirmatory Testing Fee Pathway (`OPEN DECISION` — Per Contract)

Because confirmatory testing (e.g., GC-MS / LC-MS/MS) carries materially higher laboratory unit cost than preliminary immunoassay screening, contracts **must explicitly define** how confirmatory testing is funded — **without creating perverse incentives**:

| Option | Mechanism | Governance Benefit | Watch-Out |
|---|---|---|---|
| **Option A — Pooled Reserve / Built-In Average** | Small actuarially neutral reserve portion included in programme funding pool across all participants (or funded by institution health budget) to cover confirmatory tests when clinically triggered | Eliminates sudden out-of-pocket financial shock to a student facing a presumptive positive; protects right to confirmatory testing regardless of wealth | Reserve must be ring-fenced, audited, and **any surplus returned/rolled over to student-welfare/programme fund** — never booked as Ally Care profit! |
| **Option B — Institution-Sponsored Confirmatory Fund** | Screening paid per standard model; institution covers confirmatory tests directly from Health Services/welfare budget | Strongest fairness & stakeholder support (ASUU/NANS); clear budgeting | Requires institution budget approval & explicit SLA turnaround |
| **Option C — Optional Participant-Funded Confirmatory Request** | Only where permitted by policy and law, participant opts into independently priced confirmatory test at contracted reference-lab pass-through rate (with Ally Care charging `₦0` extra margin or fixed admin cap) | Low baseline screening fee | Risk of denying justice to low-income students; must pair with hardship waiver mechanism |

> [!WARNING]
> Under **all** confirmatory options, Ally Care must earn **zero net margin differential** between a negative screening pathway and a presumptive-positive confirmatory pathway. Confirmatory fees remain strictly pass-through or pre-funded neutral pool allocations.

---

## 4. Revenue Stream Evolution (Phased)

| Stream | Phase | Pricing Basis | Status |
|---|---|---|---|
| **Per-Participant Coordination Fee** | Phase 1 (Pilot & Launch) | Fixed NGN fee or transparent contracted rate per completed/scheduled screening coordination event (outcome-independent) | `PROPOSED` (Core Launch Model) |
| **Institutional Setup / Onboarding Fee** | Phase 1–2 | Optional one-time fee for bespoke SSO/API integration, custom migration, or dedicated on-campus training (waivable for Pilot #1) | `PROPOSED` (Optional) |
| **Multi-Programme Annual Platform License** | Phase 2–3 | Fixed annual tenant fee for institutions running multiple health programmes (wellness, infectious disease, occupational, pre-employment) | `DEFERRED` |
| **Managed Support / Advanced Analytics Add-On** | Phase 3 | Fixed fee for non-clinical aggregate insights or extended SLA support tiers (still aggregate-only, small-group suppressed) | `DEFERRED` |
| **Outcome-Based / Positivity-Linked Fees / Referral Kickbacks** | **Never** | Strictly prohibited under Ally Care Charter & Clinical Governance | **PROHIBITED** |

---

## 5. Accounting & Revenue Recognition Notes (Flagged for Qualified Accountant)

- Funds collected from students that are owed to **partner laboratories** or **institutions** are generally **pass-through / agency liabilities**, *not* Ally Care revenue — unless legal/accounting counsel determines Ally Care acts as principal under a specific contract structure. Recognising gross pass-through funds as revenue would materially distort financial statements and VAT exposure.
- Verify **revenue-recognition timing** (e.g., on completed service delivery vs. booking vs. non-refundable scheduling milestone), **refund liability reserves**, **VAT applicability** (note: medical/healthcare services may have specific VAT exemptions in Nigeria while *software/coordination services* may be VATable — requires written confirmation from a Nigerian tax practitioner), and **WHT obligations** on partner lab and vendor payouts.

---

## 6. Cross-References

- Pricing decisions & payer options: [`PRICING_FRAMEWORK.md`](PRICING_FRAMEWORK.md)
- Controls, segregation & tax review: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Cost driver worksheet: [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)
- Double-entry ledger technical design: [`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md)
- Payment gateway architecture: [`PAYMENT_ARCHITECTURE.md`](../08-data-and-integrations/PAYMENT_ARCHITECTURE.md)
