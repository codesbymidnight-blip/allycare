# Ally Care — Business Operating Model (`BUS-002`)

| Field | Value |
|---|---|
| **Document ID** | `BUS-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations & Product Lead |
| **Source References** | `SRC-001` (Sections 2–5, 7–9, 14) |
| **Dependencies** | [`BUSINESS_MODEL.md`](BUSINESS_MODEL.md), [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md) |

---

## 1. Purpose

This document defines **how Ally Care actually operates** by drawing hard, auditable boundaries across four distinct layers of responsibility:

1. **Software Platform Layer** (Ally Care multi-tenant system)
2. **Human Operations Layer** (Ally Care lean bootstrapped team)
3. **Partner Laboratory Clinical Layer** (MLSCN-verified independent labs & confirmatory labs)
4. **Institution Governance Layer** (tertiary institution leadership, Health Services, Bursary, Student Affairs)

Blurring these boundaries creates clinical liability, data-protection breaches under NDPA 2023, financial-control failures, and stakeholder distrust. Keeping them explicit ensures every action, record, and dispute has a single accountable owner.

---

## 2. Four-Layer Accountability Architecture

```mermaid
flowchart TD
    subgraph L4["Layer 4: Institution Governance (Data Controller / Programme Sponsor)"]
        I1["Approve programme policy, lawful basis & student notice"]
        I2["Confirm eligible cohort & funding/fee-bearer rules"]
        I3["Review aggregate dashboards (small-group suppressed)"]
        I4["Run non-punitive welfare, counselling & appeals process"]
    end

    subgraph L1["Layer 1: Ally Care Software Platform (Coordination Layer)"]
        S1["Enforce tenant isolation, RBAC & workflow state machine server-side"]
        S2["Coordinate onboarding, consent capture, payments & appointment slots"]
        S3["Route immutable lab results & versioned corrections without altering clinical meaning"]
        S4["Maintain double-entry financial ledger & tamper-evident audit logs"]
    end

    subgraph L2["Layer 2: Ally Care Human Operations (Bootstrapped Team)"]
        O1["Onboard institutions, Bursary setups & programme configs"]
        O2["Source, verify (MLSCN/QA) & monitor partner laboratories"]
        O3["Staff tiered privacy-preserving support (no clinical data in tickets)"]
        O4["Run reconciliation reviews, dual-control refunds & incident triage"]
    end

    subgraph L3["Layer 3: Partner Laboratory Clinical Accountability (Independent Operator)"]
        C1["Physical check-in, identity check & chain-of-custody specimen collection"]
        C2["Immunoassay screening & quality control (EQA/PT)"]
        C3["Resident MLS clinical validation, interpretation & result release"]
        C4["Confirmatory testing (GC-MS / LC-MS/MS) referral & versioned corrections"]
    end

    L4 -->|"Policy & Cohort Authorisation"| L1
    L4 <-->|"MOU, Governance & Escalations"| L2
    L1 <-->|"Worklists, Slot Sync & Result Events"| L3
    L2 <-->|"SLA, Credential Audits & CAPA"| L3
    L1 <-->|"Ops Console & QA Workspace (No Blanket Clinical Access)"| L2
