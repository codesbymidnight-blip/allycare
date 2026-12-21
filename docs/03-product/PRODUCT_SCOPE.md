# Ally Care — Product Scope

| Field | Value |
|---|---|
| **Document ID** | `PRD-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Lead |
| **Source References** | `SRC-001` (Sections 2–4, 7–9, 13–15, 17–18), `SRC-002` |
| **Dependencies** | [`PRODUCT_VISION.md`](PRODUCT_VISION.md), [`PRODUCT_REQUIREMENTS.md`](PRODUCT_REQUIREMENTS.md), [`MVP_DEFINITION.md`](MVP_DEFINITION.md) |

> **Scope Rule:** Any proposed feature not explicitly listed as **In Scope (MVP)** or **Phase 2+** requires a formal change request and decision entry in [`../14-governance/DECISION_REGISTER.md`](../14-governance/DECISION_REGISTER.md) verifying compliance with all 15 non-negotiable clinical and business rules (`SRC-001` §3).

---

## 1. Scope Classification Definitions

| Classification | Meaning | Implementation Rule |
|---|---|---|
| **In Scope — MVP (Pilot)** | Required for a controlled, live single-institution pilot (after legal, clinical, MLSCN, and security gates). | Built in Phases 1–8 per `SRC-001` §17; mapped primarily to `Must` and selected `Should` requirements. |
| **In Scope — Phase 2+ (Post-MVP)** | Planned architectural extensions scheduled after pilot validation and owner approval. | Designed for cleanly via modular interfaces, schemas, and feature flags—**not** fully built for MVP. |
| **Out of Scope / Prohibited** | Explicitly forbidden on legal, clinical, ethical, financial, or strategic grounds. | Must **never** be built, prototyped with live data, or implied in marketing/UI copy. |

---

## 2. In Scope — MVP (Controlled Pilot Release)

### 2.1 Core Platform & Architecture Boundaries
- Multi-tenant modular monolith with strict server-side tenant, workspace, and role enforcement (`FR-001`–`FR-005`, `NFR-001`).
- PostgreSQL system of record with Row-Level Security (RLS) defence-in-depth, Redis cache/rate-limiting, durable async queues, and private encrypted object storage.
- Synthetic/de-identified data fixtures for all development, staging, demo, and AI-assisted engineering environments (`NFR-004`).
- All **5 role-specific workspaces** (`SRC-001` §4) and foundational capabilities across all **12 domain modules** (`SRC-001` §7).

### 2.2 Workspace-by-Workspace MVP Scope

| Workspace | Included in MVP | Requirement Refs |
|---|---|---|
| **Student Portal** | Invite/self-registration, cohort identity matching, eligibility view, versioned notice & consent/authorisation capture, configurable fee checkout & receipt, booking/reschedule/cancel, digital appointment pass, screening status timeline, private authorised result view (incl. confirmatory pathway guidance), notifications, and support/dispute submission. | `FR-001`, `FR-016`–`FR-019`, `FR-025`–`FR-027`, `FR-029`, `FR-039`, `FR-041`–`FR-042`, `FR-045`, `FR-048`, `FR-053` |
| **Laboratory Portal** | Scoped assigned work queue, daily appointment/check-in roster, identity verification, pseudonymised specimen ID capture, specimen rejection/recollection workflow, processing status & result entry (`negative`, `presumptive positive`, `invalid`, `inconclusive`), credentialed single/dual-control authorisation, confirmatory referral handoff, immutable result corrections, and lab QC/turnaround view. | `FR-002`, `FR-021`, `FR-027`, `FR-030`–`FR-038`, `FR-048`, `FR-053`–`FR-054` |
| **University Dashboard** | Institution/campus/department/cohort onboarding progress, programme approval sign-off, appointment capacity distribution, aggregate screening outcomes with small-group suppression, approved fee/allocation finance summary, and explicitly role-gated, purpose-declared, audited student-level support view. | `FR-006`–`FR-011`, `FR-015`, `FR-048`–`FR-051` |
| **Ally Care Operations Console** | Institution tenant onboarding, partner laboratory verification & credential gating, programme publishing, slot/capacity oversight, stuck-workflow exception queue, configurable fee schedule setup, immutable balanced ledger, gateway reconciliation, controlled partial/full refunds, system/queue health, support escalations, and break-glass clinical access requests. | `FR-006`–`FR-013`, `FR-020`–`FR-024`, `FR-040`–`FR-044`, `FR-046`, `FR-048`, `FR-052`–`FR-055` |
| **Quality & Audit Workspace** | Provider licence/credential evidence inspection, QC/EQA evidence & turnaround oversight, rejected-specimen analysis, incident/CAPA logging, immutable append-only audit log explorer, and compliance check tracking. | `FR-021`–`FR-022`, `FR-048`, `FR-052`, `FR-054`–`FR-055` |

### 2.3 Channels & Integrations in MVP
- Responsive web application (desktop-optimised for Lab/Uni/Ops/QA; mobile-first Android-friendly web for Student Portal).
- **One** approved licensed Nigerian payment gateway adapter (selected via decision gate prior to implementation; feature-flagged).
- **One** transactional email adapter and **one** SMS adapter for privacy-safe operational notifications (no result values in message bodies).
- Bulk CSV/XLSX cohort roster import and asynchronous privacy-checked report/export downloads via expiring signed URLs.

---

## 3. In Scope — Phase 2+ (Post-MVP Expansion)

| Capability Area | Target Phase | Rationale for Deferral | Requirement / Ref |
|---|---|---|---|
| **Programme Template Cloning & Non-Drug Programme Types** (General Wellness, Infectious Disease, Occupational, Pre-Employment) | Phase 3–4 | Schema supports extensibility from Day 1, but UI builders, programme-specific clinical templates, and employer tenant flows wait until Phase 1 drug-screening pilot is proven. | `FR-014` |
| **University SIS / ERP & SSO Integrations** (e.g., direct student-roster sync, institutional SAML/OIDC) | Phase 2 | Requires written bilateral agreements and custom integration effort per institution; CSV/XLSX covers MVP cleanly. | `NFR-019`, `SRC-001` §13 |
| **External Laboratory LIS / HL7 / FHIR Integration** | Phase 2–3 | Partner labs vary widely in digital maturity; Portal covers MVP. Adapter-ready APIs enable future LIS integration when formally contracted. | `NFR-019`, `SRC-001` §13 |
| **Secondary Payment Gateway Failover & Automated Bank Transfer Settlement** | Phase 2 | Multi-PSP routing adds reconciliation complexity before transaction volumes justify it. | `FR-042`, `NFR-019` |
| **Waitlist & Automated Slot-Fill Optimisation** | Phase 2 | Manual reschedule/cancellation handles pilot scale; automated waitlist boosts peak fill rates once multi-campus demand grows. | `FR-028` |
| **Bulk Cohort Announcement Composer & WhatsApp Business Channel** | Phase 2 | Requires opt-in template approval (e.g., Meta) and privacy review; email/SMS/in-app cover MVP. | `FR-046`, `FR-047` |
| **Native Mobile Apps (iOS / Android)** | Phase 3+ | Progressive, low-bandwidth mobile web serves Nigerian mid-range Android devices without app-store friction or duplicate maintenance. | `NFR-015` |
| **Multi-Currency & International Expansion** | Deferred / Phase 4+ | Target market is exclusively Nigeria (NGN) in initial phases (`SRC-001` §2). | `NFR-021` |
| **Advanced De-Identified Operational Benchmarking** | Phase 2–3 | Requires sufficient multi-institution sample size so cross-tenant aggregates cannot identify individual institutions or cohorts. | `FR-049` |
| **Automated Nigerian Language Localisation** (e.g., Pidgin, Hausa, Yoruba, Igbo UI packs) | Phase 2–3 | English is official tertiary-education medium; architecture keeps strings externalised for future localisation (`NFR-021`). | `NFR-021` |

---

## 4. Explicitly Out of Scope & Prohibited Capabilities

These items are **hard prohibitions**—not merely deferred features:

| Prohibited Capability | Reason / Rule Violated | Enforcement Point |
|---|---|---|
| **Laboratory Ownership, Specimen Collection, or Diagnostic Assay Execution** | Ally Care is a coordination platform only (`SRC-001` §3, Rules 1–4). | Operating model, contracts, UI copy, provider onboarding gates. |
| **Labelling Preliminary Immunoassay Positive as Definitive Diagnosis** | Clinical safety & fairness (`SRC-001` §3, Rules 6–7). | Domain enum/state machine, UI labels, PDF/export templates, automated tests. |
| **Automated Expulsion, Admission Denial, Clearance Block, or Disciplinary Action** | Zero automated adverse decisions (`SRC-001` §3, Rule 8). | Absence of adverse-action triggers/webhooks/APIs; verified in `TC-DOM` tests. |
| **Unrestricted Student-Level Result Views for General University Admins** | Aggregate by default; purpose-limited access (`SRC-001` §3, Rules 9–10). | Server-side ABAC/RBAC, small-group suppression, audit logging. |
| **Outcome-Linked Fees, Commissions, Refunds, or Staff Incentives** | Conflict-of-interest prohibition (`SRC-001` §3, Rule 11). | Ledger fee-schedule schema has zero fields referencing test outcomes. |
| **Unapproved Government / NDLEA / Federal Ministry Integration, Scraping, or Endorsement Claims** | No written authority or technical spec (`SRC-001` §2, §13). | Feature flags locked off; legal/marketing copy review; code review. |
| **Raw Cardholder Data Storage (PAN, CVV, PIN)** | PCI DSS risk & security boundary (`SRC-001` §9). | Hosted/redirect PSP checkout only; API schemas reject card fields. |
| **Hardcoding Historic AE-FUNAI Pricing (`₦30,000`) or Split (`30/70`)** | Contract-specific pricing rule (`SRC-001` §2, §9; `DEC-004`). | Config-driven fee schedules per institution/programme; code/seed audits. |
| **Processing Real Student Health Data in Dev, Demo, Staging, or AI Tools** | NDPA 2023 & privacy protection (`SRC-001` §14). | Mandatory synthetic fixtures; environment isolation policy. |
| **Sensitive Result Content, Tokens, or National IDs in URLs, Logs, SMS Previews, or Analytics** | Privacy leakage prevention (`SRC-001` §14). | URL hygiene rules (`INFORMATION_ARCHITECTURE.md`), redacted logger, template review. |
| **Overwriting or Deleting Completed Financial Ledger Entries or Original Clinical Results** | Immutable accountability (`SRC-001` §3, §8–9). | Append-only DB constraints, amendment/reversal patterns. |
| **Client-Side-Only Permission Checks or Browser-Redirect Payment Confirmation** | Server-side integrity rule (`SRC-001` §3, §9). | API middleware/domain guards; signed webhook & S2S verification. |
| **Unlicensed / Fabricated University Seals, Partner Logos, Accreditation Marks, or Fake Metrics** | Integrity & legal compliance (`SRC-001` §15). | Asset register & design review gates. |

---

## 5. Change Control

Any request to move an item from **Phase 2+** into **MVP**, or to alter a boundary, must record:
1. Business & pilot impact justification.
2. Effect on timeline, bootstrapped budget, and infrastructure sizing.
3. Security, NDPA privacy, and clinical-safety assessment.
4. Explicit approval from the Founder/Sponsor and Technical Lead (plus legal/clinical review if clinical or privacy flows are touched).
