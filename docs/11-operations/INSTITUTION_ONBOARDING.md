# Ally Care — Institution Onboarding (`OPS-001`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations & Partnerships Lead |
| **Source References** | `SRC-001` (Sections 2–5, 7, 9, 14) |
| **Dependencies** | [`BUSINESS_OPERATING_MODEL.md`](../02-business-strategy/BUSINESS_OPERATING_MODEL.md), [`PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md), [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md) |

---

## 1. Purpose

This workflow defines the **end-to-end human + platform onboarding process** for bringing a recognised Nigerian tertiary institution (university — NUC, polytechnic/technical — NBTE, or college of education — NCCE) from initial discovery to live programme launch — without bypassing legal, privacy, clinical, financial, or RBAC gates.

---

## 2. Eight-Stage Onboarding Workflow

```mermaid
flowchart LR
    S1["1. Discovery & Fit Qualification"]
    S2["2. MOU / Service Agreement"]
    S3["3. Legal, Privacy & DPA Gate"]
    S4["4. Programme Policy Approval"]
    S5["5. Bursary & Finance Setup"]
    S6["6. Tenant Provisioning & RBAC Admins"]
    S7["7. Cohort & Lab Readiness Check"]
    S8["8. Go-Live Gate Sign-Off"]

    S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7 --> S8
```

*Hard Gate Rule:* Stages 3 (`DPA + lawful basis`), 4 (`non-punitive clinical policy`), 5 (`fee schedule + bank verification`), and 7 (`MLSCN-verified labs attached`) **cannot be skipped or overridden** before switching a tenant from `ONBOARDING` / `SANDBOX` to `LIVE`.

---

## 3. Stage-by-Stage Execution Checklist

### Stage 1 — Discovery & Qualification *(Human Ops)*
- Confirm accredited institutional status (NUC, NBTE, or NCCE).
- Identify named leads across **4 institutional offices**: (a) Executive Sponsor (VC/Rector/Provost or delegated DVC), (b) Director of Health Services, (c) Bursary / Finance Director, (d) ICT / Registrar Liaison.
- Apply qualification scorecard from [`GO_TO_MARKET_STRATEGY.md`](../02-business-strategy/GO_TO_MARKET_STRATEGY.md).
- Confirm institution understands Ally Care's boundaries: coordination only, no automatic expulsion, aggregate-default dashboard, MLSCN-verified partner labs, zero outcome-linked revenue.

### Stage 2 — MOU / Service Agreement *(Human Ops + Legal Counsel)*
- Negotiate term, pilot scope, roles, non-punitive programme commitment, liability boundaries, termination, and exit data-export rights.
- Reference checklist in [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md) (formal drafting by Nigerian legal counsel required).
- Collect signed authorisation letter designating institutional signatories and programme focal officers.

### Stage 3 — Legal, Privacy & DPA Gate *(Mandatory Hard Gate)*
- Legal counsel / NDPC-licensed DPCO confirms controller/processor allocation under **NDPA 2023** and **NDPC GAID**.
- Execute **Data Processing Agreement (DPA)** covering purpose limitation, security controls, retention schedule, data-subject rights handling, cross-border transfer disclosures, and breach-notification SLAs.
- Approve plain-language **student privacy notice / consent or lawful-authorisation text** (must be reviewed by Nigerian legal & clinical advisers before live capture).
- Confirm **small-group suppression threshold** (`PROPOSED` default e.g., minimum cell size `>= 5` or institutional legal threshold — to be ratified in `CLINICAL_GOVERNANCE_REQUIREMENTS.md` / `DECISION_REGISTER.md`).
- Confirm whether *any* privileged student-level access role is legally authorised, who may hold it, and what documented purpose codes are allowed.

### Stage 4 — Programme Policy Approval *(Institution + Clinical Adviser)*
- Configure programme type (Phase 1: drug-screening coordination; future: wellness/medical clearance).
- Approve non-punitive screening policy:
  - Preliminary immunoassay = **presumptive**, never definitive.
  - Mandatory **confirmatory testing pathway** (GC-MS / LC-MS/MS) via verified reference lab.
  - Zero automatic admission denial, expulsion, or disciplinary sanctions triggered by results.
  - Appeals, recollection, and campus counselling/welfare referral contact details.
- Approve student-facing communications templates (checking zero clinical result leakage in SMS/email).

### Stage 5 — Bursary & Finance Setup *(Ops Finance + Bursary)*
- Execute **Fee Schedule Exhibit** (see [`REVENUE_MODEL.md`](../02-business-strategy/REVENUE_MODEL.md) and [`PRICING_FRAMEWORK.md`](../02-business-strategy/PRICING_FRAMEWORK.md)):
  - Payer model: institution-funded, hybrid, student-funded, or sponsor/grant.
  - `GROSS_AMOUNT`, `TAXES_LEVIES`, `GATEWAY_FEE` bearer, `LAB_PAYABLE`, `ALLY_CARE_FEE`, optional `INSTITUTION_ALLOCATION`, confirmatory funding option, and refund/cancellation policy.
  - Hardship waiver / subsidy rules & authorised nominator role.
- Verify institutional settlement bank account (or TSA/Remita details where required for public institutions) using **independent out-of-band callback verification** — never trust email-only account changes.
- Confirm VAT/WHT invoicing instructions with Nigerian tax counsel / Bursary accountant.
- Record approved schedule as **effective-dated versioned config** in Platform Finance module (zero hardcoded historical AE-FUNAI defaults).

### Stage 6 — Tenant Provisioning & RBAC Admin Provisioning *(Platform + Ops)*
- Create isolated tenant record in **Operations Console** (`Status: SANDBOX` initially).
- Provision named individual accounts only — **no shared generic logins** (e.g., no `bursary@school.edu.ng` shared password).
- Enforce MFA for all University Dashboard administrative, Bursary, and privileged clinical/medical roles.
- Assign strict least-privilege roles per [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md):
  - `INSTITUTION_EXEC_VIEWER` (aggregate dashboard only)
  - `INSTITUTION_PROGRAMME_ADMIN` (cohort/roster & communications, aggregate results)
  - `INSTITUTION_BURSARY_FINANCE` (reconciliation, waivers, settlement statements — zero clinical access)
  - `INSTITUTION_HEALTH_LIAISON` (welfare/referral oversight; individual view *only* if authorised + documented purpose + audit log)
  - `INSTITUTION_AUDITOR` (read-only audit remit where approved)
- Run role-training session (60–90 min) covering privacy rules, phishing awareness, waiver approvals, and incident escalation.

### Stage 7 — Cohort, Lab & Sandbox Readiness Check *(Ops + QA + ICT)*
- Assign at least **2 MLSCN-verified screening labs** (or 1 primary + documented backup for tiny remote pilot with Founder/QA waiver) plus **1+ verified confirmatory reference lab**.
- Test roster import format (synthetic/anonymised sample CSV ONLY during sandbox — zero live student PII until Stage 8 cleared!).
- Execute end-to-end **synthetic dry run**: student registration → consent screen → test-mode payment → booking → check-in → presumptive result → confirmatory referral → versioned correction → aggregate suppression check → reconciliation export.
- Confirm campus orientation materials (FAQ sheet, helpdesk contact, lab directions, privacy notice) are published for students.

### Stage 8 — Go-Live Gate Sign-Off *(Formal Written Approval)*

| Sign-Off Gate | Required Approver | Verification Evidence |
|---|---|---|
| Commercial & MOU Executed | Institution Signatory + Founder | Signed PDF archived in governance vault |
| Legal, NDPA/DPIA & DPA Cleared | Nigerian Legal Counsel / DPCO | Written approval + executed DPA |
| Clinical Governance & SOPs Cleared | Qualified Clinical Adviser + Health Director | Signed policy & confirmatory pathway confirmation |
| Partner Labs Active & Verified | QA Lead (Workspace 5) | Valid MLSCN / MLS / EQA records within expiry |
| Finance Config & Bank Details Verified | Bursary Director + Ally Finance Lead | Signed Fee Schedule Exhibit + callback verification log |
| Sandbox Dry Run & Access Audit Passed | Ops Lead + Tech/QA Lead | Completed checklist using synthetic data only |

Once all 6 gates display **`APPROVED`**, flip tenant status from `SANDBOX` → `LIVE` via **dual-control activation** in the Operations Console and archive the launch packet.

---

## 4. Target Onboarding Timeline (`PROPOSED` — Subject to Institution Speed)

Typical Nigerian tertiary-institution approvals vary widely depending on Governing Council/Senate calendars and legal review velocity. Estimated **active execution time** once institutional sponsors respond:
- **Lightweight Pilot (with pre-engaged legal/clinical advisers):** ~4–8 weeks (mostly waiting on MOU/DPA/Bursary sign-offs).
- **Repeat Institution (Phase 2 standardised templates):** ~2–4 weeks.

*Do not promise fixed launch dates in marketing before Stage 3 (DPA) is underway.*

---

## 5. Decommissioning / Offboarding Safeguards

If an institution pauses or exits Ally Care:
1. Disable new cohort creation and active payment links cleanly.
2. Complete settlement of all open lab payables, institutional allocations, and pending refunds to `₦0.00` variance.
3. Fulfil contracted data-export and statutory retention/deletion instructions under the DPA (partner labs retain mandatory clinical records independently per MLSCN/health law).
4. Revoke all tenant RBAC tokens and archive audit logs per retention policy.

---

## 6. Cross-References

- Lab onboarding: [`LABORATORY_ONBOARDING.md`](LABORATORY_ONBOARDING.md)
- Provider verification: [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md)
- Running live cohorts: [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md)
- RBAC enforcement: [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md)
- Template checklists: [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)
