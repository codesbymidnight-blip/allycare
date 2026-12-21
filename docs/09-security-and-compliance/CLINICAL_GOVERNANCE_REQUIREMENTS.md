# Ally Care — Clinical Governance Requirements

| Field | Value |
|---|---|
| **Document ID** | `SEC-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Quality & Clinical Governance Lead (pending appointed Clinical Adviser) |
| **Source References** | `SRC-001` (Sections 3–4, 7–8, 15–16, 18), `EXT-021` |
| **Dependencies** | [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md), [`LABORATORY_ONBOARDING.md`](../11-operations/LABORATORY_ONBOARDING.md), [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md) |

> [!CAUTION]
> **Not a Clinical Protocol:** This document defines **software and governance guardrails** ensuring Ally Care enforces safe clinical boundaries across independent partner laboratories. It is **NOT a medical SOP, toxicology manual, or clinical protocol**. Screening cutoffs, specimen-collection techniques, confirmatory assay validation, Medical Review Officer (MRO) procedures, and appeals protocols **must be authored/signed off by a qualified Nigerian medical practitioner, clinical toxicologist, and MLSCN-licensed laboratory governance adviser prior to live student processing (Gate B)**.

---

## 1. Accountability Separation: Coordinator vs. Partner Laboratory

| Responsibility | Ally Care (Platform Coordinator) | Partner Laboratory (MLSCN-Verified) | Tertiary Institution (Health / Welfare) |
|---|---|---|---|
| Programme setup, eligibility, booking & payment routing | **Responsible** | Informed of assigned schedule | Approves policy & cohort |
| Credential verification tracking & readiness gates | **Responsible** (verifies & enforces gate) | Submits valid licences & EQA | Views verified status badge |
| Physical specimen collection, privacy booth & ID check | **Prohibited** | **Solely Responsible** | Provides venue only (if on-campus) |
| Testing, immunoassay cutoffs, reagents, calibration & QC | **Prohibited** | **Solely Responsible** | Not applicable |
| Confirmatory testing (GC-MS / LC-MS/MS) execution | Routes referral order only | **Solely Responsible** (on-site or referral lab) | Not applicable |
| Clinical validation, interpretation & result authorisation | **Prohibited** | **Solely Responsible** (`LAB_DIRECTOR_AUTH` / MLS) | Not applicable |
| Result release routing & audit logging | **Responsible** (policy-enforced) | Triggers release on authorisation | Receives aggregate (+ authorised student-level only where lawful) |
| Counselling, rehabilitation, student-welfare support | Displays signposting resources | Refers back to programme path | **Responsible** (Health Centre / Counselling Unit) |

---

## 2. Two-Step Screening Standard (Mandatory Safeguard)

Preliminary urine/oral-fluid immunoassays (e.g., lateral flow strips, **ELISA / EIA**) are subject to **false positives** caused by **cross-reactivity** (e.g., OTC cold medicines, prescription analgesics, antibiotics, dietary poppy seeds, or assay variability) and sample-handling errors.

```mermaid
stateDiagram-v2
    [*] --> PRELIMINARY_PENDING: Specimen Collected
    PRELIMINARY_PENDING --> NEGATIVE: Validated Negative
    PRELIMINARY_PENDING --> INVALID_INCONCLUSIVE: Invalid / Adulterated / Technical Fail
    PRELIMINARY_PENDING --> PRESUMPTIVE_POSITIVE: Preliminary Immunoassay Reactive

    INVALID_INCONCLUSIVE --> RECOLLECTION_REQUIRED: New Appointment (No Double-Charge*)
    PRESUMPTIVE_POSITIVE --> CONFIRMATORY_REQUIRED: Mandatory Referral Order (FR-033)
    CONFIRMATORY_REQUIRED --> CONFIRMED_NEGATIVE: GC-MS / LC-MS/MS Negative (Overrides Presumptive)
    CONFIRMATORY_REQUIRED --> CONFIRMED_POSITIVE: GC-MS / LC-MS/MS Positive (Flagged for Clinical/MRO Review)
    CONFIRMATORY_REQUIRED --> CONFIRMATORY_INCONCLUSIVE: Lab Requires Repeat / Clinical Escalation

    NEGATIVE --> RELEASED_FINAL
    CONFIRMED_NEGATIVE --> RELEASED_FINAL
    CONFIRMED_POSITIVE --> MRO_CLINICAL_REVIEW: Qualified Practitioner Review (Proposed)
    MRO_CLINICAL_REVIEW --> RELEASED_FINAL: Reviewed & Signed Off
