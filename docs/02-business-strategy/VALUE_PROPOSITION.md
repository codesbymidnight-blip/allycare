# Ally Care — Value Proposition (`BUS-004`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product & Strategy Lead |
| **Source References** | `SRC-001` (Sections 2–4, 8–10, 15) |
| **Dependencies** | [`BUSINESS_MODEL.md`](BUSINESS_MODEL.md), [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) |

---

## 1. Purpose

A multi-sided campus healthcare platform fails if it solves only the administrator's problem while creating friction, anxiety, or hidden costs for students, laboratories, or bursary teams. This document defines distinct, honest, verifiable value propositions across:

- The **5 platform user groups** (matching the 5 exact Ally Care workspaces)
- **3 institutional leadership personas** (VC/Rector/Provost, Bursary/Finance, Health Services)

All claims below reflect **intended product capabilities (`PROPOSED`)** subject to pre-development delivery and clinical/legal sign-off — not live testimonials or guaranteed outcomes.

---

## 2. Value Propositions — 5 Platform User Groups

### 2.1 Students *(Workspace 1: Student Portal)*
- **Core Job-to-Be-Done:** Complete a required or voluntary campus screening programme quickly, affordably, privately, and fairly — knowing exactly what I paid for and how my information is protected.
- **Current Pains:** Unclear fee breakdowns and extra bank charges; overcrowded walk-in queues; lost paper receipts; fear of gossip, stigma, or abrupt administrative punishment from a faulty preliminary test; poor visibility into status or appeal steps.
- **Ally Care Value:**
  - Clear, itemised fee display **before** payment (including gateway charges where applicable, and access to institution-approved waivers/subsidies where configured).
  - Self-service slot booking at a verified laboratory close to campus, cutting unstructured waiting time.
  - Plain-language privacy notice explaining who can see what and why.
  - Private digital access to **own records only**, with unambiguous labelling (preliminary *presumptive* vs. *confirmed*) and clear guidance on confirmatory testing and welfare/appeal rights.
  - Privacy-preserving support ticketing without exposing sensitive result details in chats or SMS.
- **What Ally Care Will Never Do to Students:** Share raw test results publicly, trigger automatic admission denial or expulsion, or hide the right to confirmatory testing.

### 2.2 Partner Laboratories *(Workspace 2: Laboratory Portal)*
- **Core Job-to-Be-Done:** Process structured institutional cohorts efficiently while preserving full clinical autonomy, chain-of-custody rigour, and reliable payment settlement.
- **Current Pains:** Unpredictable walk-in spikes during matriculation; messy spreadsheets and unverifiable paper receipts; disputed invoices and delayed institutional payouts; manual phone calls for confirmatory referrals and corrections.
- **Ally Care Value:**
  - Smoothed, pre-booked appointment schedules matched to published laboratory capacity.
  - Digital verification of paid/waived eligibility tokens before specimen collection — eliminating uncompensated testing disputes.
  - Full clinical control retained by credentialed MLS professionals: screening entry, QC flags, validation/release gating, confirmatory referral workflow, and versioned corrections with audit trail.
  - Predictable, reconciled, **outcome-independent** payout statements aligned to the contracted SLA.
  - Stronger institutional credibility through transparent MLSCN-verification badge and quality metrics.
- **What Ally Care Will Never Do to Laboratories:** Override MLS judgement, alter released clinical values, collect specimens on the lab's behalf, or tie fees to positivity rates.

### 2.3 Institution Administrators & Programme Leads *(Workspace 3: University Dashboard)*
- **Core Job-to-Be-Done:** Run compliant, auditable, stigma-free campus screening programmes across faculties and cohorts without overwhelming campus staff or creating legal exposure.
- **Current Pains:** Disconnected lists across Admissions, Bursary, Health Services, and external vendors; incomplete reporting; student backlash over opaque fees or unfair handling; difficulty demonstrating governance rigour to Governing Councils or parents.
- **Ally Care Value:**
  - Single configurable coordination view covering onboarding progress, slot utilisation, completion rates, turnaround SLAs, and reconciliation status.
  - **Aggregate-by-default reporting** with small-group suppression preventing indirect re-identification of students in small departments.
  - Role-gated, documented-purpose access strictly where an authorised institutional policy and lawful basis permit individual review — protecting staff and students via immutable audit logs.
  - Reusable multi-programme architecture ready for future wellness or infectious-disease screenings beyond drug screening.
- **What Ally Care Will Never Do:** Turn the dashboard into a disciplinary enforcement engine or auto-flag students for suspension.

