# WS-4 Package 03 — Clinical Governance & MLSCN Verification Pack (`DEC-021`)

> **DRAFT ENGAGEMENT PACKAGE — NOT LEGAL ADVICE, CLINICAL PROTOCOL, OR REGULATORY APPROVAL.**  
> Prepared for review and formal sign-off by an independent qualified medical/clinical adviser and MLSCN governance specialist. AP Care does **not** own laboratories, process specimens, interpret results, or make clinical decisions.

| Field | Value |
|---|---|
| **Document ID** | `WS4-PKG-003` |
| **Decision Covered** | `DEC-021` (Clinical SOPs, Analyte Panel, MRO Review, Dual-Control & MLSCN Verification) |
| **Technical References** | [`../../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md), [`../../../PHASE_3_CLINICAL_SECURITY_MATRIX.md`](../../../PHASE_3_CLINICAL_SECURITY_MATRIX.md) |
| **Status** | `PENDING INDEPENDENT CLINICAL / MLSCN SIGN-OFF` |

---

## 1. Non-Negotiable Clinical Boundaries Built Into the Platform

1. AP Care is a **coordination platform only** — it never owns/operates labs at launch, collects/processes specimens, performs tests, or independently interprets/authorises results.
2. Partner laboratories retain full **clinical and professional accountability**.
3. Preliminary immunoassay positive is strictly categorised as **`presumptive_positive`** — **never** a definitive diagnosis — and routes to accredited independent confirmatory testing (`GC-MS` / `LC-MS/MS`).
4. **Zero automated adverse decisions** (expulsion, admission denial, disciplinary action) may be triggered by any screening result.
5. Amendments preserve original result versions verbatim (`v+1`).
6. No unverified government/regulator seal or live integration claim is made (e.g., no NDLEA or Federal Ministry of Education integration claimed).

---

## 2. Clinical SOP Decisions Required for Sign-Off (`DEC-021`)

| Topic | Software Capability Already Built | Adviser Sign-Off Required |
|---|---|---|
| **Approved analyte panel & assay cutoffs** | Configurable per published `programme_version` (`M03`) | Specify approved analytes, screening cutoffs, and confirmatory cutoffs |
| **Specimen rejection & recollection criteria** | Structured rejection reason codes + recollection order flow (zero fee double-charge) | Approve standard rejection code list (volume, temperature, seal, tampering, ID mismatch) |
| **Chain-of-Custody (CoC) fields** | Pseudonymised specimen IDs + append-only `chain_of_custody_events` | Validate mandatory custody timestamps, courier seal fields, and handoff signatures |
| **Preliminary vs. confirmatory wording** | `PresumptivePositiveCard` uses calm Lavender/Plum plain-English wording | Redline final student-facing & lab-facing wording for clinical accuracy |
| **MLS dual-control authorisation scope** | Supports single vs. dual-control (`LAB_SCIENTIST_MLS` / `LAB_DIRECTOR_AUTH`) with credential expiry gate | Confirm whether dual-control applies to non-negatives & amendments only, or all outcomes |
| **MRO / physician review gate** | Configurable programme flag prior to confirmed-positive release | Approve mandatory vs. optional MRO physician review process & SLA |
| **Bottle B / dispute appeals SOP** | Confidential appeals hidden from `OPS_SUPPORT` at API + RLS layers | Define appeal filing window, independent lab retest protocol, and fee responsibility |

---

## 3. MLSCN Partner Laboratory Verification Dossier Template *(Per Launch Lab)*

| Field | Primary Screening Lab | Confirmatory Reference Lab (`GC-MS`/`LC-MS/MS`) |
|---|---|---|
| **Legal Facility Name** | `[FILL IN]` | `[FILL IN]` |
| **MLSCN Facility Registration / Licence No.** | `[FILL IN]` | `[FILL IN]` |
| **Licence Expiry Date** | `[YYYY-MM-DD]` | `[YYYY-MM-DD]` |
| **ISO 15189 / EQA Evidence Ref** | `[FILL IN]` | `[FILL IN]` |
| **Supervising MLS / Director Practising Licence** | `[FILL IN]` | `[FILL IN]` |
| **Signed Independent Responsibility Agreement** | `[ ] Attached` | `[ ] Attached` |
| **QA Dual-Control Verification Logged (`M05`)** | `[ ] Pending` | `[ ] Pending` |

> **System Enforcement:** Expired lab credentials automatically fail closed (`M05` credential expiry gate) and block new programme assignments.

---

## 4. Clinical / MLSCN Adviser Sign-Off

- **Independent Medical / Clinical Adviser Name & Licence No.:** `____________________`
- **MLSCN Governance Reviewer Name & Licence No.:** `____________________`
- **Signed Clinical SOP Reference (`GATE_B_CLINICAL_SIGNOFF_REF`):** `____________________`
- **Date:** `____________________`
