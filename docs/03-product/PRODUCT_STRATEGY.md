# Ally Care — Product Strategy

| Field | Value |
|---|---|
| **Document ID** | `PRD-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 1–3, 5, 7, 13, 17–18), `SRC-002` |
| **Dependencies** | [`PRODUCT_VISION.md`](PRODUCT_VISION.md), [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../02-business-strategy/BUSINESS_MODEL.md`](../02-business-strategy/BUSINESS_MODEL.md) |

> **Status Distinction:** Operating boundaries, initial use case, and phased expansion direction come from `SRC-001` (**VERIFIED FROM SOURCE**). Build-vs-buy choices, moat framing, and rollout sequencing are **PROPOSED** recommendations awaiting founder review.

---

## 1. Strategic Context

Ally Care operates in a sensitive, policy-volatile Nigerian market as a **bootstrapped** independent company (`SRC-001` §2; `RSK-002`). Winning requires resisting two opposite traps:
- **Under-engineering risk:** Launching a brittle MVP with weak tenancy, sloppy consent capture, ad-hoc payments, or poor clinical terminology invites catastrophic legal, privacy, and reputational failure.
- **Over-engineering risk:** Building microservices, custom payment rails, owned lab facilities, or speculative multi-country features before closing one paid pilot exhausts capital.

Our strategy resolves this tension through **a disciplined, single-pilot modular monolith built with enterprise-grade governance cores and configurable programme abstractions.**

---

## 2. Strategic Pillars

| Pillar | Objective | Product Proof Point |
|---|---|---|
| **1. Trust & Governance as a Differentiator** | Make Ally Care the safest choice for risk-averse vice-chancellors, ethics boards, legal counsel, and students. | Aggregate-by-default University Dashboard, small-group suppression, explicit presumptive-vs-confirmatory states, zero automated disciplinary triggers, immutable audit logs. |
| **2. Configurable Programme Engine** | Launch fast on one approved drug-screening use case without hardcoding business rules for future markets. | Versioned `Programme` entity governing service panels, eligibility rules, authorisation notices, recipient policies, confirmatory pathways, and fee schedules per contract. |
| **3. Multi-Partner Asset-Light Network** | Scale geographically across Nigeria without owning labs or employing collection technicians. | `Provider Network` module onboarding independent MLSCN-verified laboratories with credential expiry gates, scoped service assignments, and automated payable ledger tracking. |
| **4. Financial Precision & Outcome Neutrality** | Eliminate manual fee-splitting disputes, ghost receipts, and perverse incentives. | Immutable balanced ledger separating gross fee, taxes, gateway fees, lab payable, Ally Care fee, and institution allocation; signed webhook verification; zero outcome-linked revenue. |
| **5. Operational Resilience Under Local Realities** | Work reliably during matriculation traffic surges and intermittent mobile connectivity. | Stateless horizontal API design, database-level booking concurrency control, asynchronous queues/read models, lightweight mobile-first Student Portal, and SMS/email retry resilience. |

---

## 3. Phased Expansion Strategy

```mermaid
flowchart LR
    P0["Phase 0: Discovery & Gates<br/>(Docs, Legal, Naming, Pilot MOU)"] --> P1["Phase 1: Controlled Campus Pilot<br/>(Single Institution Drug-Screening Coordination)"]
    P1 --> P2["Phase 2: Multi-Institution Tertiary Scale<br/>(Universities, Polytechnics, Colleges of Education)"]
    P2 --> P3["Phase 3: Expanded Campus Health Programmes<br/>(General Wellness & Infectious Disease Screening)"]
    P3 --> P4["Phase 4: Beyond-Campus Workforce Markets<br/>(Occupational & Pre-Employment Screening)"]
```

