# Ally Care — Pricing Framework (`BUS-007`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder / Commercial & Finance Lead |
| **Source References** | `SRC-001` (Sections 2, 3, 9, 18); `DEC-004`, `SRC-DISC-005` |
| **Dependencies** | [`REVENUE_MODEL.md`](REVENUE_MODEL.md), [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md) |

---

## 1. Purpose

This document provides a **repeatable commercial decision framework** for negotiating contract-specific pricing with each Nigerian tertiary institution and partner laboratory — **without** imposing a rigid national price list or copying obsolete proposal numbers.

> [!CAUTION]
> **Explicit Prohibition on Historical AE-FUNAI Pricing Defaults (`DEC-004` / `SRC-DISC-005`):**
> `SRC-001` explicitly warns **not** to treat historic AE-FUNAI proposed figures (such as `₦30,000` or a `30/70` revenue split) as national defaults, recommended prices, or hardcoded software logic. Every contract starts from zero using actual lab quotes, gateway fees, institutional payer capacity, and affordability guardrails documented below.

---

## 2. Five-Step Contract Pricing Decision Flow

```mermaid
flowchart TD
    S1["1. Define Programme Scope & Test Panel (Screening assay + Confirmatory pathway)"]
    S2["2. Obtain Written Partner Lab Quotes (Screening unit cost + Reference GC-MS / LC-MS/MS cost)"]
    S3["3. Price Direct Platform & Gateway Costs (Gateway cap + VAT + SMS/email + Ops + QA reserve)"]
    S4["4. Select Payer Model & Affordability Guardrails (Student / Institution / Hybrid / Sponsor + Waivers)"]
    S5["5. Document Fee Schedule Exhibit & Approve (Bursary + Founder + Legal/Tax Review)"]

    S1 --> S2 --> S3 --> S4 --> S5
```

1. **Scope the Programme:** Confirm cohort size, screening modality (e.g., panel of analytes agreed with clinical adviser — not unilaterally set by Ally Care), expected turnaround SLA, campus check-in logistics (walk-in to lab vs. lab-operated scheduled session), and confirmatory funding option (see [`REVENUE_MODEL.md`](REVENUE_MODEL.md) Section 3).
2. **Collect Competitive Lab Quotes:** Request written, fixed, outcome-independent quotes from at least 2–3 MLSCN-verified screening laboratories plus 1+ confirmatory reference laboratory. Note what the quote *includes* (collection consumables, MLS validation, certificate/digital entry, specimen transport, EQA overhead).
3. **Calculate Unit Floor (Cost-Plus Sanity Check):** Use [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md) to calculate break-even direct cost per participant (`LAB_PAYABLE + GATEWAY_FEE + VAT_ON_FEES + SMS_EMAIL_COST + DIRECT_SUPPORT_QA_ALLOCATION`) before setting `ALLY_CARE_FEE`.
4. **Choose Payer Model & Fairness Guardrails:** Confirm who bears the cost and verify affordability with institutional leadership and student-welfare stakeholders *before* publication.
5. **Lock in Versioned Fee Schedule Exhibit:** Record approved values as effective-dated database configuration linked to the signed MOU/Service Agreement (see [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)).

---

## 3. Supported Payer Models (`PROPOSED` — Configurable per Programme)

| Payer Model | How It Works | Best Fit | Stakeholder Impact | Platform Requirement |
|---|---|---|---|---|
| **1. Institution-Funded** | University/college pays Ally Care & partner labs via Bursary invoice or pre-funded programme wallet (`₦0` student checkout fee) | Public/private institutions seeking zero NANS fee-friction, or sponsored health weeks | **Lowest student opposition;** strongest welfare signal | Supports batch invoice, PO/allocation tracking, zero-payment student eligibility token |
| **2. Hybrid (Shared Cost)** | Institution/sponsor subsidises a fixed portion (e.g., platform coordination or confirmatory pool); student pays the remaining disclosed component | Public institutions with partial health budget or donor/alumni support | Balanced affordability; visibly lowers student burden | Supports split ledger lines (`SPONSOR_SUBSIDY` + `STUDENT_CHARGE`) |
| **3. Student-Funded (Transparent Fee)** | Student pays contracted total directly through payment gateway; Bursary/Health does not collect cash | Only where institution has formal Governing Council approval, transparent consultation, and waiver support | **Highest fee-sensitivity risk (`RSK-002` / NANS)** — requires exceptional fee transparency & waiver pathway | Supports itemised pre-checkout breakdown, official digital receipt, instant webhook verification |
| **4. External Sponsor / Grant / Donor-Funded** | NGO, alumni association, foundation, or corporate sponsor funds a defined cohort or hardship tranche | Pilot programmes, scholarship cohorts, rural/state institutions | Strong goodwill & pilot acceleration | Supports voucher/grant allocation ledger with expiry and unused-balance reporting |

