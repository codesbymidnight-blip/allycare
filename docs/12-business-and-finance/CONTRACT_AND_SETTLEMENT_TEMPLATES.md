# Ally Care — Contract and Settlement Templates (`FIN-003`)

| Field | Value |
|---|---|
| **Document ID** | `FIN-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Legal Coordination & Finance Lead |
| **Source References** | `SRC-001` (Sections 2–4, 7, 9, 14, Important limitation) |
| **Dependencies** | [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md), [`INSTITUTION_ONBOARDING.md`](../11-operations/INSTITUTION_ONBOARDING.md), [`LABORATORY_ONBOARDING.md`](../11-operations/LABORATORY_ONBOARDING.md), [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](FINANCIAL_CONTROLS_AND_GOVERNANCE.md) |

---

> [!CAUTION]
> **NOT LEGAL ADVICE — REQUIRES NIGERIAN LEGAL COUNSEL DRAFTING AND REVIEW:**
> Every section below is a **structural checklist and commercial specification** to brief qualified Nigerian legal counsel, an NDPC-licensed Data Protection Compliance Organisation (DPCO), a Nigerian tax practitioner, and a clinical-governance adviser. **Do NOT copy these checklists directly as executed contracts, NDPA agreements, or binding legal forms.**

---

## 1. Institution Service Agreement / MOU Checklist

*Purpose: Governs the relationship between the operating entity (`DEC-001` cleared entity name) and a recognised Nigerian tertiary institution (NUC / NBTE / NCCE).*

| # | Clause / Section Required | Key Substance to Be Drafted by Nigerian Legal Counsel |
|---|---|---|
| 1 | **Parties & Authority** | Full legal names, entity registration numbers, official institutional address, authorised signatory evidence (VC/Rector/Provost or formally delegated authority). |
| 2 | **Scope — Coordination Platform Only** | Explicit acknowledgement that Ally Care provides digital workflow, scheduling, payment coordination, routing, and aggregate reporting — **NOT** laboratory testing, specimen collection, diagnosis, or law enforcement. |
| 3 | **No Implied Government Mandate** | Explicit statement that neither party represents an NDLEA / Federal Ministry of Education partnership, mandate, endorsement, or portal integration unless separately evidenced in writing. |
| 4 | **Non-Punitive Programme Covenant** | Institution agrees that: (a) preliminary immunoassay positive is **presumptive**, never definitive; (b) confirmatory pathway (GC-MS / LC-MS/MS) is honoured; (c) **zero** automatic expulsion, admission denial, or disciplinary action triggered by screening results; (d) student welfare/counselling & appeals pathway exists. |
| 5 | **Cohort & Programme Governance** | Eligibility rules, programme calendar, institutional focal officers (Health Services, Bursary, ICT, Executive), and onboarding obligations ([`INSTITUTION_ONBOARDING.md`](../11-operations/INSTITUTION_ONBOARDING.md)). |
| 6 | **Privacy & Reporting Boundaries** | Aggregate-default University Dashboard, agreed **small-group suppression threshold**, strict prohibition on sharing logins, and narrow conditions (role + documented lawful purpose + audit trail) for any permitted individual view. |
| 7 | **Commercial & Fee Schedule Reference** | Cross-references attached **Fee Schedule Exhibit** (Section 3 below); prohibits undisclosed levies or outcome-linked charges; includes waiver/subsidy programme terms. |
| 8 | **Financial Settlement & Audit Rights** | Payment flows, Bursary verification, monthly reconciliation statement cadence (`BD+5`), dispute window, and audit cooperation rights. |
| 9 | **Data Protection Cross-Reference** | Incorporates executed **Data Processing Agreement (DPA)** (Section 4 below). |
| 10 | **Liability, Indemnity & Insurance** | Allocation of liability keeping clinical testing/interpretation liability with Partner Labs, programme-policy/academic-decision liability with Institution, and software/coordination obligations with Ally Care. |
| 11 | **Term, Suspension, Termination & Exit** | Pilot duration, renewal, immediate suspension rights for legal/clinical breaches, offboarding SLA, final settlement to `₦0.00` variance, and lawful data export/deletion instructions. |
| 12 | **Dispute Resolution & Governing Law** | Laws of the Federal Republic of Nigeria; tiered escalation (amicable → mediation → agreed arbitration/court jurisdiction). |
| 13 | **Brand & Publicity Rules** | Neither party uses the other's logo/name in press releases or case studies without prior written approval (pilot case study anonymised by default). |

*Status: **Requires Nigerian legal counsel drafting and review.***

---

## 2. Partner Laboratory SLA & Service Agreement Checklist

*Purpose: Governs MLSCN-verified screening laboratories and GC-MS / LC-MS/MS confirmatory reference laboratories.*

| # | Clause / Section Required | Key Substance to Be Drafted by Nigerian Legal Counsel |
|---|---|---|
| 1 | **Independent Clinical Operator** | Lab operates independently; retains **100% responsibility** for specimen collection, identity verification, chain of custody, reagents, equipment, assay execution, MLS validation, correction, waste disposal, and release. |
| 2 | **MLSCN & Credential Warranties** | Active MLSCN facility registration, resident MLS license (`>= 5 years` post-NYSC rule — confirm current statutory standard), annual practicing licenses for all authorising MLS staff, accurate disclosure of ISO 15189 / MLSCN-AS status (no misrepresentation), and ongoing EQA/PT participation. |
| 3 | **Immediate Expiry / Incident Notification** | Contractual obligation to notify Ally Care immediately upon license suspension/lapse, EQA failure, lab director change, equipment outage, contamination, or privacy/security breach. |
| 4 | **Clinical & Workflow Standards** | Mandatory use of **Laboratory Portal (Workspace 2)**; named individual logins + MFA; preliminary positives strictly entered as `PRESUMPTIVE`; formal chain-of-custody referral to contracted confirmatory lab; corrections preserve original version + reason + MLS ID + timestamp. |
| 5 | **Student Dignity & Non-Discrimination** | Private collection environment; zero verbal announcement of results; zero disclosure of waiver/subsidy status; zero unapproved direct cash surcharges levied on students. |
| 6 | **Service-Level Targets (SLAs)** | Published hourly/daily capacity, check-in wait target, screening result TAT, confirmatory referral handoff TAT, confirmatory final TAT, and recollection rules (**lab-fault errors absorbed by lab at `₦0` student cost!**). |
| 7 | **Zero Outcome-Linked Incentives** | Explicit ban on fees, rebates, bonuses, or referral kickbacks contingent on positive/confirmatory test outcomes or treatment referrals. |
| 8 | **Fixed Fee Schedule & Settlement** | Outcome-independent unit prices, invoicing/statement cycle, verified bank account + out-of-band change rule, WHT/tax handling, and dispute window. |
| 9 | **Data Protection & Security** | Incorporates DPA/controller-processor obligations under **NDPA 2023 / GAID**; mandatory physical & digital record safeguards; statutory clinical retention handled independently by lab. |
| 10 | **QA Audit & Immediate Suspension Rights** | Ally Care QA/clinical adviser right to documentary/site audits and **immediate suspension of new bookings** on expired license, `SEV-1` incident, or unresolved CAPA ([`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)). |
| 11 | **Indemnity & Professional Insurance** | Lab indemnifies Ally Care and host institutions for negligent testing, specimen mishandling, false clinical release, or regulatory breach; records required professional indemnity / public liability coverage. |