### 2.4 Ally Care Operations Team *(Workspace 4: Ally Care Operations Console)*
- **Core Job-to-Be-Done:** Onboard campuses and laboratories cleanly, keep programmes running smoothly during peak surges, reconcile every kobo, and resolve tickets rapidly without peeking into sensitive clinical data.
- **Current Pains:** Ad-hoc spreadsheets, fragmented WhatsApp groups, manual payment chases, and accidental over-privilege exposing operators to sensitive health records.
- **Ally Care Value:**
  - Purpose-built console separating operational metadata (booking status, payment status, lab capacity, ticket queues) from clinical content (blocked by default).
  - Automated double-entry ledger reconciliation, exception queues, and dual-control approval workflows for refunds and settlements.
  - Configurable programme templates and cohort capacity throttles for peak matriculation windows.

### 2.5 Quality, Compliance & Audit Personnel *(Workspace 5: Quality & Audit Workspace)*
- **Core Job-to-Be-Done:** Verify that partner labs remain credentialed, workflows stay within clinical and legal guardrails, privacy boundaries hold under scrutiny, and incidents trigger documented corrective action.
- **Current Pains:** Missing expiration tracking on lab licenses, informal correction of errors without history, undocumented incidents, and stressful manual audit preparation.
- **Ally Care Value:**
  - Live credential-expiry registry (MLSCN registration, resident MLS licenses, EQA/PT participation) wired to automated scheduling gates.
  - Immutable audit logs of sensitive reads, result amendments (preserving original version + reason + authorising professional), and privileged role grants.
  - Structured CAPA (Corrective and Preventive Action) tracking and exportable compliance packs — scoped strictly to QA/audit remit.

---

## 3. Value Propositions — Institutional Leadership Personas

Because institutional procurement involves **economic, financial, and clinical decision-makers** beyond day-to-day dashboard operators, GTM messaging must speak directly to each leadership office:

| Leadership Persona | Primary Concerns | Tailored Ally Care Value Proposition | Proof Point Required at Pilot |
|---|---|---|---|
| **Vice-Chancellor / Rector / Provost** (Executive Sponsor) | Institutional reputation, student welfare, stakeholder peace (NANS/ASUU/parents/Council), legal defensibility, avoiding unvetted vendors | Demonstrates proactive, welfare-centred, auditable governance that protects both student rights and institutional integrity — with **zero** reliance on punitive automation or unverified third-party claims. | Written pilot governance charter, legal/DPIA checklist, aggregate-only executive summary pack, and non-punitive confirmatory policy. |
| **Bursary / Finance Director** (Financial Gatekeeper) | Fee leakage, reconciliation errors, TSA/Remita or multi-party split accuracy, VAT/WHT hygiene, auditability, zero hidden charges | Double-entry transaction ledger matching every student payment, waiver, gateway fee, tax, lab payable, and institution allocation — eliminating manual bank-teller reconciliation and dispute backlogs. | Sample reconciliation report, monthly settlement statement format ([`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)), dual-control refund rules, and Bursary onboarding runbook. |
| **Director of Health Services / University Medical Centre** (Clinical Champion) | Clinical validity, lab competence, campus clinic congestion, chain of custody, student mental health & non-punitive follow-up | Extends campus health capacity via MLSCN-verified independent labs and formal GC-MS / LC-MS/MS confirmatory pathways — reducing congestion inside university clinics while keeping clinical governance intact and stigma low. | MLSCN verification dossier, confirmatory SOP outline, sample result-release language (presumptive vs. confirmed), and welfare referral workflow. |

---

## 4. Messaging Guardrails (What Sales & Product Copy Must Avoid)

1. Never claim government partnership, NDLEA portal integration, or Federal Ministry of Education endorsement.
2. Never promise "100% drug-free campuses" or "instant expulsion prevention" — position Ally Care around *dignified coordination, verification, and student-health governance*.
3. Never advertise clinical diagnosis performed by Ally Care — credit partner laboratories clearly.
4. Never frame student screening revenue as a profit-generating "levy opportunity" dependent on positive cases.

---

## 5. Cross-References

- Go-to-market positioning & stakeholder sensitivities: [`GO_TO_MARKET_STRATEGY.md`](GO_TO_MARKET_STRATEGY.md)
- Pricing transparency & waiver guardrails: [`PRICING_FRAMEWORK.md`](PRICING_FRAMEWORK.md)
- Workspace & screen inventory: [`SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md)
- Clinical boundaries: [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md)
