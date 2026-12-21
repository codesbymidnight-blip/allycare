# Ally Care — Financial Controls and Governance (`FIN-001`)

| Field | Value |
|---|---|
| **Document ID** | `FIN-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Finance & Governance Lead |
| **Source References** | `SRC-001` (Sections 3, 9, 14); gateway/VAT context noted in [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md) |
| **Dependencies** | [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md), [`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md), [`PAYMENT_ARCHITECTURE.md`](../08-data-and-integrations/PAYMENT_ARCHITECTURE.md) |

---

## 1. Purpose

Ally Care handles **multi-party healthcare coordination funds** flowing between students, sponsors, tertiary institutions, payment gateways, tax authorities, and independently operated partner laboratories. Even a small reconciliation error, unauthorised refund, delayed lab payout, or tax mistake can destroy institutional trust overnight.

This document establishes **internal financial controls, segregation of duties, dual-control approvals, monthly reconciliation sign-off, Nigerian tax/VAT handling guardrails, and audit-readiness standards** — designed to remain practical for a bootstrapped launch while scaling cleanly to institutional audits.

> [!IMPORTANT]
> **Not Tax or Legal Advice:** Tax rules (VAT, WHT, stamp duties, Finance Act updates, and principal-vs-agency accounting treatment) **must be verified in writing by a qualified Nigerian Chartered Accountant / Tax Practitioner** prior to issuing live invoices or remitting settlements.

---

## 2. Core Financial Governance Rules (Non-Negotiable)

1. **Integer Minor Units Only (`NGN kobo`):** Zero floating-point arithmetic anywhere in billing, ledger, or reporting.
2. **Append-Only Double-Entry Ledger:** Original financial transactions are **never updated or deleted**; every correction, refund, chargeback, or waiver uses a linked reversing/adjusting entry citing reason, approver, and timestamp.
3. **Zero Outcome-Linked Money:** Controls enforce zero fee/commission/adjustment rules referencing positive/negative/confirmatory test outcomes (`SRC-001` Section 3).
4. **No Hardcoded Historical Defaults:** Every fee schedule is effective-dated, contract-referenced configuration — zero hardcoded historic AE-FUNAI `₦30,000` or `30/70` split rules (`DEC-004`).
5. **Strict Clinical–Financial Firewall:** Finance roles never access clinical results or individual health records; clinical/lab roles never initiate platform payouts or approve refunds.

---

## 3. Segregation of Duties (SoD) Matrix (`PROPOSED`)

Even in a lean bootstrapped team (2–3 core operators), **incompatible functions must never be exercised by the same person on the same transaction**:

| Financial Action | Maker (Initiates / Prepares) | Checker (Independently Approves) | System / Technical Restriction |
|---|---|---|---|
| **Fee Schedule Creation / Version Update** | Finance / Partnerships Lead | Founder + Bursary Exhibit Match | Effective-dated; cannot retroactively alter settled transactions |
| **Hardship Waiver / Subsidy Approval** | Authorised Institution Nominator | Institution Programme/Finance Signatory (logged in platform) | Reason code + funding source required; hidden from Lab front-desk |
| **Bank Account Add / Change** *(Lab / Institution / Ally Care)* | Ops / Finance Lead | Founder **after independent out-of-band callback verification** | Email-only change requests **rejected automatically**; 24h cooling/alert flag |
| **Refund / Fee Reversal** | Finance / Support Tier 2 Lead | Founder / Independent Co-Signatory | Original payment ref mandatory; cannot exceed original gross amount; reason code required |
| **Manual Ledger Adjustment / Write-Off** | Finance Lead | Founder (or External Accountant above threshold) | Dual approval + supporting memo uploaded; zero direct SQL edits |
| **Settlement Payout Batch** *(to Labs / Institutions)* | Finance Lead (reconciles batch to `₦0.00` variance) | Founder / Bank Co-Signatory (authorises transfer) | Separate online-banking/gateway tokens; maker cannot self-release payout |
| **Tax Remittance Filing** *(VAT / WHT)* | Accountant / Finance Lead | External Tax Adviser Review + Founder Sign-Off | Receipts archived with filing reference |
| **User Role / Finance Permission Grant** | Ops Lead | Founder / Security Lead | MFA required; quarterly review; immutable audit log |

---

## 4. Dual-Control Approval Workflow (Refunds, Adjustments & Settlements)

```mermaid
flowchart LR
    M["Maker: Prepare Refund / Adjustment / Settlement Batch + Attach Evidence"]
    V["Automated Pre-Checks: Balance = ₦0.00, No Duplicate, Original Txn Exists, Verified Bank"]
    C["Checker (Distinct Named Person): Independent Review & MFA Approval"]
    E["Execute Posting / Bank Payout via Controlled Channel"]
    A["Immutable Audit Entry + Receipt Archived + Counterparty Statement Issued"]

    M --> V
    V -->|"Pass"| C
    V -->|"Fail"| M
    C -->|"Approved"| E --> A
    C -->|"Rejected + Reason"| M
```

**Proposed Dual-Control Threshold Note:** For maximum integrity during Pilot #1 and Phase 1, **100% of refunds, manual adjustments, bank-account changes, and settlement payout batches require dual control regardless of NGN amount**. Any future low-value auto-refund rule (e.g., proven automated duplicate gateway webhook reversal) requires formal Founder + Accountant sign-off in [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md).

---

## 5. Monthly Reconciliation & Close-Out Cycle (`PROPOSED`)

