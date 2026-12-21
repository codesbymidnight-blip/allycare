# Ally Care — Programme Operations (`OPS-004`)

| Field | Value |
|---|---|
| **Document ID** | `OPS-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Operations Lead |
| **Source References** | `SRC-001` (Sections 3–4, 7–12) |
| **Dependencies** | [`INSTITUTION_ONBOARDING.md`](INSTITUTION_ONBOARDING.md), [`LABORATORY_ONBOARDING.md`](LABORATORY_ONBOARDING.md), [`SUPPORT_WORKFLOWS.md`](SUPPORT_WORKFLOWS.md), [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md) |

---

## 1. Purpose

Once an institution and its partner laboratories are live, **Programme Operations** governs the end-to-end execution of each screening cohort — from launch readiness through daily capacity balancing, campus check-in logistics, exception handling, SLA tracking, and formal close-out.

This playbook enforces the platform's core clinical boundary: **Ally Care orchestrates timing, capacity, eligibility, tracking, and quality — partner laboratories own specimens, testing, validation, and release.**

---

## 2. Cohort Launch Readiness Checklist (`T-14` to `T-0`)

| Window | Owner | Checklist Action | Done? |
|---|---|---|---|
| **T-14 Days** | Institution Admin + Ally Ops | Confirm final cohort size, faculty/department breakdown, start/end dates, and booking window opens/closes rules. | `[ ]` |
| **T-14 Days** | Ally QA Lead | Verify all assigned screening & confirmatory labs show `VERIFIED` and no license expires within cohort window + 30 days. | `[ ]` |
| **T-10 Days** | Finance Lead + Bursary | Verify active Fee Schedule Exhibit version, payment gateway live keys/webhooks, refund rules, and waiver quota allocation. | `[ ]` |
| **T-7 Days** | Partner Labs + Ally Ops | Publish initial hourly/daily appointment slots (starting at conservative 70–80% capacity buffer); verify lab front-desk staff names & phone tree. | `[ ]` |
| **T-7 Days** | Institution Comms | Distribute approved student orientation pack (plain-language privacy notice, fee breakdown, waiver instructions, lab maps, non-punitive policy FAQ, support channel — zero alarmist language). | `[ ]` |
| **T-3 Days** | Ally Ops + Tech Lead | Verify SMS/email provider credits & sender ID deliverability; confirm monitoring alerts, backups, and surge throttles are active. | `[ ]` |
| **T-1 Day** | Ally Ops | Run 15-minute go-live readiness huddle with Health Services focal lead, lab manager(s), and support lead; confirm morning escalation contacts. | `[ ]` |
| **T-0 Launch** | Ally Ops | Open cohort registration window (consider **staggered release by faculty/surname** to avoid day-one login & payment spike!). | `[ ]` |

---

## 3. Appointment Capacity Balancing & Campus Check-In Logistics

### 3.1 Capacity Balancing Rules (`PROPOSED`)
- **Staggered Cohort Waves:** Release booking invitations in batches (e.g., by faculty/level) rather than blasting an entire fresh-student cohort at 08:00 AM.
- **Utilisation Guardrails:**
  - `< 60%` utilisation: Normal; review communication reminders if nearing cohort deadline.
  - `60%–80%` utilisation: Optimal zone; keep backup slots reserved for recollections and accessibility accommodations.
  - `> 80%` utilisation: Trigger Ops review — request extra slots from Partner Lab A or shift new bookings to Partner Lab B.
  - `> 95%` or sudden lab disruption: Temporarily throttle new bookings, open overflow slots, notify affected unbooked/rescheduled students cleanly via SMS/email (no panic phrasing).
- **Reserved Buffer Slots:** Maintain **~10% daily buffer capacity** exclusively for recollections, accessibility needs, late-arriving transfers, and rescheduled students.

### 3.2 Campus / Partner-Site Check-In Ergonomics
- Ally Care staff (if on campus for launch support) act strictly as **queue/digital-guidance facilitators** — **never** touching specimen cups, checking IDs for clinical chain of custody, or discussing results.
- Partner lab front-desk verifies: (1) student identity document per approved institutional SOP, (2) valid Ally Care check-in token (status shows `CLEARED`, **never** revealing payment vs. waiver source), (3) appointment window.
- Physical privacy standard: private booth/room for collection, quiet check-in desk, no calling out screening statuses or names with sensitive labels aloud.

---

## 4. Operational Exception Handling Playbook

| Exception Scenario | Operational Workflow (Platform + Human) | Financial Impact | Clinical / Privacy Guardrail |
|---|---|---|---|
| **1. No-Show (Missed Slot)** | Auto-mark `NO_SHOW` after lab grace window closes (e.g., configurable end-of-session). Student receives neutral reschedule prompt with link to book open buffer slot (up to institution's max reschedule count). | No extra charge for allowed reschedule; refund rules follow signed Fee Schedule Exhibit if withdrawn entirely. | Zero disciplinary notification to university officials on missed slot alone — operational reminder only. |
| **2. Rejected / Compromised Specimen** (e.g., insufficient volume, leaking seal, temperature/adulteration flag per lab SOP) | Lab records `SPECIMEN_REJECTED` with standardised non-stigmatising reason code in Portal. Platform notifies student *"Action required — please log in to view instructions"* (zero reason detail in SMS!) and unlocks recollection booking slot. | **Lab-fault rejection** (broken seal, handling error, expired kit): lab absorbs cost, student pays `₦0`. **Policy-defined repeat recollection** follows clinical adviser & contract rule (never surprise punitive fee). | Original rejection event stays immutable in chain-of-custody log. |
| **3. Recollection / Invalid Assay** | Same priority buffer-slot unlock as above; link recollection record to original screening case ID (never orphan the history). | Same rule as above — lab error is lab-borne. | Partner lab MLS authorises invalid/inconclusive call; student is never told an invalid test is "positive." |
| **4. Presumptive-Positive Screening Result** | Lab MLS releases `PRESUMPTIVE_POSITIVE` (strictly *never* labelled "definitive"). Platform automatically opens **Confirmatory Referral State** (`CONFIRMATORY_PENDING`), provides clear, calm, plain-language guidance inside Student Portal, and tracks chain-of-custody handoff to the contracted reference lab (GC-MS / LC-MS/MS). | Governed by contracted confirmatory funding option (Option A pooled / B institution-funded / C participant pass-through + waiver — zero Ally Care extra margin!). | **ZERO automatic expulsion, admission block, or security alert.** Ops Console does NOT view student identity/result; QA tracks referral *SLA timeliness* only. |
| **5. Lab-Initiated Result Correction** | Partner lab MLS submits amendment citing mandatory correction reason + authorising MLS ID. Platform preserves **v1 unchanged**, appends **v2**, recalculates aggregate dashboard counts safely, and alerts affected student privately *"An updated record is available in your portal."* | Never adjusts `ALLY_CARE_FEE` or `LAB_PAYABLE` based on outcome change. | Triggers automatic audit entry in Workspace 5; material error spike triggers `SEV-2` CAPA review ([`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)). |
| **6. Duplicate / Unmatched Payment** | System flags payment mismatch in **Ops Finance Exception Queue**. Student is cleared only once verified; duplicate payment routed for **dual-control refund** (never left silently retained). | Linked reversing ledger entry — variance returns to `₦0.00`. | Escalate unresolved >24h gateway mismatch per [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md). |
| **7. Student Contest / Appeal Request** | Student files appeal/complaint via Support Workspace using neutral category (`RESULT_DISPUTE_APPEAL`). Ops routes **blindly** to designated clinical/lab review channel & institution welfare liaison without copying result content into ticket threads. | Per contract appeal/retest rule. | Preserves student rights & due process throughout review. |