*Status: **Requires Nigerian legal counsel drafting and review.***

---

## 3. Fee Schedule Exhibit Checklist (Effective-Dated, Per Contract)

*Never embed historic AE-FUNAI prices (`₦30,000` or `30/70` split) as template defaults (`DEC-004`). Every line below must be negotiated fresh and entered as **`[TO BE POPULATED]`** until signed.*

| Field | Required Entry | Notes |
|---|---|---|
| **Exhibit Reference & Version** | `[EXH-INST-PROG-v1.0]` | Linked to parent agreement ID |
| **Effective Start / End Dates** | `[YYYY-MM-DD]` to `[YYYY-MM-DD]` | Retroactive edits prohibited |
| **Institution & Programme Name** | `[Institution Name]` — `[Programme Name]` | Exact tenant scope |
| **Payer Model** | `Institution-Funded` / `Hybrid` / `Student-Funded` / `Sponsor-Funded` | Specify share per payer |
| **Currency & Minor Unit** | `NGN` (exact kobo precision in ledger) | Zero FX ambiguity |
| **`GROSS_AMOUNT`** | `[TO BE POPULATED]` | Per eligible participant |
| **`LAB_PAYABLE` (Screening)** | `[TO BE POPULATED]` | Fixed, outcome-independent; state panel included |
| **`CONFIRMATORY_FUNDING_MODEL`** | `Option A (Pooled)` / `Option B (Institution)` / `Option C (Pass-Through)` | Specify reference-lab fee + surplus-return rule |
| **`ALLY_CARE_FEE`** | `[TO BE POPULATED]` | Outcome-independent coordination fee |
| **`INSTITUTION_ALLOCATION`** | `[TO BE POPULATED — default ₦0.00]` | Only if expressly authorised & disclosed |
| **`GATEWAY_FEE` & Bearer** | Provider: `[Paystack / Monnify / Flutterwave / Remita]`; Bearer: `[Payer / Ally / Institution]` | Include **7.5% VAT on gateway fee** explicitly |
| **`TAXES_LEVIES` (VAT / WHT / EMTL)** | `[PER WRITTEN TAX COUNSEL OPINION]` | State gross-up or net-deduction explicitly |
| **Hardship Waiver / Subsidy Quota** | `[# or % slots]` + Funding Source + Authorised Nominator | Hidden from lab front-desk |
| **Refund / Cancellation / Recollection** | Pre-collection cancel %, duplicate charge = 100%, lab-fault reject = `₦0` student fee | Plain-language rules disclosed before checkout |
| **Settlement Frequency & Bank Refs** | `[Weekly / Bi-weekly / Monthly]` — Verified Account Name / Mask | Out-of-band verification required |
| **Signatories** | Institution Bursar + Authorised Signatory + Ally Care Signatory | Effective only when countersigned |