| Phase | Target Programmes & Market | Key Product Additions | Mandatory Exit / Advance Gate |
|---|---|---|---|
| **Phase 0: Pre-Dev & Governance** | Foundation only (no live code/data). | Approved PRD, architecture, threat model, legal/naming review (`DEC-001`), pilot MOU requirements. | Founder sign-off on brand, MVP scope, and stack. |
| **Phase 1: Pilot-Ready Drug-Screening Coordination** | 1 approved Nigerian tertiary institution; drug-screening coordination with verified partner lab(s) and confirmatory referral pathway. | All 5 workspaces (MVP cutline), 12 domain modules core, balanced ledger, synthetic sandbox → live pilot gate. | NDPA/DPIA legal review, clinical SOP sign-off, MLSCN lab verification, security & load test evidence, formal go/no-go. |
| **Phase 2: Multi-Institution Tertiary Expansion** | Multiple universities (NUC), polytechnics (NBTE), colleges of education (NCCE); regional lab network. | Self-service roster tooling, multi-lab routing rules, enhanced QA/CAPA dashboards, automated reconciliation reports, optional approved SIS adapters. | Proven pilot SLA achievement, clean financial reconciliation, zero critical tenant-isolation or privacy incidents. |
| **Phase 3: Configurable Campus Health Programmes** | General wellness, matriculation medicals, and institution-approved infectious disease screening programmes. | Programme template cloning, non-drug clinical panel schemas, multi-programme student wallet/history view, updated consent templates per programme type. | Clinical governance approval per new programme type; brand tagline review (`DEC-010`). |
| **Phase 4: Occupational & Pre-Employment Markets** | Nigerian employers, industrial contractors, and occupational health cohorts. | Employer tenant archetype, HR-safe fit/clearance coordination policies (non-diagnostic), enterprise invoicing/PO workflows, approved partner API webhooks. | Dedicated market validation, legal review of labour/employment data-protection rules, proven Phase 2–3 unit economics. |

*Note on Phase 1 Policy Hedging (`RSK-002`):* Even within Phase 1, building a **configurable programme engine** ensures that if an institution pivots from drug screening toward general wellness/matriculation health screening, core platform assets remain reusable with zero architectural rewrite.

---

## 4. Build vs. Buy vs. Partner Strategy (`PROPOSED`)

Because Ally Care is bootstrapped, custom engineering effort is reserved strictly for differentiating domain logic, tenancy, governance, and UX.

| Capability Area | Decision | Rationale | Integration / Control Guardrail |
|---|---|---|---|
| **Multi-tenant core, RBAC/ABAC, workflow state machine, audit engine** | **BUILD** | Core IP, clinical-safety boundary, and primary trust differentiator; cannot be outsourced to generic SaaS. | Enforced server-side with full automated test coverage. |
| **Configurable programme & fee-split ledger engine** | **BUILD** | Eliminates hardcoded contract pricing (`DEC-004`) and enforces immutable financial integrity. | Double-entry balanced ledger; no external dependency for truth of balance. |
| **Five role-specific web workspaces** | **BUILD** | Generic admin templates fail accessibility, privacy, and role-task needs (`SRC-001` §15). | Shared bespoke design system aligned to `SRC-002` palette & WCAG 2.2 AA. |
| **Payment processing & acquiring** | **BUY / INTEGRATE** | Building licensed acquiring rails or storing card data is prohibited and prohibitive. | Licensed Nigerian PSP(s) behind adapter interface; signed webhooks; server-to-server verification; zero raw card storage. |
| **Transactional Email & SMS / OTP delivery** | **BUY / INTEGRATE** | Carrier deliverability and DND routing in Nigeria require specialised providers. | Feature-flagged provider adapters; privacy-safe message templates (no result content in SMS/previews). |
| **Object storage, managed PostgreSQL, Redis, observability** | **BUY (Managed Cloud)** | Reduces ops burden for a small bootstrapped team while improving encryption/backup reliability. | Data-residency and cross-border NDPA review required prior to region selection (`SRC-001` §18). |
| **Specimen collection, assays, clinical validation & confirmatory testing** | **PARTNER** | Core non-negotiable business boundary (`SRC-001` §3). | Written SLAs, MLSCN verification, independent liability, referral lab coverage for confirmatory testing. |
| **University SIS / Student Portal SSO** | **PARTNER (Post-MVP / Optional)** | Integration speeds vary widely across institutions. | Feature-flagged adapter only; never activated without written agreement. Phase 1 uses secure bulk CSV/XLSX import. |
| **Government / NDLEA / FME portals** | **DO NOT BUILD / ASSUME** | No written approval or technical specification exists (`SRC-001` §2, §13). | Zero scraping, simulation, or endorsement claims. |