```

### Non-Negotiable Rules Enforced in Code (`FR-012`, `FR-033`, `FR-035`, `FR-037`)
1. **No Launch Without Confirmatory Path:** A drug-screening programme **cannot** transition to `approved/published` unless a verified confirmatory referral pathway (**GC-MS** or **LC-MS/MS** via accredited/verified lab) is attached (`FR-012`).
2. **Strict Outcome Taxonomy:** Preliminary stage endpoints permit **only**: `negative`, `presumptive_positive`, `invalid`, and `inconclusive`. The API schema **must reject** terms such as `positive`, `confirmed_positive`, `failed_test`, `drug_user`, or `addicted` on preliminary entries.
3. **Confirmed Negative Resolves Cleanly:** When confirmatory GC-MS / LC-MS/MS returns negative, the active screening outcome resolves to `confirmed_negative` — while preserving the superseded preliminary entry strictly in hidden immutable history for QA/audit (`FR-037`).
4. **Never Diagnose Substance-Use Disorder:** Even a confirmed analyte detection reflects detection **above a specified analytical cutoff at a single point in time**, NOT a medical diagnosis of addiction or impairment.

---

## 3. Chain of Custody (CoC) Data Capture Requirements (`FR-030`–`FR-032`)

**Partner laboratories retain physical custody and integrity of specimens at all times.** Ally Care provides the **digital append-only custody ledger** capturing structured metadata for evidential traceability and dispute resolution:

| Stage | Required Digital CoC Fields (Zero PII on Container!) |
|---|---|
| **1. Check-In & Pseudonymisation** | Desk staff user ID, check-in ID check confirmation flag (not raw photo stored unless legally required), generated **pseudonymised specimen barcode/ID** (no name, matric, or phone!), UTC timestamp. |
| **2. Collection Event** | Collection site/branch ID, collector ID/role, **tamper-evident seal barcode number**, specimen type (e.g., urine/oral fluid), **temperature-check status flag** (within lab SOP range: yes/no/flagged — exact numeric SOP set by lab), split-sample indicator (if policy uses Bottle A / Bottle B), student acknowledgement timestamp. |
| **3. Specimen Rejection (if applicable)** | Structured rejection reason code (e.g., `insufficient_volume`, `seal_compromised`, `temp_out_of_range`, `label_mismatch`, `leaked_transit`), corrective note, automatic recollection trigger (`FR-031`). |
| **4. Internal / Courier Handoff (Primary → Confirmatory)** | Dispatching actor, receiving actor (or courier ref ID + vehicle/manifest ref), **seal intact check (`yes/no`)**, transport condition/temperature flag, UTC handoff timestamps, exception alert on gaps or broken seals (`FR-032`). |
| **5. Lab Receipt & Archival Reference** | Receiving accessioner ID, seal verification confirmation, accession number link, lab storage/disposal policy reference (**raw specimen retained/disposed strictly by partner lab per lab SOP** — see [`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md)). |

*Immutability Rule:* Custody events are **append-only**. Corrections append a linked clarifying event with actor, reason, and timestamp — never overwriting prior timestamps or seal checks.

---

## 4. Medical Review Officer (MRO) / Qualified Practitioner Review Concept (`PROPOSED`)

> **Flagged for Nigerian Clinical & Legal Sign-Off (`CLIN-OPEN-01`):** In mature toxicology programmes (e.g., workplace TPA benchmarks `EXT-013`, `EXT-014`), a **Medical Review Officer (MRO)** — an independent licensed physician — reviews confirmed positive laboratory results privately with the donor **before** final reporting to verify legitimate medical explanations (e.g., documented prescriptions for opioids/benzodiazepines/stimulants, recent medical procedures).

**MVP Product Posture (`PROPOSED`):**
- Support an **optional programme-level workflow gate**: `MRO_CLINICAL_REVIEW` between `CONFIRMED_POSITIVE` and `RELEASED_FINAL`.
- Record reviewer credential reference, review outcome (`verified_medical_explanation_reported_negative`, `confirmed_no_valid_explanation`, `unable_to_contact_escalated`, `retest_ordered`), confidential note (**restricted from general Uni/Ops admins**), and timestamp.
- **Disputes & Appeals Pathway (`FR-053`):** Students must have a clear, dignified, time-bound right to query or contest a result (e.g., requesting Bottle B / split-sample confirmatory re-test at an independent verified lab per institutional policy). Exact cost-allocation and timelines require written institutional + clinical sign-off.

---

## 5. Zero Automated Adverse Actions (`FR-039`, `WNT-001`)