*Status: **Requires Nigerian legal counsel and tax practitioner review.***

---

## 4. Data Processing Agreement (DPA) Checklist (`NDPA 2023` & `NDPC GAID`)

*Purpose: Governs lawful processing of personal data and sensitive personal health data.*

| # | Mandatory DPA Element | Key Review Question for Nigerian Legal Counsel / DPCO |
|---|---|---|
| 1 | **Controller / Joint-Controller / Processor Allocation** | Explicitly assign roles across Institution, Partner Lab, and Ally Care (see working hypothesis in [`BUSINESS_OPERATING_MODEL.md`](../02-business-strategy/BUSINESS_OPERATING_MODEL.md)). |
| 2 | **Nature, Purpose & Categories of Data** | Document exact fields processed (student identifiers, consent records, bookings, payments, workflow events, clinical status vs. restricted attachments). Minimisation enforced. |
| 3 | **Lawful Basis & Sensitive Data Condition** | Confirm lawful basis under **NDPA 2023** for **both** coordination processing and sensitive health-data processing (consent vs. public/vital/legal basis — do **not** assume forced consent is freely given without legal analysis!). |
| 4 | **Documented Processing Instructions** | Ally Care processes personal data strictly on documented controller instructions — zero secondary marketing, profiling, or data resale. |
| 5 | **Confidentiality & Personnel Access** | Least-privilege RBAC, MFA, NDAs, training, no clinical access in Ops Console/support tickets. |
| 6 | **Technical & Organisational Security Measures (TOMs)** | Encryption in transit & at rest, tenant isolation, server-side enforcement, small-group suppression, immutable audit logs, backups/restore drills, vulnerability testing. |
| 7 | **Sub-Processors & Cross-Border Transfers** | Maintain current sub-processor register (cloud, DB, SMS/email, payment gateway); complete **NDPA 2023 cross-border data-transfer adequacy/safeguards assessment** where hosting outside Nigeria! |
| 8 | **Data-Subject Rights Assistance** | Procedures & timelines for access, rectification, erasure/restriction, objection, and withdrawal inquiries (respecting statutory clinical retention rules). |
| 9 | **Personal Data Breach Notification** | Exact contractual hours for notifying Controller (enabling timely statutory **NDPC / data-subject notification** under NDPA 2023 — confirm exact statutory clock with DPCO!). |
| 10 | **DPIA & Compliance Audit Cooperation** | Confirm DPIA completed pre-live, register/filing status with NDPC if applicable (e.g., Major Importance threshold check with DPCO!), and reasonable audit-evidence access. |
| 11 | **Return / Deletion at Termination** | Clean export, certified deletion within agreed window, and exception carve-out strictly for immutable financial/audit records and lab statutory health retention. |