Target completion: **By Business Day 5 (BD+5)** following month-end (and at the close of every cohort).

| Step | BD Target | Activity | Evidence Artefact |
|---|---|---|---|
| **1. Gateway Extract** | BD+1 | Download raw settlement/transaction statements from Payment Gateway (Paystack/Monnify/Flutterwave/Remita) + bank account statements. | Immutable CSV/PDF exports hashed & stored |
| **2. Three-Way Match** | BD+2 | Reconcile **(a) Gateway Gross Receipts** ↔ **(b) Ally Care Double-Entry Ledger** ↔ **(c) Actual Bank Credits** (including exact gateway fees + 7.5% gateway VAT deducted). | Three-way reconciliation worksheet (`Variance = ₦0.00` target) |
| **3. Exception Resolution** | BD+3 | Classify any timing differences (in-transit T+1/T+2 payouts), failed webhooks, chargebacks, or duplicate charges. Post approved reversing entries under dual control. | Exception log with owner & closure ref |
| **4. Payables & Accruals Check** | BD+4 | Confirm all `LAB_PAYABLE`, `INSTITUTION_ALLOCATION`, confirmatory-pool balances, and `REFUND_LIABILITY` match contract schedules. Check **client/pass-through funds remain segregated** from Ally Care operating cash! | Segregated trust/settlement balance check |
| **5. Formal Sign-Off & Statements** | BD+5 | Finance Lead signs as Preparer; Founder (and External Accountant quarterly) signs as Reviewer. Issue PDF/CSV **Settlement Statements** to Partner Labs & Bursaries; release approved payouts. | Signed close-out pack archived |

> [!CAUTION]
> **Ring-Fencing Rule — Never Commingle Pass-Through Funds:** Funds held pending settlement to Partner Laboratories, Tertiary Institutions, or Confirmatory Pools **are not Ally Care operating cash**. Maintain a dedicated **Settlement / Collections Account** separate from Ally Care's **Operating Expense Account**, transferring only reconciled, earned `ALLY_CARE_FEE` amounts to Operations after settlement close-out.

---

## 6. Nigerian Tax, VAT & Statutory Handling Guardrails

*Status: Directional guidance from market research — **must be confirmed in writing by a qualified Nigerian tax practitioner** before live billing.*

| Tax / Statutory Item | Known Context / Observation | Required Professional Confirmation |
|---|---|---|
| **VAT on Payment Gateway Fees** | Standard Nigerian **7.5% VAT** applies to payment processor service fees (noted in verified gateway disclosures — see [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)). Track `GATEWAY_FEE` and `GATEWAY_VAT` cleanly in ledger. | Confirm input-VAT recoverability & gateway tax-invoice format. |
| **VAT on `ALLY_CARE_FEE` vs. Medical Testing** | Software/coordination platform services may attract VAT where statutory thresholds/rules apply, whereas qualifying medical/diagnostic laboratory services may qualify for specific exemptions under Nigerian VAT law. | Obtain written Nigerian tax opinion classifying Ally Care as **agent/coordinator** vs. **principal** and confirming VAT treatment of *every* fee line item! |
| **Withholding Tax (WHT)** | Nigerian institutional buyers (especially public universities/Bursaries) and corporate payers frequently deduct WHT on qualifying service payments and remit WHT credit notes. Partner lab payouts may also trigger WHT analysis depending on entity type. | Confirm applicable WHT rate(s), exemption rules, and gross-up vs. net-deduction contract clauses in [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](CONTRACT_AND_SETTLEMENT_TEMPLATES.md). |
| **Electronic Money Transfer Levy (EMTL) / Stamp Duties** | Applicable statutory bank/transfer levies may affect bank settlements or electronic receipts depending on transfer amount and prevailing Finance Act rules. | Confirm whether EMTL/stamp duty applies to collection or payout legs and who bears it. |
| **Annual Returns & Corporate Income Tax** | CAC annual returns, FIRS registrations, and statutory financial statements once operating entity is incorporated (`DEC-001`). | Retain qualified Nigerian accounting firm from pre-live stage. |

---

## 7. Audit Readiness Checklist

To survive an institutional Bursary review, Governing Council inquiry, tax inspection, or investor/partner diligence at short notice, retain the following immutable records (exact statutory years confirmed with Nigerian legal/tax counsel — typically multiple years under Nigerian corporate/tax law):

- Executed MOUs, Service Agreements, Fee Schedule Exhibits (all versions), Partner Lab SLAs, and DPAs.
- Out-of-band bank verification logs and dual-control approval audit trails (refunds, adjustments, bank changes, settlement releases).
- Daily gateway webhook verification logs + raw monthly gateway & bank statements.
- Signed monthly three-way reconciliation packs (`BD+5`) and counterparty Settlement Statements.
- Tax invoices, VAT/WHT credit notes, remittance receipts, and written Nigerian tax/legal opinions.
- Waiver/subsidy nomination records linking every `₦0` student check-in to an authorised funding source.

---

## 8. Cross-References

- Revenue taxonomy: [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md)
- Unit economics & gateway rates: [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)
- Agreement & statement checklists: [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](CONTRACT_AND_SETTLEMENT_TEMPLATES.md)
- Technical double-entry ledger: [`FINANCIAL_LEDGER_DESIGN.md`](../08-data-and-integrations/FINANCIAL_LEDGER_DESIGN.md)
- Security/payment verification: [`PAYMENT_ARCHITECTURE.md`](../08-data-and-integrations/PAYMENT_ARCHITECTURE.md)
