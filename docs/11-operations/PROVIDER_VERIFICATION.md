# Ally Care — Provider Verification (`OPS-003`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Quality & Compliance Lead (with Clinical Adviser oversight) |
| **Source References** | `SRC-001` (Sections 2–4, 7, 14); regulatory research logged in [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md) |
| **Dependencies** | [`LABORATORY_ONBOARDING.md`](LABORATORY_ONBOARDING.md), [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) |

---

## 1. Purpose & Regulatory Context

Under Nigerian law, medical laboratory services are regulated by the **Medical Laboratory Science Council of Nigeria (MLSCN)**. Partnering with an unregistered, poorly staffed, or unequipped facility exposes students to false positives, breaches of dignity, and compromised chain of custody — and exposes Ally Care and host institutions to severe legal and reputational harm (`RSK-003`).

This document establishes Ally Care's **objective, documentary + physical verification standard** for all partner laboratories (screening and confirmatory), tracked inside the **Quality & Audit Workspace (Workspace 5)**.

> [!NOTE]
> **Fact vs. Proposal Notice:** MLSCN statutory registration, licensed Medical Laboratory Scientist (MLS) oversight, and ISO 15189 / MLSCN Accreditation Scheme (MLSCN-AS) distinctions are grounded in Nigerian regulatory standards (see [`RESEARCH_SOURCE_REGISTER.md`](../01-market-research/RESEARCH_SOURCE_REGISTER.md)). Exact document-retention periods, acceptable temporary grace periods, and the `>= 5 years post-NYSC` supervision standard cited below must be confirmed against current MLSCN guidelines and signed off by Ally Care's qualified clinical adviser before live operations.

---

## 2. Verification Domains & Checklist

Every screening and confirmatory partner laboratory must pass **all 7 verification domains** before activation:

| Domain | Verification Item | Required Proof / Evidence | Applies To | Gate Level |
|---|---|---|---|---|
| **1. Statutory Facility Registration** | Active **MLSCN facility registration** & current annual practicing/renewal certificate (correct legal entity name & physical address matching service site) | Certified copy of MLSCN certificate + current year renewal receipt + independent lookup/confirmation against MLSCN published register/office where available | Screening & Confirmatory | **Mandatory Hard Gate** |
| **1b. Business Registration** | Valid CAC certificate of incorporation / business name & TIN matching bank settlement account | CAC status report + TIN confirmation matching SLA entity | Screening & Confirmatory | **Mandatory Hard Gate** |
| **2. Accreditation Status** | **ISO 15189 / MLSCN-AS accreditation status** (where applicable — noting mandatory distinction between *statutory MLSCN registration* vs. *voluntary/higher-tier ISO 15189 accreditation*) | Current accreditation certificate & scope of accredited tests (if accredited); if registered-only without ISO 15189, record explicitly as `REGISTERED — NOT ISO 15189 ACCREDITED` (never misrepresent!) | Confirmatory (Strongly Preferred / Required where available); Screening (Recorded accurately) | **Mandatory Disclosure / Tiered Gate** |
| **3. Resident MLS Supervision & Licensing** | Named **resident Medical Laboratory Scientist (MLS)** in charge holding a valid current MLSCN annual practicing license and **`>= 5 years` post-NYSC experience** (per applicable MLSCN supervision rule — verify current statute/circular during QA review) | MLS license copy + NYSC discharge/exemption certificate + CV/tenure check + signed supervisory accountability letter + current annual licenses for all `LAB_AUTHORISING_MLS` signatories | Screening & Confirmatory | **Mandatory Hard Gate** |
| **4. Equipment, Assay & Facility Readiness** | Documented screening/confirmatory instruments, maintenance/calibration logs, reagent storage (temperature monitoring), expiry tracking, private collection booth, biohazard waste disposal contract, and chain-of-custody lockable sample storage | Site inspection checklist (in-person preferred; recorded video only as temporary pre-screen, not final pilot approval), calibration log excerpts, assay pack inserts (cutoff levels, sensitivity/specificity), waste-disposal SLA | Screening & Confirmatory | **Mandatory Hard Gate** |
| **5. EQA / PT & Internal QC Participation** | Active participation in recognised **External Quality Assessment (EQA) / Proficiency Testing (PT)** schemes plus documented daily internal quality control (IQC) logs | Latest EQA/PT enrolment proof & last 1–2 cycle summary reports (flagging corrective action for any unsatisfactory score) + sample anonymised IQC log | Screening & Confirmatory | **Mandatory Gate (Written Waiver Exception Only with Clinical Adviser)** |
| **6. Confirmatory Referral Capability** | Either (a) **on-site validated confirmatory capability** (GC-MS / LC-MS/MS) **or** (b) signed **chain-of-custody referral SLA** with an MLSCN-verified confirmatory reference lab detailing tamper-evident seals, courier conditions, temperature/stability, and turnaround time | Validated method summary (for on-site) **or** executed referral agreement + sample chain-of-custody form + dry-run handoff check | Screening (must have referral path); Confirmatory (must prove GC-MS / LC-MS/MS capability) | **Mandatory Hard Gate** |
| **7. Privacy, Data & Indemnity Readiness** | Physical security of paper bench logs (locked cabinets), private result-handling area (no shouting results in waiting rooms), named privacy/data focal contact, signed DPA, and professional indemnity / public liability insurance status (record coverage or require minimum per legal counsel) | Site privacy observation checklist + signed DPA + insurance certificate (if available / per contract requirement) | Screening & Confirmatory | **Mandatory Gate (Insurance Floor Pending Legal Review)** |