*Status: **Requires Nigerian legal counsel / NDPC-licensed DPCO drafting and review.***

---

## 5. Monthly Settlement Statement Format (Conceptual Layout)

*Issued separately to each **Partner Laboratory** and **Institution Bursary** by **BD+5** after dual-control reconciliation ([`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](FINANCIAL_CONTROLS_AND_GOVERNANCE.md)). Contains **zero student names or clinical results** — aggregate counts and immutable transaction reference hashes only.*

```text
==========================================================================
ALLY CARE — RECONCILED SETTLEMENT STATEMENT          [DRAFT TEMPLATE]
Statement ID:      [STL-YYYYMM-PARTY-001]     Status: [APPROVED / PAID]
Entity Name:       [Ally Care Operating Entity — pending DEC-001]
Counterparty:      [Partner Lab Name OR Institution Name]
Tenant/Programme:  [Institution / Programme Ref]
Fee Schedule Ref:  [EXH-INST-PROG-v1.0]
Period Covered:    [YYYY-MM-DD] to [YYYY-MM-DD]   (Issued: [YYYY-MM-DD])
Currency:          NGN (all arithmetic exact to kobo)
==========================================================================

1. VOLUME SUMMARY (OUTCOME-INDEPENDENT)
   Total Cleared Registrations (Paid):                 [COUNT]
   Total Cleared Registrations (Waived / Subsidised):  [COUNT]
   Completed Screening Events:                         [COUNT]
   Confirmatory Events (Reference Lab Only, if appl.): [COUNT]
   Approved Refunds / Reversals:                       [COUNT]
   Lab-Fault Recollections (Billed at ₦0):             [COUNT]

2. FINANCIAL RECONCILIATION SUMMARY (NGN)
   Gross Completed Programme Value:                    [NGN 0.00]
   Less: Approved Refunds / Reversals (Ref List):      [NGN 0.00]
   Less: Gateway Fees & 7.5% Gateway VAT (if ded.):    [NGN 0.00]
   Less: Applicable Taxes / WHT Deducted (Ref Rule):   [NGN 0.00]
   ----------------------------------------------------------------------
   Contracted Allocation — This Counterparty:          [NGN 0.00]
   Prior-Period Carryover Adjustment (Ref Note):       [NGN 0.00]
   ----------------------------------------------------------------------
   NET SETTLEMENT PAYABLE THIS PERIOD:                 [NGN 0.00]
   Ledger Reconciliation Variance:                     [NGN 0.00]  <-- MUST BE 0.00

3. PAYOUT INSTRUCTION (VERIFIED ACCOUNT ONLY)
   Bank Name:          [Masked / Verified Bank]
   Account Name:       [Matches CAC / SLA Entity]
   Account Number:     [******1234]  (Out-of-band verified: [YYYY-MM-DD])
   Payment Reference:  [TXN / BATCH REF]

4. DUAL-CONTROL SIGN-OFF
   Prepared By (Maker):   [Name, Role, Timestamp]
   Approved By (Checker): [Name, Role, Timestamp]
   Dispute Window:        Notify finance within [X] business days per SLA.
==========================================================================
Attachment: Transaction-Ref CSV (Booking Ref | Event Date | Status | Unit Fee | Tax | Net)
(Zero PII, zero student names, zero screening outcomes included.)
```

---

## 6. Cross-References

- Fee component taxonomy: [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md)
- Financial governance & dual control: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Institution onboarding gate: [`INSTITUTION_ONBOARDING.md`](../11-operations/INSTITUTION_ONBOARDING.md)
- Lab onboarding & verification: [`LABORATORY_ONBOARDING.md`](../11-operations/LABORATORY_ONBOARDING.md), [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)
- Clinical/legal requirements: [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md)
