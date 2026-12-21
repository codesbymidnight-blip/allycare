# Ally Care — Business Model (`BUS-001`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder / Strategy Lead |
| **Source References** | `SRC-001` (Sections 1–4, 7, 9, 18), `SRC-002`; external references tracked in [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md) |
| **Dependencies** | [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`source-register.md`](../00-foundation/source-register.md) |

---

## 1. Executive Summary

Ally Care is a bootstrapped, multi-tenant **B2B2C digital healthcare coordination platform** enabling recognised Nigerian tertiary institutions (universities under NUC, polytechnics/technical institutions under NBTE, and colleges of education under NCCE) to run structured, auditable, student-respecting screening programmes through independently operated, verified partner laboratories.

**Fact vs. Proposal Boundary:**
- **Verified Fact (`SRC-001`):** Parent organisation is Ally Partners; proposed operating entity is *Ally Care Health Technologies Limited* (subject to Corporate Affairs Commission [CAC] and trademark clearance — see `DEC-001` / `RSK-001`). Ally Care launches exclusively as a coordination platform, not a laboratory, diagnostic provider, or specimen-collection operator.
- **Proposed Recommendation (`PROPOSED`):** Start with a single-institution drug-screening coordination pilot using configurable fee schedules, proving operational reliability and governance integrity before expanding to additional campuses and non-drug health programmes (general wellness, infectious disease, occupational, and pre-employment screening).
- **Open Decisions:** Legal entity/brand clearance (`DEC-001`), pilot institution fee bearer and split structure (`DEC-004`), and whether Phase 2 introduces subscription or retainer fees for institutional health centres alongside per-participant coordination fees.

> [!IMPORTANT]
> **Hard Commercial Rule — Zero Outcome-Linked Revenue:** Ally Care's revenue, fees, discounts, rebates, lab commissions, and staff performance incentives must **never** depend on positive, negative, invalid, or confirmatory test outcomes. No pricing model may reward higher detection rates or penalise low positivity rates (`SRC-001` Section 3).

> [!CAUTION]
> **No Hardcoded Historical Pricing:** Historical proposal figures associated with AE-FUNAI (such as a `₦30,000` component or a `30/70` split) are **explicitly rejected as national defaults** (`DEC-004`, `SRC-DISC-005`). Every contract uses an independently negotiated, database-configured fee schedule.

---

## 2. Lean Business Model Canvas (`PROPOSED`)