---

## 3. Accreditation & Terminology Discipline

To prevent misleading marketing or regulatory misrepresentation inside the UI, sales decks, or institution reports:
- **Never** display "ISO 15189 Accredited" for a laboratory that holds only statutory MLSCN registration.
- Display verified status cleanly in Workspace 5 and Partner Profiles using exact badges:
  - `MLSCN Registered — Verified` (active annual facility + MLS license verified)
  - `ISO 15189 / MLSCN-AS Accredited` *(only when current scope certificate covers the relevant toxicology/testing panel)*
  - `Confirmatory Reference (GC-MS / LC-MS/MS)` *(only after method/equipment/validation proof is verified)*

---

## 4. Verification Decision States & Automation Gates

```mermaid
stateDiagram-v2
    [*] --> SUBMITTED: Lab uploads documents
    SUBMITTED --> UNDER_REVIEW: QA Lead assigned
    UNDER_REVIEW --> ACTION_REQUIRED: Minor doc gap / clarify
    ACTION_REQUIRED --> SUBMITTED: Lab resubmits
    UNDER_REVIEW --> VERIFIED: All hard gates pass + dual sign-off
    UNDER_REVIEW --> REJECTED: Failed MLSCN / fraud / critical gap
    VERIFIED --> EXPIRING_SOON: 60 / 30 days to expiry alert
    EXPIRING_SOON --> VERIFIED: Renewal verified
    EXPIRING_SOON --> SUSPENDED: License/EQA expired (Auto-block new slots)
    VERIFIED --> SUSPENDED: SEV-1/2 quality breach or complaint
    SUSPENDED --> UNDER_REVIEW: CAPA remediation completed
    SUSPENDED --> OFFBOARDED: Contract terminated
```

*Platform Enforcement Rule:* When status transitions to `SUSPENDED`, `EXPIRED`, or `OFFBOARDED`, the **Scheduling module (Module 6)** must automatically block *new* bookings for that provider — never relying on someone remembering to send an email.

---

## 5. Periodic Re-Verification & Unscheduled Trigger Matrix (`PROPOSED`)

| Trigger Type | Frequency / Event | Verification Scope | Action on Non-Compliance |
|---|---|---|---|
| **Annual License Renewal** | Every 12 months (alerts at **T-90, T-60, T-30, T-7 days**) | Renewed MLSCN facility license, annual practicing licenses for resident & authorising MLS staff | Auto-suspend new bookings on Day 0 of expiry if unrenewed |
| **Bi-Annual / Annual EQA Review** | Every 6–12 months (aligned with PT cycle) | Latest EQA/PT performance report + internal QC review + rejection-rate trend | Mandatory CAPA plan; pause bookings if repeated unsatisfactory scores |
| **Full Site Re-Audit** | Every 24 months (or earlier for high-volume hubs) | Equipment calibration, privacy ergonomics, chain-of-custody records, waste disposal | Corrective notice or suspension depending on severity |
| **Event-Driven Trigger (Immediate)** | Relocation, new lab director/MLS departure, equipment swap, assay brand change, spike in student complaints, spike in specimen rejections or disputed results, suspected privacy breach, media/regulator notice | Targeted audit of affected domain(s) + clinical-adviser consultation | Immediate temporary hold (`SUSPENDED`) for critical triggers until cleared |

---

## 6. Verification Record Integrity

All verification artefacts (certificates, inspection photos, reviewer checklists, approval timestamps, and waiver notes) are stored inside **Workspace 5 (`Quality & Audit`)** with immutable version history so expired certificates remain traceable for historical tests performed during their validity window.

---

## 7. Cross-References

- Laboratory onboarding steps: [`LABORATORY_ONBOARDING.md`](LABORATORY_ONBOARDING.md)
- Incident & CAPA workflows: [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)
- Programme SLA monitoring: [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md)
- Legal/clinical requirements: [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](../09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md)