---

## 5. SLA Monitoring Dashboard Metrics (`PROPOSED` Targets — Confirm in Contracts)

Track live in Ops Console (Workspace 4) and QA Workspace (Workspace 5) — **outcome-neutral metrics only**:

| Operational Metric | Proposed Pilot Target (`PROPOSED`) | Alert Trigger | Owner |
|---|---|---|---|
| **Check-In Wait Time** (scheduled slot → collected) | ≤ 30–45 min median | > 60 min sustained for 2h | Partner Lab + Ops |
| **Screening Result TAT** (collection → MLS release) | Per contracted SLA (e.g., 24–48 business hours) | > 80% of SLA elapsed without release | Partner Lab + Ops |
| **Confirmatory Referral Handoff TAT** | Per contracted SLA (e.g., ≤ 2 business days dispatch) | > 24h unacknowledged handoff | Screening Lab + Reference Lab + QA |
| **Confirmatory Final TAT** (receipt → reference release) | Per contracted reference-lab SLA | > 80% of SLA elapsed | Reference Lab + QA |
| **Specimen Rejection Rate** | Benchmark against clinical adviser norm (track spikes, e.g., sudden > 5%) | 2× baseline rolling 7-day spike | QA Lead |
| **Payment Verification Webhook Latency** | ≤ 60s typical; 0 unmatched > 24h | Any unmatched txn > 2h during peak | Finance + Tech |
| **Aggregate Suppression Integrity** | 100% pass (0 exposed small cells) | Any failed QA check → `SEV-1` | QA + Tech |

---

## 6. Programme Close-Out Checklist

At cohort completion (`Cohort Status → CLOSED`):
1. Resolve all pending exceptions (`NO_SHOW` extensions, open recollections, in-flight confirmatory referrals — **never close a cohort with unresolved confirmatory cases**).
2. Reconcile gross collections, waivers, refunds, gateway fees, taxes, lab payables, institutional allocations, and Ally Care fees to **`₦0.00` ledger variance**.
3. Execute final approved settlement payouts under dual control and distribute Bursary & Lab settlement statements.
4. Deliver **anonymised aggregate close-out report** to Institution Leadership (completion %, SLA adherence, operational lessons, student UX satisfaction — **no identifiable data; small-group suppression intact**).
5. Hold 45-minute retrospective across Ally Ops, Health Services, Bursary, and Partner Lab(s); log improvement items and any CAPA actions.
6. Archive cohort packet in Workspace 5; prepare next cohort template clone.

---

## 7. Cross-References

- Support handling: [`SUPPORT_WORKFLOWS.md`](SUPPORT_WORKFLOWS.md)
- Incident response & CAPA: [`INCIDENT_MANAGEMENT.md`](INCIDENT_MANAGEMENT.md)
- Daily ops cadence & surge playbook: [`OPERATIONAL_PLAYBOOK.md`](OPERATIONAL_PLAYBOOK.md)
- Financial reconciliation controls: [`FINANCIAL_CONTROLS_AND_GOVERNANCE.md`](../12-business-and-finance/FINANCIAL_CONTROLS_AND_GOVERNANCE.md)