| Canvas Block | Ally Care Design |
|---|---|
| **Problem** | Tertiary institutions running student health/screening programmes rely on fragmented paper lists, manual bank-teller reconciliation, unverified walk-in vendors, weak chain-of-custody tracking, delayed or stigmatising result handling, and lack of aggregate audit-ready oversight. Students face opaque fees, long queues, poor privacy, and anxiety around how results are used. Independent laboratories face irregular institutional volume, delayed invoicing, and manual cohort scheduling. |
| **Customer Segments** | **Primary Buyers / Sponsors:** Recognised Nigerian tertiary institutions — universities (NUC), polytechnics (NBTE), colleges of education (NCCE) — spanning leadership (VC/Rector/Provost), Bursary/Finance, Health Services, and Student Affairs.<br>**End Participants:** Admitted/enrolled students (and in Phase 2+, staff or occupational cohorts).<br>**Supply-Side Partners:** MLSCN-registered clinical laboratories and confirmatory reference laboratories (GC-MS / LC-MS/MS capability). |
| **Unique Value Proposition** | One accountable digital coordination layer connecting campuses, verified independent laboratories, and students — separating **clinical accountability** (partner labs) from **institutional governance** (aggregate-first dashboards) while enforcing privacy, double-entry financial transparency, and non-punitive confirmatory pathways. |
| **Solution (5 Workspaces)** | (1) **Student Portal** (onboarding, notice/consent, payment, booking, own results), (2) **Laboratory Portal** (queue, specimen/workflow events, credentialed validation & release), (3) **University Dashboard** (aggregate-default cohort metrics with small-group suppression; audited role-gated student access only where authorised), (4) **Ally Care Operations Console** (onboarding, capacity, support, finance reconciliation — no blanket clinical access), (5) **Quality & Audit Workspace** (MLSCN verification oversight, immutable audit, CAPA). |
| **Channels** | Direct founder-led institutional partnerships, university health-director networks, Committee of Vice-Chancellors (CVC) / institutional registrar briefings (without assuming any government endorsement), partner laboratory referrals, and pilot-site evidence case studies. |
| **Revenue Streams** | Configurable per-participant **platform coordination fee** (contract-specific; see [`REVENUE_MODEL.md`](REVENUE_MODEL.md) and [`PRICING_FRAMEWORK.md`](PRICING_FRAMEWORK.md)), plus optional future (`DEFERRED`) institutional onboarding/setup fees, enterprise analytics/reporting modules, and multi-programme annual licensing. Strictly outcome-independent. |
| **Cost Structure** | Cloud hosting & managed database/backup infrastructure, payment gateway fees (+ 7.5% VAT on gateway fees where applicable), SMS/email transactional messaging, onboarding & campus-launch operations, tiered support, laboratory verification/QA oversight, legal/NDPA/DPIA/clinical-governance advisory, and founder/core-team bootstrapping costs. See [`UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md`](../12-business-and-finance/UNIT_ECONOMICS_AND_COST_ASSUMPTIONS.md). |
| **Key Metrics (Outcome-Neutral)** | Active institutions onboarded, MLSCN-verified lab utilisation %, appointment-to-check-in completion rate, specimen rejection/recollection rate, screening turnaround time (SLA adherence), payment reconciliation accuracy (target 100% matched ledger), student support resolution time, audit-log integrity pass rate, and repeat programme renewal rate. **Explicitly excluded:** positivity rate as a KPI or revenue target. |
| **Unfair Advantage (To Be Built)** | Domain-specific multi-tenant architecture enforcing clinical/privacy boundaries server-side, immutable double-entry settlement ledger with automated reconciliation, non-punitive governance design suited to Nigerian campus stakeholder realities (NANS/ASUU/CVC), and reusable 12-module coordination core adaptable to broader campus health programmes. |

---

## 3. Multi-Sided Value Flows

Ally Care coordinates **four distinct flows** across three primary counterparties without taking clinical custody of specimens or diagnosing students.

```mermaid
flowchart LR
    INST["Tertiary Institution (Governance & Programme Sponsor)"]
    STU["Students (Screening Participants)"]
    ALLY["Ally Care Platform (Coordination & Ledger)"]
    LAB["Verified Partner Labs (Clinical & Confirmatory Testing)"]
    PAY["Payment Gateway (Licensed Collector)"]

    INST -->|"Programme rules, cohort eligibility & approved fee schedule"| ALLY
    ALLY -->|"Aggregate-first dashboards (small-group suppressed) & audit exports"| INST
    STU -->|"Onboarding, notice/consent, slot booking & support requests"| ALLY
    ALLY -->|"Digital scheduling, status updates & own result release view"| STU
    STU -->|"Contracted fee payment"| PAY
    PAY -->|"Verified settlement webhook & payout"| ALLY
    ALLY -->|"Reconciled lab payable (outcome-independent)"| LAB
    ALLY -->|"Reconciled institution allocation (if contracted)"| INST
    ALLY -->|"Pre-scheduled worklist & masked/scoped cohort refs"| LAB
    LAB -->|"Clinical collection, testing, MLS validation, confirmatory referral & immutable release"| STU
    LAB -->|"Validated result state, QA metrics & SLA events"| ALLY
```

*Note on result flow:* Partner laboratories hold legal and clinical authorship of results. Ally Care routes the validated record securely into the Student Portal (and permitted oversight views) without altering clinical meaning or displaying presumptive positives as definitive diagnoses.

