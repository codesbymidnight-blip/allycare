# Ally Care — Laboratory Onboarding (`OPS-002`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Provider Network & QA Lead |
| **Source References** | `SRC-001` (Sections 2–5, 7–9, 14) |
| **Dependencies** | [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md), [`PARTNER_ECOSYSTEM.md`](../02-business-strategy/PARTNER_ECOSYSTEM.md), [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md) |

---

## 1. Purpose

Partner laboratories are the **clinical backbone** of Ally Care. Because Ally Care does not own labs, collect specimens, or validate results, rigorous laboratory onboarding is essential to protect students, satisfy institutions, and shield Ally Care from clinical-quality and reputational failures (`RSK-003`).

This workflow covers **both**:
- **Primary Screening Laboratories** (specimen collection, chain of custody, preliminary immunoassay screening, MLS validation & release)
- **Confirmatory Reference Laboratories** (GC-MS / LC-MS/MS confirmatory toxicology testing and chain-of-custody referral receipt)

---

## 2. Eight-Stage Laboratory Onboarding Pipeline

```mermaid
flowchart LR
    L1["1. Sourcing & Pre-Screen"]
    L2["2. Commercial Terms & Quote"]
    L3["3. Capacity & Coverage Plan"]
    L4["4. SLA & DPA Agreement"]
    L5["5. MLSCN & QA Verification (OPS-003)"]
    L6["6. Lab Portal Training & RBAC"]
    L7["7. Synthetic Sandbox Test"]
    L8["8. QA Sign-Off & Activation"]

    L1 --> L2 --> L3 --> L4 --> L5 --> L6 --> L7 --> L8
```

*Non-Negotiable Rule:* No laboratory may receive live bookings, view real student records, or enter a programme roster until **Stage 5 (Credential Verification)** and **Stage 8 (Dual-Control Activation)** are marked `APPROVED` in the **Quality & Audit Workspace**.

---

## 3. Stage-by-Stage Execution Checklist

### Stage 1 — Provider Sourcing & Pre-Screen *(Ops Lead)*
- Source candidate laboratories via institutional Health Services recommendations, MLSCN-registered directories, accredited hospital/private networks, and peer referrals.
- Confirm basic fit: physical proximity to target campus(es), operating hours suitable for student flow, private/dignified collection area, and willingness to integrate digitally via the **Laboratory Portal** (no "send us WhatsApp photos of results").
- Confirm absence of disqualifying conflicts of interest (e.g., undisclosed financial ties to institutional procurement officers or punitive disciplinary boards).

### Stage 2 — Commercial Terms & Fixed Pricing Quote *(Ops + Finance)*
- Request written, itemised, **outcome-independent** unit price quotes:
  - Preliminary immunoassay panel (stating exact analytes, cutoff levels, reagent brand/method, consumable inclusion).
  - Confirmatory assay price (for reference labs: GC-MS / LC-MS/MS per analyte/panel, courier/transfer fees if separate).
  - Recollection policy for *lab-fault* rejected/compromised specimens (must not bill students twice for lab handling errors).
- Record payout cycle preference (e.g., weekly/bi-weekly/monthly post-reconciliation settlement) and bank account details (verified via independent out-of-band callback).
- Explicitly confirm **zero positivity-based bonuses, rebates, or commission splits**.

### Stage 3 — Capacity Planning & Site Readiness *(Ops Lead)*
- Document realistic daily and hourly throughput capacity:
  - Number of private specimen collection rooms/stalls & same-sex chaperone/observed-collection protocol if clinically required (per clinical adviser SOP).
  - Maximum students check-in per hour and daily cap without degrading privacy or chain of custody.
  - Expected turnaround time (TAT): screening assay release (hours/business days) and confirmatory assay release (business days).
  - Surge plan for matriculation/orientation weeks (extended hours, extra MLS staff, backup reagent buffer stock).
- Configure **conservative initial pilot caps** (e.g., 70–80% of self-reported peak) until proven during Week 1.

### Stage 4 — Partner Lab SLA, MSA & Privacy Agreement *(Legal + Ops)*
- Execute Master Lab Service Agreement / SLA + DPA (checklist in [`CONTRACT_AND_SETTLEMENT_TEMPLATES.md`](../12-business-and-finance/CONTRACT_AND_SETTLEMENT_TEMPLATES.md); Nigerian legal counsel review required).
- Key mandatory clauses:
  - Lab retains 100% clinical, specimen-integrity, validation, correction, and regulatory responsibility.
  - Strict labelling: preliminary positive = **PRESUMPTIVE**, never definitive.
  - Formal chain-of-custody referral obligation to contracted confirmatory reference lab.
  - Mandatory preservation of original result history on corrections (reason + MLS signer + timestamp).
  - Confidentiality, NDPA 2023 security duties, breach-notification deadline (e.g., notify Ally Care immediately upon discovery — exact contractual hours set by legal counsel).
  - Immediate suspension rights if MLSCN license lapses, EQA fails, or SEV-1 quality breach occurs.