```

---

## 3. RACI Accountability Matrix Across Core Processes

*Legend: **R** = Responsible (executes), **A** = Accountable (final authority/liability), **C** = Consulted, **I** = Informed.*

| Operational Activity | Institution Governance | Ally Care Platform | Ally Care Human Ops | Partner Laboratory |
|---|---|---|---|---|
| Programme mandate, student welfare policy & non-punitive rules | **A / R** | I | C | I |
| Lawful basis / consent wording & privacy notice approval* | **A** (with legal counsel) | R (presents & logs) | C (coordinates review) | C |
| Eligibility roster generation & cohort approval | **A / R** | R (imports/validates) | C | I |
| MLSCN credential verification & partner onboarding | I | R (stores expiry gates) | **A / R** | C (submits proofs) |
| Appointment slot capacity & check-in balancing | C | R (enforces limits) | **A** (monitors load) | R (publishes capacity) |
| Payment collection, verification & double-entry ledger | I (receives allocation) | **R** (automated) | **A** (dual-control review) | I (receives payable) |
| Refund / fee-adjustment approval | C (if sponsor-funded) | R (records reversal) | **A / R** (dual control) | I |
| Specimen collection, labelling & chain of custody | I | I (status events only) | I | **A / R** |
| Laboratory assay execution & QC checks | — | — | — | **A / R** |
| Professional validation & result release | — | R (routes unmodified) | — (NO access) | **A / R** (MLS sign-off) |
| Presumptive-positive confirmatory pathway (GC-MS / LC-MS/MS) | I (aggregate count only) | R (tracks referral state) | C (SLA monitoring) | **A / R** |
| Result correction / amendment (preserving original) | I (aggregate recalc) | R (immutable versioning) | I (audit alert) | **A / R** (gives reason) |
| Aggregate reporting & small-group suppression | **A** (consumer) | **R** (enforces threshold) | I | — |
| Privileged student-level view (where legally authorised) | **A / R** (named role + purpose) | R (gates & audits) | — (prohibited by default) | R (own tested records) |
| Student counselling, appeals & welfare follow-up | **A / R** | I (optional referral flag) | C (support routing) | C (retest/clarification) |
| Quality audit, CAPA tracking & lab suspension | I | R (logs & enforces lock) | **A / R** (QA role) | R (remediates) |

*\*Requires qualified Nigerian legal, NDPA 2023 / NDPC GAID, and clinical-governance sign-off prior to live data processing (`SRC-001` Section 3).*

---

## 4. Mapping the 5 Workspaces to Operating Layers

| Workspace | Operating Layer | Key Guardrail |
|---|---|---|
| **Student Portal** | Interface for Students touching Layer 1 & consuming Layer 3 outputs | Own records only; plain-language notice distinguishing presumptive vs. confirmatory results. |
| **Laboratory Portal** | Layer 3 clinical interface backed by Layer 1 workflow engine | Only assigned institution/programme/cohort work visible; validation/release gated by verified MLS role. |
| **University Dashboard** | Layer 4 governance interface backed by Layer 1 reporting engine | Aggregate-default with configurable small-group suppression; zero automated punitive triggers. |
| **Ally Care Operations Console** | Layer 2 human operations workspace | No blanket access to clinical results; finance actions enforce maker-checker segregation. |
| **Quality & Audit Workspace** | Layer 2/4 oversight & compliance interface | Read/oversight access constrained strictly to QA, MLSCN verification, immutable logs, and CAPA. |

---

## 5. Manual vs. Automated Operating Boundary (`PROPOSED`)

Because Ally Care is bootstrapped and launching with a single pilot institution, **not every workflow should be automated on Day 1**:

- **Must Be Automated & Server-Enforced in Platform (Never Manual):**
  - Tenant isolation and RBAC enforcement.
  - Workflow state transitions (e.g., preventing unvalidated result release or skipping presumptive→confirmatory labelling).
  - Payment webhook signature validation, idempotency, and double-entry ledger postings.
  - Small-group suppression on aggregate dashboards.
  - Immutable audit logging of sensitive reads, role changes, and result versions.
- **Intentionally Human / Semi-Manual at Pilot Stage:**
  - Institutional discovery, MOU negotiation, and legal DPA signing.
  - Physical/documentary verification of partner laboratory MLSCN registration, equipment readiness, and MLS licenses.
  - Exception escalation for campus check-in disruptions, contested specimens, or student fee waivers.
  - Monthly Bursary and laboratory settlement sign-off prior to payout release.
  - Clinical-governance consultations with qualified advisers and medical directors.

Detailed daily execution and staffing rhythm are documented in [`OPERATIONAL_PLAYBOOK.md`](../11-operations/OPERATIONAL_PLAYBOOK.md).

---

## 6. Separation of Data Controller vs. Data Processor Roles (`OPEN DECISION` — Legal Confirmation Required)

Under Nigeria's Data Protection Act (NDPA 2023) and NDPC General Application and Implementation Directive (GAID), the precise **controller / joint-controller / processor** allocation between the tertiary institution, Ally Care, and partner laboratories must be formally determined by Nigerian privacy counsel before go-live. As a **working hypothesis (`PROPOSED`)**:
- The **Institution** typically determines the purpose and cohort eligibility for institutional programmes (Data Controller for programme mandate).
- **Partner Laboratories** act as independent Data Controllers (or regulated clinical holders) for clinical testing records, chain of custody, and laboratory validation artifacts required by MLSCN and health law.
- **Ally Care** acts as Data Processor for institutional coordination workflows (and potentially an independent Controller solely for platform-level account security, billing records, and vendor compliance).

No production DPA template may be treated as final until Nigerian legal counsel confirms this structure (see [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md)).

---

## 7. Cross-References

- Domain modules & architecture alignment: [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md)
- Onboarding workflows: [`INSTITUTION_ONBOARDING.md`](../11-operations/INSTITUTION_ONBOARDING.md), [`LABORATORY_ONBOARDING.md`](../11-operations/LABORATORY_ONBOARDING.md)
- Daily operations: [`OPERATIONAL_PLAYBOOK.md`](../11-operations/OPERATIONAL_PLAYBOOK.md)
- Financial controls: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
- Clinical boundaries: [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md)