---

## 4. Platform Positioning Across the 12 Domain Modules

| Phase | Programme Scope | Primary Modules Leveraged | Commercial Posture |
|---|---|---|---|
| **Phase 1 — Pilot & Initial Launch** | Institution-approved student drug-screening coordination (single pilot → initial regional expansion) | All 12 modules: (1) Identity & Membership, (2) Tenant & Institution, (3) Programme Management, (4) Student Onboarding, (5) Provider Network, (6) Scheduling, (7) Screening Coordination, (8) Results, (9) Finance, (10) Communications, (11) Dashboards & Reports, (12) Quality, Support & Audit | Per-participant configurable coordination fee; low fixed overhead; bootstrapped runway discipline. |
| **Phase 2 — Multi-Programme Campus Expansion (`DEFERRED`)** | General wellness, infectious disease, mental-health referral coordination, annual/medical-clearance screenings | Same 12-module core using programme templates (avoiding drug-screening hardcoding) | Expanded per-programme fees or bundled annual institutional platform fee (subject to validation). |
| **Phase 3 — Adjacent Institutional & Enterprise (`DEFERRED`)** | Occupational health, pre-employment screening, private multi-campus networks | Same 12-module core + optional API/HR/HMO integrations | B2B SaaS + per-event coordination hybrid (subject to legal/regulatory review). |

---

## 5. Structural Constraints & Non-Negotiables

Every commercial arrangement and business-model iteration must satisfy these constraints from [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) (`SRC-001` Section 3):

1. **Asset-Light Coordination Only:** Ally Care does not buy laboratory analysers, lease collection booths, employ phlebotomists for clinical testing, or operate labs at launch.
2. **No Clinical Interpretation:** Automated flags, risk scores, or diagnostic labels generated by Ally Care software are prohibited.
3. **Zero Automatic Adverse Actions:** A screening result never triggers automatic admission denial, expulsion, hostel revocation, or disciplinary sanctions.
4. **No Assumed Federal Mandate:** The business model must be commercially viable through voluntary, institution-approved programmes — never relying on claimed NDLEA or Federal Ministry of Education mandates, endorsements, or portal integrations (`RSK-002`).
5. **Privacy-Preserving Transparency:** Institutional value derives from operational completion rates, turnaround visibility, compliance assurance, and de-identified aggregate trend reporting — not surveillance of individual students.
6. **Financial Neutrality:** Zero commissions, kickbacks, or variable fees tied to positive results, confirmatory test volume targets, or lab-referred treatment monetisation.
7. **Pre-Live Gate:** No live student funds or live health records may be processed before Nigerian legal/NDPA 2023/GAID review, clinical-governance sign-off, MLSCN verification of launch labs, and naming clearance (`DEC-001`).

---

## 6. Cross-References

- Operating boundaries & accountability split: [`BUSINESS_OPERATING_MODEL.md`](BUSINESS_OPERATING_MODEL.md)
- Ecosystem counterparties: [`PARTNER_ECOSYSTEM.md`](PARTNER_ECOSYSTEM.md)
- Stakeholder value propositions: [`VALUE_PROPOSITION.md`](VALUE_PROPOSITION.md)
- Bootstrapped entry path: [`GO_TO_MARKET_STRATEGY.md`](GO_TO_MARKET_STRATEGY.md)
- Fee taxonomy & pricing guardrails: [`REVENUE_MODEL.md`](REVENUE_MODEL.md), [`PRICING_FRAMEWORK.md`](PRICING_FRAMEWORK.md)
- Strategic & commercial risks: [`BUSINESS_RISK_ANALYSIS.md`](BUSINESS_RISK_ANALYSIS.md)
- Governance tracking: [`DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md), [`RISK_REGISTER.md`](../14-governance/RISK_REGISTER.md)