---

## 5. Competitive Moat & Defensibility (`PROPOSED`)

Generic hospital/LIS software, university fee portals, and standalone diagnostic apps each solve only one slice of institutional screening. Ally Care's durable moat compounds across four layers:

1. **Governance & Audit Credibility:** Once an institution's legal counsel, medical director, and bursary approve a digital workflow featuring aggregate small-group suppression, dual-control result authorisation, immutable corrections, and balanced fee ledgers, switching back to spreadsheets or generic tools creates unacceptable compliance friction.
2. **Configurable Institutional Contract Engine:** Rapidly onboarding a new institution with bespoke panel rules, notice versions, fee splits, tax lines, and suppression floors—without branching code—lowers marginal onboarding cost with every signed tenant.
3. **Verified Multi-Lab Supply Network:** Aggregating independently credentialed Nigerian laboratories (including confirmatory GC-MS / LC-MS/MS capacity) gives institutions redundancy, transparent turnaround tracking, and quality benchmarking they cannot easily build alone.
4. **Longitudinal Operational Trust & Data Quality (Aggregate):** Anonymised, strictly non-identifying operational benchmarks (booking fill rates, rejection root causes, turnaround SLAs) improve scheduling accuracy and institutional planning without monetising personal health outcomes.

---

## 6. Key Strategic Risks & Mitigations

| Risk ID | Risk Summary | Strategic Response |
|---|---|---|
| `RSK-001` | Naming/trademark collision with `ALLYCare` (BAS Group). | Complete CAC/trademark search before final domain, print, or store filings (`DEC-001`). Architecture & repo remain brand-tokenised for easy renaming if required. |
| `RSK-002` | NDLEA / FME policy shifts or stakeholder pushback (NANS, ASUU, CVC). | Position platform as student-welfare, voluntary/institution-approved, non-punitive coordination infrastructure; support non-drug wellness programmes on the same engine. |
| `RSK-003` | Clinical/privacy harm from presumptive positive mishandling or leaks. | Enforce confirmatory workflow, zero automated adverse actions, aggregate-by-default reporting, and pre-pilot legal/clinical sign-off gates. |
| `RSK-STR-01` | Slow university procurement cycles straining bootstrapped runway. | Target one champion pilot institution first; keep cloud/tooling costs lean; maintain clean modular monolith with minimal vendor lock-in. |
| `RSK-STR-02` | Limited confirmatory laboratory (GC-MS / LC-MS/MS) capacity in regional Nigerian cities. | Support explicit **confirmatory referral workflows** allowing a primary local screening lab to refer specimens to a separately contracted regional reference lab. |
| `RSK-STR-03` | Payment gateway outages or webhook delays during peak matriculation days. | Dual-path server-to-server verification, idempotent reconciliation worker, clear pending-verification UX, and feature-flagged secondary PSP adapter readiness. |

---

## 7. Strategic Alignment Check

- All Phase 1 investments reinforce the 15 non-negotiable clinical & business boundaries in [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md).
- Detailed functional commitments are specified in [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md), scoped into releases in [`PRODUCT_SCOPE.md`](PRODUCT_SCOPE.md) and [`MVP_DEFINITION.md`](MVP_DEFINITION.md), and tracked commercially via [`BUSINESS_MODEL.md`](BUSINESS_MODEL.md).