---

## 4. Fee Transparency & Checkout Disclosure Rules

Regardless of payer model, whenever a student pays *any* amount (`> ₦0`):

1. **Itemised Pre-Payment Screen:** Show exact breakdown *before* redirecting to the payment gateway: screening/laboratory service component, platform coordination component, any contracted institutional component (if applicable), and any gateway/processing fee (plus statutory tax where required).
2. **No Drip Pricing:** Total payable at the gateway must match the amount displayed on Ally Care's confirmation screen to the exact kobo.
3. **Gateway Fee Allocation Clarity:** Explicitly state whether gateway fees (e.g., Paystack/Monnify/Flutterwave/Remita fees + 7.5% VAT on fees where applicable) are *included inside* the stated fee or *added at checkout*. Never conceal processing fees.
4. **No Fake "Urgency" or Penalty Fees:** No surprise late-booking surcharges or punitive "retest mark-ups" levied on presumptive positives.
5. **Digital Receipt & Refund Policy Link:** Immediately issue an immutable reference number and link to the plain-language refund/cancellation policy before payment completion.

---

## 5. Affordability Guardrails & Hardship Waiver / Subsidy Support

To prevent financial exclusion and align with Nigerian campus equity expectations:

- **Hardship Waiver / Scholarship Quota:** Every institution contract should include a configurable **Waiver / Subsidy Programme** (e.g., institution-identified indigent students, orphans, special-needs cohorts, or Student Affairs nominations).
- **Zero Public Stigmatisation of Waivers:** Inside the Laboratory Portal and campus check-in workflow, a waived student appears identically as `ELIGIBLE — CLEARED` — partner laboratory staff never see whether a student paid full price, received a subsidy, or used a hardship waiver.
- **Independent Audit Trail:** Waivers require authorised institutional nominator approval, reason code, funding source (institution budget, Ally Care pilot grant, or third-party sponsor), and immutable ledger recording — zero informal off-system cash handling.
- **Pilot Concession Guardrail:** Ally Care may discount or waive its own `ALLY_CARE_FEE` for Pilot #1 in exchange for structured operational feedback, case-study rights (anonymised), and reference readiness — **without** asking partner labs to sacrifice clinical quality or EQA standards.

---

## 6. Pricing Approval Governance Matrix (`PROPOSED`)

| Commercial Parameter | Prepares / Recommends | Reviews | Final Sign-Off |
|---|---|---|---|
| **Standard Cost-Plus Unit Floor** | Finance / Ops Lead | Founder | Founder |
| **Pilot #1 Concession / Fee Waiver** | Founder | Legal/Tax Adviser (tax impact) | Founder (Ally Partners Sponsor) |
| **Contract-Specific Fee Schedule** | Partnerships + Bursary | Partner Lab + Legal/Tax Counsel | Institution Authorised Signatory + Founder |
| **Mid-Programme Fee Change** | Partnerships / Institution | Legal Counsel (notice period check) | Both Parties in Writing + Effective-Dated New Version (never alters past transactions) |
| **Confirmatory Pool Surplus Reallocation** | Finance Lead | Clinical Governance + Institution | Institution + Ally Care Joint Sign-Off (never Ally Care profit) |

---

## 7. Open Decisions (`OPEN DECISION`)

| Decision Ref | Question | Owner | Target Gate |
|---|---|---|---|
| `DEC-004` | Finalise Pilot #1 payer model (institution / hybrid / student / sponsor), `ALLY_CARE_FEE` structure, and whether gateway fees are absorbed or payer-borne | Founder + Pilot Institution | Prior to Pilot MOU execution |
| *(Pending in Decision Register)* | Select confirmatory funding model (Option A pooled reserve vs. Option B institution-sponsored vs. Option C participant-funded + waiver) | Founder + Clinical Adviser + Pilot Institution | Prior to Pilot Go-Live |
| *(Pending in Decision Register)* | Confirm VAT & WHT treatment of coordination fees vs. pass-through lab payables | Nigerian Tax Counsel / Accountant | Prior to first live invoice |

---

## 8. Cross-References

- Fee component taxonomy: [`REVENUE_MODEL.md`](REVENUE_MODEL.md)
- Cost assumptions worksheet: [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md)
- Fee schedule template checklist: [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)
- Decision register: [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md)