### Stage 5 — Credential & Technical Verification *(QA Lead — Hard Gate)*
- Execute the full documentary and on-site/video inspection checklist defined in [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md) (`OPS-003`).
- Upload verified proofs, expiry dates, and reviewer notes into **Quality & Audit Workspace (Workspace 5)**.
- Any critical missing or expired item blocks progression to Stage 8 (status remains `VERIFICATION_PENDING` or `REJECTED`).

### Stage 6 — Laboratory Portal Provisioning & Training *(Ops + Lab Manager)*
- Provision named individual accounts only inside **Laboratory Portal (Workspace 2)** — **no shared bench accounts**.
- Enforce MFA for all lab accounts, especially **Authorising MLS / Lab Director** accounts.
- Map roles strictly per [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md):
  - `LAB_FRONT_DESK` (check-in, identity check, token verification — cannot enter/validate results)
  - `LAB_SCIENTIST_ENTRY` (specimen receipt, assay entry, quality flag, referral handoff — cannot finalise release unless credentialed)
  - `LAB_AUTHORISING_MLS` (clinical validation, release sign-off, versioned correction with reason — gated to verified MLS license)
  - `LAB_FINANCE_VIEWER` (payout statements & reconciliation only — zero clinical records)
- Conduct 60-minute hands-on training covering:
  - Scanning/verifying booking eligibility tokens (note: waiver status is hidden — all cleared students look identical!).
  - Chain-of-custody capture & rejected-specimen tagging.
  - Presumptive-positive confirmatory workflow (do NOT communicate "drug positive / guilty" verbally to students; follow approved clinical-counselling script).
  - Executing versioned corrections instead of calling Ally Care to "delete a record."
  - Escalation contacts for IT outages, disputed specimens, and privacy incidents.

### Stage 7 — Synthetic Sandbox End-to-End Test *(Ops + Lab Team + QA)*
Using **100% synthetic test records** (zero real student data), the partner lab must complete:
1. Check in a synthetic booking and reject an invalid/duplicate token.
2. Mark one specimen `REJECTED` (insufficient/tampered) and trigger recollection request.
3. Enter and MLS-validate a `NEGATIVE` screening result.
4. Enter and MLS-validate a `PRESUMPTIVE_POSITIVE` result and trigger a confirmatory referral to the linked reference lab (verify reference lab receives handoff metadata and returns a `CONFIRMED_*` synthetic record).
5. Submit a **result correction** preserving the original version, reason, and MLS identity.
6. Confirm lab staff **cannot** view students from an unassigned institution or cohort.
7. Confirm settlement statement view matches synthetic completed volume (and does not vary by positivity).

### Stage 8 — QA Sign-Off & Activation *(Dual Control)*
- **QA Lead** marks `VERIFICATION_STATUS = VERIFIED` in Workspace 5 with expiry reminder schedules set (e.g., 90/60/30 days prior to annual MLSCN license expiry).
- **Operations Lead** sets `PROVIDER_STATUS = ACTIVE`, attaches the lab to approved institution/programme slots, and records launch capacity caps.
- Monitor closely during the **first 2 live cohorts** (enhanced QA sampling of SLA adherence, rejection rate, and student feedback — never auditing clinical judgements outside peer/regulatory remit).

---

## 4. Temporary Suspension & Deactivation Triggers

An active lab is immediately moved to `SUSPENDED` (no new bookings allowed; existing in-flight specimens safely redirected or completed under supervision) if:
- MLSCN facility license or resident MLS practicing license expires without renewal proof.
- Severe EQA/PT failure or unaddressed `SEV-1` / `SEV-2` clinical-quality incident ([`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)).
- Evidence of unauthorised result disclosure, data breach, or falsified chain-of-custody records.
- Repeated SLA breaches or student-dignity complaints unresolved after CAPA notice.
- Lab attempts to impose unapproved direct cash surcharges on students.

---

## 5. Cross-References

- Verification checklist & MLSCN rules: [`PROVIDER_VERIFICATION.md`](PROVIDER_VERIFICATION.md)
- Live programme monitoring: [`PROGRAMME_OPERATIONS.md`](PROGRAMME_OPERATIONS.md)
- Quality incidents & CAPA: [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)
- Role boundaries: [`ROLE_PERMISSION_MATRIX.md`](../09-security-and-compliance/ROLE_PERMISSION_MATRIX.md)
