---
name: ally-healthcare-domain
description: "Applies Ally Care's clinical governance boundaries, two-step screening workflow (presumptive vs confirmatory GC-MS/LC-MS/MS), chain of custody, MRO review concept, stigma-free wording, and MLSCN lab verification rules."
---

# Ally Care — Healthcare Domain & Clinical Governance Skill

## Purpose

Safeguard clinical integrity, student dignity, laboratory accountability, and medico-legal defensibility across all Ally Care specifications, workflows, APIs, copy, and audits.

> **CRITICAL AI SAFETY BOUNDARY:** **NEVER substitute AI-generated clinical judgement, toxicology interpretation, medical diagnosis, cutoff recommendations, or legal/regulatory conclusions for qualified professional decisions.** All clinical SOPs, analytical cutoffs, specimen-collection protocols, MRO procedures, consent wording, and appeals timelines **must** be authored and signed off by a qualified Nigerian medical practitioner, clinical toxicologist, and MLSCN-licensed laboratory governance adviser before live student processing (Gate B).

## When to Use (Trigger Conditions)

- Designing or reviewing screening workflows, result states, confirmatory referral routing, or MRO review concepts.
- Specifying Chain of Custody (CoC) metadata fields, specimen rejection codes, or recollection triggers.
- Reviewing result wording, student-facing clinical messaging, counselling signposting, or dispute/appeal pathways.
- Defining partner-lab verification/credential gating (`MLSCN`, EQA/QC, equipment/confirmatory access) or clinical incident/CAPA flows.
- Evaluating expansion into non-drug healthcare screening programmes (wellness, infectious disease, occupational, pre-employment).

## Required Reading (Doc References)

- [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../../docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) — master clinical guardrails.
- [`PROJECT_CHARTER.md`](../../../docs/00-foundation/PROJECT_CHARTER.md) §4 — 15 non-negotiable rules.
- [`WORKFLOW_SPECIFICATIONS.md`](../../../docs/04-user-experience/WORKFLOW_SPECIFICATIONS.md) — screening state transitions.
- [`PROVIDER_VERIFICATION.md`](../../../docs/11-operations/PROVIDER_VERIFICATION.md) & [`LABORATORY_ONBOARDING.md`](../../../docs/11-operations/LABORATORY_ONBOARDING.md).
- [`INCIDENT_MANAGEMENT.md`](../../../docs/11-operations/INCIDENT_MANAGEMENT.md) & [`DATA_RETENTION_POLICY.md`](../../../docs/09-security-and-compliance/DATA_RETENTION_POLICY.md).
- [`REGULATORY_RESEARCH.md`](../../../docs/09-security-and-compliance/REGULATORY_RESEARCH.md).

## Step-by-Step Procedure

1. **Enforce accountability separation:** Verify Ally Care acts **strictly as coordinator** (workflow, eligibility, booking, routing, audit), partner MLSCN-verified labs retain **100%** of specimen collection, testing, cutoffs, QC, validation, correction, and release authority, and institutions retain student-welfare/counselling duties.
2. **Enforce two-step screening integrity (`FR-012`, `FR-033`, `FR-035`):**
   - Confirm no drug-screening programme can publish without an attached verified confirmatory pathway (**GC-MS** or **LC-MS/MS**).
   - Restrict preliminary outcome taxonomy strictly to: `negative`, `presumptive_positive`, `invalid`, `inconclusive`. Reject `positive`, `confirmed_positive`, `failed_test`, `drug_user`, or `addicted` on preliminary entries.
   - Ensure `confirmed_negative` from confirmatory testing overrides the presumptive state as the active outcome while preserving prior immutable history for QA/audit (`FR-037`).
3. **Validate Chain of Custody (CoC) metadata (`FR-030`–`FR-032`):**
   - Require **pseudonymised specimen barcode/ID** (zero student name, matric number, or phone on container label).
   - Capture append-only check-in, collector ID, tamper-evident seal barcode, temperature-flag check (exact numeric range set by lab SOP — do not invent cutoffs!), split-sample indicator (Bottle A / B where policy applies), courier/handoff seal verification, and lab receipt.
   - Specify structured rejection codes triggering empathetic recollection without automatic double-charging (policy-controlled).
4. **Support optional MRO / Qualified Practitioner Review & Appeals (`CLIN-OPEN-01`, `FR-053`):**
   - Preserve the configurable `MRO_CLINICAL_REVIEW` gate between `CONFIRMED_POSITIVE` and `RELEASED_FINAL` pending Nigerian clinical sign-off.
   - Ensure confidential medical explanations/prescriptions remain strictly hidden from general University and Ops admins.
   - Require documented student dispute/appeal pathways (including split-sample / independent confirmatory re-test option per institution policy).
5. **Enforce immutable corrections (`FR-038`):** Write-once authorised payloads; amendments append `version + 1` with structured reason code, authorising `LAB_DIRECTOR_AUTH` / MLS credential, timestamp, audit link, and QA Incident/CAPA trigger if post-release.
6. **Audit wording & adverse-action isolation (`FR-039`):**
   - Scrub stigmatising labels; verify plain-English cross-reactivity explanation and Health Centre / Counselling signposting on non-negative results.
   - Confirm **zero** hooks/events automate expulsion, admission denial, registration blocks, or disciplinary notices.
7. **Flag open clinical questions explicitly:** Attach mandatory clinical/legal sign-off caveats (`Gate B`) to anything involving cutoffs, panels, consent for minors (<18), MRO mandate, sample retention, or disclosure thresholds.

## Hard Guardrails / Prohibitions

- **NEVER substitute AI-generated clinical judgement for qualified professional decisions** (no automated diagnosis, cutoff selection, cross-reactivity ruling, fitness-for-study determination, or MRO verdict).
- **Never** treat a preliminary immunoassay positive as definitive or diagnose substance-use disorder from an analytical point-in-time test.
- **Never** invent clinical cutoffs (ng/mL), panel lists, temperature thresholds, or statutory specimen-retention durations without authoritative lab/clinical sign-off.
- **Never** allow unverified/expired-credential labs to authorise or release results (`FR-022`).
- **Never** design punitive workflows, disciplinary webhooks, or analyte-disclosing notifications (`FR-045`).

## Expected Outputs

- Clinical-boundary review notes separating **Software Guardrail** vs. **Partner Lab Clinical Duty** vs. **Qualified Sign-Off Required (`Gate B`)**.
- Validated state-transition table / Mermaid `stateDiagram-v2` matching [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../../docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md).
- Stigma-free copy deck and privacy-safe notification checks.
- Explicit open clinical-governance items escalated for qualified Nigerian medical/MLS review.

## Quality Checks / Exit Criteria

- Prominent **Not a Clinical Protocol / Qualified Review Required** disclaimer included.
- Preliminary vs. confirmatory terminology and `confirmed_negative` override strictly enforced.
- Append-only CoC and immutable amendment history verified.
- Zero automated adverse actions and zero AI clinical judgement anywhere in the specification.
- Verified campus counselling/appeal signposting included on student-facing non-negative views.