- **Hard Architectural Invariant:** Screening outcomes **MUST NEVER** automatically trigger expulsion, rustication, denial of admission, registration block, hostel eviction, scholarship revocation, or disciplinary referral emails.
- **No Punitive Webhook / SIS Hook:** Automated contract tests verify that **no** outcome state emits disciplinary or clearance-blocking events (`NFR-022`).
- **Support-First Institutional Guidance:** Any follow-up decision rests exclusively with authorised human institutional/clinical processes governed by published university due-process policies, counselling, and rehabilitation support (`EXT-020`).

---

## 6. Result Wording & Stigma-Free UI Standards

| Avoid (Prohibited / Stigmatising) | Required Ally Care Terminology |
|---|---|
| `POSITIVE` / `FAILED TEST` / `DIRTY` (on preliminary result) | **`Presumptive Positive — Confirmatory Lab Testing Required`** + plain-English note: *"Preliminary screening tests can sometimes react to legal medications or everyday substances. A confirmatory laboratory test (GC-MS / LC-MS/MS) is required before any final result."* |
| `CLEAN` / `PASSED` | **`Negative — Within Screening Panel Thresholds`** |
| `DRUG USER` / `ADDICT` / `OFFENDER` | Neutral administrative reference: **`Student`**, **`Participant`**, or **`Screening Order`** |
| `REJECTED STUDENT` (when sample fails QC) | **`Specimen Recollection Required`** + empathetic non-blaming reason (e.g., *"A new sample is needed to complete your check."*) |
| Silent deletion / "Updated result" without explanation | **`Amended Result`** badge displaying version notice + guidance to contact support/medical unit for clarification |

- **Privacy-Safe Alerts:** SMS/email/push alerts read strictly: *"There is an update available in your Ally Care portal. Sign in securely to view details."* — **never** naming analytes, test outcomes, or "drug test positive" (`FR-045`).
- **Signposting:** Every released non-negative student result view displays verified campus **Health Centre / Counselling** and confidential **dispute/appeal** contact details (supplied by institution during onboarding).

---

## 7. Immutable Correction & Amendment Workflow (`FR-038`)

1. Authorised result payloads are **write-once** in PostgreSQL (no `UPDATE`/`DELETE` privilege for application role).
2. If a partner lab identifies a clerical, analytical, or labeling error post-authorisation:
   - Only a credentialed **`LAB_DIRECTOR_AUTH` / authorised MLS** (dual-control recommended for post-release amendments!) initiates an `AmendmentRequest`.
   - Required fields: `original_result_version_id`, `new_outcome`, structured `correction_reason_code` (`clerical_entry_error`, `instrument_calibration_issue`, `specimen_id_mismatch`, `mro_reclassification`, `qc_failure`), explanatory note, UTC timestamp.
   - Creates `version + 1` linked to `version`, marks old version `superseded_amended` (retained permanently in audit/clinical history), triggers privacy-safe notification to permitted recipients, and opens a mandatory **QA Incident / CAPA review** (`FR-054`) if the error crossed a release boundary.

---

## 8. EQA / Internal QC Monitoring & Incident / CAPA Escalation

- **Ongoing Provider Readiness (`FR-022`):** Partner labs upload periodic Internal QC summaries and **External Quality Assessment (EQA) / Proficiency Testing (PT)** reports into Workspace 5 ([`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)).
- **Automated Anomaly Signals (`PROPOSED`):** Track rolling per-lab **specimen rejection rate**, **preliminary-to-confirmatory discordance rate** (elevated false-positive rate flags possible assay batch issue!), and **TAT SLA breaches**.
- **Escalation Triggers (`SEV-1` / `SEV-2`):** Wrong-student specimen swap, unvalidated result release, lapsed MLS license signing off results, broken CoC seal without exception handling, or repeated unsatisfactory EQA scores immediately invoke [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md) (including optional lab suspension halting new bookings + mandatory CAPA verification before reactivation).

---

## 9. Open Decisions Requiring Clinical Sign-Off Before Gate B

| Ref | Item | Owner |
|---|---|---|
| `CLIN-OPEN-01` | Mandatory vs. optional MRO physician review step & Nigerian physician credential standards | Clinical Adviser + Legal |
| `CLIN-OPEN-02` | Approved substance-testing panel, immunoassay cutoff values, and confirmatory GC-MS/LC-MS/MS cutoffs | Partner Lab Directors + Clinical Adviser |
| `CLIN-OPEN-03` | Student-facing result wording, counselling signposting copy, and split-sample (Bottle B) appeal policy | Clinical Adviser + Institution Health Dir. + Legal |
| `CLIN-OPEN-04` | Dual-control sign-off threshold (all results vs. non-negative & amended results only) | Clinical Adviser + QA Lead |
| `CLIN-OPEN-05` | Specimen recollection fee-waiver policy (default: zero double-charge for lab/QC rejections) | Founder + Institution + Partner Labs |
