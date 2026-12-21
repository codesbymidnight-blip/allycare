# Ally Care — Product Vision

| Field | Value |
|---|---|
| **Document ID** | `PRD-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 1–4, 15, 18), `SRC-002` |
| **Dependencies** | [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../00-foundation/source-register.md`](../00-foundation/source-register.md), [`../01-market-research/NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md) |

> **Status Distinction:** Facts attributed to `SRC-001` or `SRC-002` are baseline project inputs (**VERIFIED FROM SOURCE**). Strategic positioning and target-outcome statements below are **PROPOSED** recommendations awaiting founder sign-off. Legal, naming (`DEC-001`), and clinical policies remain **OPEN DECISIONS**.

---

## 1. Vision Statement

**To become Nigeria's most trusted, privacy-preserving digital infrastructure for coordinating fair, transparent, and clinically accountable institutional health-screening programmes.**

*Working Brand Note (`DEC-001`):* "Ally Care" (proposed entity: Ally Care Health Technologies Limited, parent: Ally Partners) is subject to Corporate Affairs Commission (CAC) availability, trademark clearance, and resolution of the naming conflict with active Nigerian brand `ALLYCare` (BAS Group). Product vision and architecture remain valid independent of the final cleared brand name.

---

## 2. Mission Statement

Ally Care exists to replace fragmented spreadsheets, paper vouchers, opaque manual laboratory handoffs, and stigmatising campus workflows with one secure, multi-tenant coordination platform connecting **tertiary institutions**, **students**, and **independently operated, verified partner laboratories**—without ever usurping clinical judgement, student dignity, or institutional due process.

---

## 3. Problem Statement

Recognised Nigerian tertiary institutions—universities (NUC-regulated), polytechnics/technical institutions (NBTE-regulated), and colleges of education (NCCE-regulated)—increasingly evaluate or operate structured campus health-screening programmes, including institution-approved drug screening (`SRC-001` §2; policy volatility tracked under `RSK-002`). Where programmes are run manually or on ad-hoc software, four structural failures emerge:

| Stakeholder | Core Pain Without Dedicated Coordination Infrastructure | Consequence |
|---|---|---|
| **Students** | Unclear eligibility and preparation guidance; opaque fee splits and unverified payment receipts; long physical queues; fear of unauthorised disclosure or unfair automatic consequences. | Confusion, mistrust, payment disputes, delayed matriculation/clearance, psychological distress, and stigma. |
| **Partner Laboratories** | Disorganised campus arrival surges; mismatched student identities; missing referral history; manual result sheets and unversioned corrections; delayed settlement reconciliation. | Specimen rejections, transcription errors, clinical liability exposure, poor turnaround times (TAT), and cash-flow friction. |
| **Tertiary Institutions** | Poor visibility into cohort completion and lab capacity; risk of accidentally seeing identifiable sensitive health records; difficulty auditing vendor payments and programme compliance. | Administrative bottlenecks, governance and NDPA 2023 exposure, reputational harm, and weakened student trust. |
| **Quality & Oversight Teams** | No unified trail linking consent/authorisation, specimen ID, preliminary vs. confirmatory testing, credentialed sign-off, and dispute handling. | Inability to prove fairness, clinical accountability, or financial integrity during institutional or regulatory review. |

---

## 4. Target Market

### 4.1 Phase 1 Primary Market (`VERIFIED FROM SOURCE` — `SRC-001` §2)
- **Recognised Nigerian tertiary institutions:** Federal, state, and private universities, polytechnics, colleges of education, and allied accredited tertiary institutions.
- **Entry Motion:** Single approved pilot institution with written institutional approval, qualified legal/privacy review, and verified MLSCN-licensed partner laboratory coverage before any broader rollout.
- **Important Market Constraint (`RSK-002`):** Ally Care does **not** assume or rely on a federal mandate, NDLEA directive, or Federal Ministry of Education portal integration. Institutional adoption is evaluated strictly on written institutional approval and clear value to student welfare, operational order, and clinical governance.

### 4.2 Future Expansion Markets (`PROPOSED` — Configurable Programme Types)
1. General student wellness and matriculation medical screening coordination.
2. Infectious disease screening programmes (institution-approved).
3. Occupational health screening for industrial/campus personnel.
4. Pre-employment and workforce screening coordination for Nigerian employers.

*(Brand Tagline Note `DEC-010`: `SRC-002` supplies the tagline `Coordinated Campus Healthcare`, which accurately fits Phase 1. Expansion beyond tertiary campuses will require a tagline review.)*

---

## 5. Product Principles

Every product requirement, screen, API contract, and workflow decision must uphold these eight principles derived from `SRC-001` §§1–3, 14–15:

| # | Principle | Practical Rule in Product Design |
|---|---|---|
| **P1** | **Coordinator, Never Clinician** | Ally Care manages logistics, authorisation records, scheduling, payments, routing, and oversight. Partner labs own specimen collection, testing, clinical validation, and result release. |
| **P2** | **Presumptive Means Presumptive** | Preliminary immunoassay positives are never displayed, exported, or described as definitive diagnoses. Confirmatory testing workflows (e.g., GC-MS / LC-MS/MS via qualified partners) are first-class citizens. |
| **P3** | **Welfare Over Punishment** | Zero automated expulsion, admission denial, clearance blocking, or disciplinary action is ever triggered by a screening result. Human review, due process, and support referrals govern outcomes. |
| **P4** | **Privacy by Default, Access by Purpose** | University dashboards default to aggregate, small-group-suppressed reporting. Individual student-level visibility requires an explicit authorised role, declared purpose, MFA, and immutable audit trail. |
| **P5** | **Outcome-Neutral Economics** | Platform fees, partner payables, institutional allocations, and staff KPIs never depend on positive or negative screening results. |
| **P6** | **Integrity Over Convenience** | Multi-tenant boundaries, RBAC/ABAC permissions, state-machine transitions, financial ledger balances, and payment verifications are enforced **server-side**—never trusted from client UI or browser redirects. |
| **P7** | **Immutable Accountability** | Result corrections preserve original versions and reasoning; financial entries are append-only balanced ledger records; sensitive access and state transitions produce tamper-evident audit logs. |
| **P8** | **Built for Real Nigerian Constraints** | Bootstrapped cost discipline (modular monolith first), mid-range Android mobile-first student UX, resilient intermittent 3G/4G handling, clear plain-English guidance, and WCAG 2.2 AA accessibility. |

---

## 6. North-Star Impact Statement

**`PROPOSED` North-Star Impact:**
> **% of eligible, authorised students in an active institutional programme who complete a verified, fairly governed screening journey (from notice/authorisation through booking, coordinated collection, authorised result release—including confirmatory resolution where indicated—and reconciled settlement) within contracted SLA windows, with zero unauthorised disclosures and zero automated adverse actions.**

Because Ally Care is an ethical coordination platform, **positive test rate, number of flagged students, and disciplinary outcomes are explicitly forbidden as success metrics.** See [`PRODUCT_SUCCESS_METRICS.md`](PRODUCT_SUCCESS_METRICS.md).

---

## 7. Explicit Product Non-Goals

To preserve legal clarity, clinical safety, and bootstrapped focus, Ally Care **will NOT**:

1. Own, lease, or operate physical diagnostic laboratories or specimen-collection centres at launch.
2. Perform laboratory assays, interpret diagnostic images/markers, validate results, or diagnose substance-use disorders.
3. Replace a full Laboratory Information System (LIS) inside partner laboratories (the Laboratory Portal coordinates Ally Care-assigned work, handoffs, and result authorisation interfaces).
4. Trigger automated student expulsion, suspension, admission withdrawal, or disciplinary penalties based on screening outcomes.
5. Act as a law-enforcement surveillance tool or share student health records with agencies without explicit lawful basis and documented authority.
6. Claim, advertise, simulate, or scrape NDLEA, Federal Ministry of Education, or other government portals without written approval and formal technical agreements.
7. Store raw payment cardholder data (PAN, CVV, PIN) or bypass licensed payment-service-provider verification.
8. Process real student health or screening data inside development, staging, demo, or AI coding environments (synthetic data only).
9. Hardcode historic AE-FUNAI prices (e.g., `₦30,000`) or revenue splits (e.g., `30/70`) as global defaults (`DEC-004`).

---

## 8. Five Core Workspaces at a Glance

| # | Workspace | Who Uses It | Primary Value Proposition |
|---|---|---|---|
| 1 | **Student Portal** | Enrolled/admitted students | Calm, mobile-first guidance from eligibility and consent through verified payment, appointment pass, private result access, and support/appeals. |
| 2 | **Laboratory Portal** | Verified partner lab staff & credentialed MLS authorisers | Focused work queue, check-in, specimen ID/rejection handling, processing & result entry, dual-control authorisation, confirmatory referrals, and QC tracking. |
| 3 | **University Dashboard** | Programme leads, registrars, medical/counselling leads, bursary observers | Real-time programme oversight, cohort onboarding completion, slot distribution, aggregate small-group-suppressed reporting, and fee allocation summaries. |
| 4 | **Ally Care Operations Console** | Internal Ally Care ops, onboarding, finance & support staff | Tenant/provider onboarding, programme publishing, exception recovery, immutable ledger reconciliation/refunds, queue health, and break-glass governance. |
| 5 | **Quality & Audit Workspace** | Authorised QA, compliance & audit personnel | Credential/licence evidence, QC/EQA monitoring, turnaround & rejection analytics, incident/CAPA registers, and tamper-evident audit exploration. |

---

## 9. Important Limitation

This document establishes product vision and guiding principles—it is **not** legal advice, clinical protocol, regulatory approval, or proof of institutional adoption. All live-pilot activities remain gated on qualified Nigerian legal/NDPA 2023 review, clinical governance approval, verified partner laboratories, and explicit written institutional approval (`SRC-001` Important Limitation).
