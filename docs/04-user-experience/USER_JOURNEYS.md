# Ally Care — End-to-End User Journeys

| Field | Value |
|---|---|
| **Document ID** | `UX-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — UX & Product Lead |
| **Source References** | `SRC-001` (Sections 3–4, 7–10, 14–16) |
| **Dependencies** | [`USER_PERSONAS.md`](USER_PERSONAS.md), [`WORKFLOW_SPECIFICATIONS.md`](WORKFLOW_SPECIFICATIONS.md), [`INFORMATION_ARCHITECTURE.md`](INFORMATION_ARCHITECTURE.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Design Rule:** Every journey explicitly specifies **(a) Primary Happy Path**, **(b) Alternative Paths**, and **(c) Failure & Recovery Paths** so engineers, QA testers, and designers never overlook edge cases or degraded Nigerian network/provider conditions.

---

## Journey Index (15 End-to-End Journeys)

1. Institution Onboarding
2. Provider Onboarding & Verification
3. Programme Creation & Approval
4. Student Registration & Cohort Matching
5. Eligibility Verification
6. Required Notice / Consent / Lawful Authorisation
7. Payment & Webhook Verification
8. Appointment Booking, Rescheduling & Cancellation
9. Specimen Coordination & Check-In
10. Laboratory Processing
11. Result Authorisation
12. Confirmatory Testing Referral Workflow
13. Result Release & Recipient-Scoped Access
14. Finance Reconciliation & Refunds
15. Support, Incident & Dispute / Appeal Management

---

### Journey 1 — Institution Onboarding
- **Primary Actors:** Ops Specialist (`PER-OPS-01`), Institution Programme Lead (`PER-UNI-01`)
- **Screens & `FR`s:** `SCR-OPS-02`, `SCR-UNI-08` | `FR-005`–`FR-009`
- **Entry Trigger:** Signed MOU/contract readiness for a recognised tertiary institution (university, polytechnic, or college of education).
- **Primary Flow:** Ops creates tenant (`tenant_id`), configures institution profile, timezone (`Africa/Lagos`), small-group suppression floor (`k`), and allowed channels → creates campus/faculty/department hierarchy → invites initial institutional admins & designated approvers → admin accepts single-use invite, enables mandatory MFA (`FR-002`), and completes role setup → Ops marks tenant `active`.
- **Alternative Path:** Institution has multiple campuses; Ops or Uni Admin adds secondary campuses and scopes delegated campus coordinators separately.
- **Failure / Recovery Paths:**
  - *Expired/lost invite token:* Admin requests fresh token from Ops; prior token invalidated automatically.
  - *Admin fails to enrol MFA:* Blocked at `/account/mfa-setup` gate; zero access to institutional routes.
  - *Suspended institution:* Status toggle immediately blocks new logins/bookings while preserving read-only audit records.

---

### Journey 2 — Provider Onboarding & Verification
- **Primary Actors:** Ops Specialist (`PER-OPS-01`), QA Auditor (`PER-QA-01`), Lab Admin
- **Screens & `FR`s:** `SCR-OPS-03`, `SCR-QA-02`, `SCR-LAB-01` | `FR-020`–`FR-023`
- **Entry Trigger:** Independent partner laboratory applies/is contracted for primary screening or confirmatory testing.
- **Primary Flow:** Ops records legal corporate identity, facility locations, service scope (primary vs. confirmatory GC-MS / LC-MS/MS) → uploads licence evidence (e.g., MLSCN facility & practitioner credentials) and EQA records into private malware-scanned storage → QA verifies evidence, records expiry dates, and signs off operational readiness → Ops invites lab staff & credentialed MLS authorisers (MFA required) → Ops assigns verified lab to specific institution programmes.
- **Alternative Path:** Regional reference laboratory is onboarded **only** for `confirmatory` referral scope (no direct student walk-in booking slots).
- **Failure / Recovery Paths:**
  - *Malware/invalid file upload:* Rejected before storage; structured error shown to Ops.
  - *Incomplete or lapsed credential:* Provider stays in `verification_pending` / `restricted`; server blocks programme assignment and result authorisation (`FR-022`).
  - *Mid-programme licence expiry:* Automated 60/30/7-day alerts fire; expired credential suspends authorisation actions until renewed evidence is QA-verified.

---

### Journey 3 — Programme Creation & Approval
- **Primary Actors:** Ops Specialist (`PER-OPS-01`), University Approver (`PER-UNI-01`), QA Reviewer (`PER-QA-01`)
- **Screens & `FR`s:** `SCR-OPS-04`, `SCR-UNI-03` | `FR-010`–`FR-013`, `FR-040`
- **Entry Trigger:** Institution initiates a new academic session screening programme (Phase 1: drug-screening coordination).
- **Primary Flow:** Ops creates `drafted` programme version specifying type, eligible cohorts, screening panel/methods, mandatory confirmatory referral pathway, assigned verified lab(s), scheduling window, notice version, dual-control authorisation rule, recipient policy (aggregate-default), and linked contract fee schedule (no hardcoded AE-FUNAI prices) → submits to `institution_approval` → University Approver reviews summary and approves → system locks immutable `programme_version` snapshot and moves to `approved_published`.
- **Alternative Path:** Programme needs policy update mid-session; Ops creates draft `v+1`, leaving existing enrolled orders safely pinned to `v` until approved.
- **Failure / Recovery Paths:**
  - *Missing prerequisite (e.g., no confirmatory pathway or unverified lab):* Server blocks submission with explicit checklist error.
  - *Institution requests changes:* Approver sends back to `drafted` with mandatory documented comment.
  - *Operational pause needed (e.g., lab downtime or policy review):* Transition to `paused` halts new bookings immediately while existing orders complete safely.

---

### Journey 4 — Student Registration & Cohort Matching
- **Primary Actors:** Uni Admin (`PER-UNI-01`), Student (`PER-STU-01` / `PER-STU-02`)
- **Screens & `FR`s:** `SCR-UNI-02`, `SCR-PUB-06`, `SCR-STU-03` | `FR-015`, `FR-016`
- **Entry Trigger:** Institutional admin imports bulk student roster CSV/XLSX (or student opens invitation link).
- **Primary Flow:** Uni Admin runs dry-run roster validation → fixes flagged row errors via sanitised error CSV → commits clean cohort batch → Student opens invite link or registers on `/auth/activate`, verifies email/phone, and enters institutional identifier + secondary verifier → server matches strictly within active tenant cohort → links student account to cohort record.
- **Alternative Path:** Invited student uses one-time claim token pre-linked by Ops/Uni batch import, skipping manual cohort search.
- **Failure / Recovery Paths:**
  - *Formula injection / oversized / malformed CSV:* Rejected server-side prior to ingestion.
  - *Cohort mismatch (typo in matric number / late transfer):* Shows calm, non-revealing message (*"We couldn't confirm a match yet"*)—never reveals whether another ID exists—and routes student directly to an exception/support request (`SCR-STU-10`).
  - *Duplicate claim attempt:* Blocked cleanly and flagged to Uni/Ops without leaking existing email/phone.

---

### Journey 5 — Eligibility Verification
- **Primary Actors:** System, Student (`PER-STU-01` / `PER-STU-02`), Uni Admin / Ops
- **Screens & `FR`s:** `SCR-STU-01`, `SCR-STU-03`, `SCR-UNI-02`, `SCR-OPS-06` | `FR-017`
- **Entry Trigger:** Student successfully matches a cohort record for an active published programme.
- **Primary Flow:** Server evaluates student attributes (campus, faculty, level, admission session, active enrolment flag) against pinned programme rules → status updates to `eligible` → Student Home timeline unlocks *Authorisation & Notice* step.
- **Alternative Path:** Direct-entry/deferment edge case places student in `exception_review`; authorised Uni Admin reviews documentation, marks eligible override with mandatory reason code, and audit log records the decision.
- **Failure / Recovery Paths:**
  - *Ineligible cohort member:* Clear plain-English explanation showing programme scope and link to appeal/inquiry ticket—zero payment or booking buttons exposed.
  - *Stale roster data:* Uni Admin uploads delta update CSV; eligibility re-evaluates cleanly without resetting already-completed stages.

---

### Journey 6 — Required Notice / Consent / Lawful Authorisation
- **Primary Actors:** Student (`PER-STU-01`), QA Auditor (`PER-QA-01`)
- **Screens & `FR`s:** `SCR-STU-04`, `SCR-STU-02` | `FR-018`, `FR-019`
- **Entry Trigger:** Student is marked `eligible`.
- **Primary Flow:** Student reads plain-English, institution-approved **versioned notice** explaining purpose, coordinator vs. partner lab role, presumptive vs. confirmatory rule, who receives results (and what is *not* automated), retention pointer, and contact rights → checks explicit acknowledgement/consent boxes (per approved legal wording) → submits → server records immutable `authorisation_record` (actor, UTC timestamp, `notice_version_id`, method, status) → unlocks *Payment / Fee Summary* step.
- **Alternative Path:** Institutional policy updates the notice before student starts payment; student sees updated version summary and confirms latest version (old signed versions remain untouched).
- **Failure / Recovery Paths:**
  - *Student declines or closes screen mid-way:* Status remains `authorisation_pending`; payment and booking remain strictly blocked server-side.
  - *Student requests withdrawal or has privacy questions:* Directed to human privacy/support desk (`SCR-STU-10`); withdrawal request logged with audit trail for legal/clinical handling (never auto-deletes legally required clinical/audit logs).
  - *Slow 3G drop on submit:* Form retains state; safe idempotent retry avoids duplicate records.

---

### Journey 7 — Payment & Webhook Verification *(Incl. Failed / Delayed / Duplicate)*
- **Primary Actors:** Student (`PER-STU-01`), Licensed PSP, Ally Care API/Worker, Ops Finance (`PER-OPS-02`)
- **Screens & `FR`s:** `SCR-STU-05`, `SCR-STU-06`, `SCR-OPS-07` | `FR-040`–`FR-043`, `NFR-011`
- **Entry Trigger:** Eligibility verified and required authorisation recorded.
- **Primary Flow:** Server creates pinned invoice (`fee_schedule_version_id`, minor-unit kobo breakdown) → student confirms summary and taps *Pay Now* (idempotency key generated) → redirected to hosted PSP checkout (zero card data touches Ally Care) → PSP sends HMAC-signed webhook → API verifies signature & replay window, checks idempotency, marks invoice `verified_payment`, and posts balanced double-entry journal (gross, tax, gateway fee, lab payable, Ally Care fee, institution allocation) → outbox sends privacy-safe receipt email/SMS → student sees verified receipt (`SCR-STU-06`) and *Booking* unlocks.
- **Alternative Path:** Student has an authorised full **waiver/exemption** (`₦0` net payable); invoice records waiver reference/approver, skips PSP checkout, and unlocks *Booking* directly. Partial sponsorship collects student's remaining share only.
- **Failure / Recovery Paths:**
  - *Card/transfer declined (`payment_failed`):* Clear failure notice explaining no booking was charged; student can retry cleanly with fresh idempotency key.
  - *Delayed webhook after browser redirect:* Screen displays calm *"Verifying your payment — do not pay again yet"* with manual status check; background worker executes server-to-server PSP verification query automatically.
  - *Duplicate / out-of-order webhook delivery (e.g., 5× replay):* Event deduplication guarantees strictly **1** balanced ledger entry and HTTP 200 idempotent ack.
  - *Invalid/tampered webhook signature:* Rejected HTTP 401, logged as security event, never updates invoice.

---

### Journey 8 — Appointment Booking, Rescheduling & Cancellation *(Incl. Slot-Full Race)*
- **Primary Actors:** Student (`PER-STU-01`), Lab Check-In (`PER-LAB-01`), Ops (`PER-OPS-01`)
- **Screens & `FR`s:** `SCR-STU-07`, `SCR-STU-08`, `SCR-LAB-03`, `SCR-OPS-05` | `FR-024`–`FR-027`, `NFR-010`
- **Entry Trigger:** Order has `authorisation_recorded` AND `verified_payment` (or approved waiver).
- **Primary Flow:** Student browses assigned lab locations and available date/time slots → selects slot → transactional DB lock reserves seat (`booked_count <= capacity`) → student receives digital **Appointment Pass** (`SCR-STU-08`) with location, prep checklist, and opaque booking ref + privacy-safe SMS/email reminder.
- **Alternative Path:** Before programme cutoff window, student taps *Reschedule* → selects new slot → atomic DB transaction releases old seat and locks new seat simultaneously → updated pass issued.
- **Failure / Recovery Paths:**
  - *Slot-full race condition:* Final seat taken milliseconds earlier → DB lock rolls back loser, returning HTTP 409 with friendly *"That slot just filled — here are the next open times"* refreshing availability automatically.
  - *Reschedule/cancel past cutoff:* Explains cutoff rule and offers *"Request Assistance"* ticket linking to Lab/Ops override (override requires reason + audit).
  - *No-show:* After check-in window closes, Lab marks `no-show`; student gets private rebooking notice—no automatic disciplinary penalty.

---

### Journey 9 — Specimen Coordination & Check-In *(Incl. Rejected Specimen / Recollection)*
- **Primary Actors:** Student (`PER-STU-01`), Lab Check-In Officer (`PER-LAB-01`), QA (`PER-QA-01`)
- **Screens & `FR`s:** `SCR-LAB-03`, `SCR-LAB-04`, `SCR-STU-01`, `SCR-QA-04` | `FR-027`, `FR-030`–`FR-032`
- **Entry Trigger:** Student arrives at verified partner lab with Appointment Pass & accepted ID.
- **Primary Flow:** Check-in officer pulls booking from daily roster → verifies student identity & notes optional accessibility flag → marks `attended` → issues **pseudonymised non-PII specimen ID** (printed/copied to container; no name or matric on tube) → updates `specimen_collected` → appends initial chain-of-custody log entry → moves order to Lab Processing queue.
- **Alternative Path:** Student arrives slightly late on same day; lab officer honours check-in if daily capacity allows, noting arrival override.
- **Failure / Recovery Paths:**
  - *Rejected specimen / insufficient volume / seal compromise:* Officer selects structured rejection reason code (`FR-031`) → logs custody note → student receives **private, non-punitive** recollection alert (*"A new sample visit is needed — book a free recollection slot"*, subject to policy) → event feeds `SCR-QA-04` trend analytics.
  - *Identity mismatch at desk:* Check-in halted politely; student directed to Uni/Ops support desk without disclosing peer records.
  - *Custody handoff delay/damage:* Raises operational exception in `SCR-OPS-06` and QA incident review.

---

### Journey 10 — Laboratory Processing
- **Primary Actors:** Lab Technician (`PER-LAB-01` / processing role), Ops (`PER-OPS-01`)
- **Screens & `FR`s:** `SCR-LAB-02`, `SCR-LAB-05` | `FR-032`, `FR-034`, `FR-035`
- **Entry Trigger:** `specimen_collected` and custody accepted at assigned processing lab.
- **Primary Flow:** Lab technician scans/locates pseudonymised specimen ID inside assigned work queue → marks `laboratory_processing` → runs assay outside Ally Care (partner lab retains full clinical/LIS responsibility) → enters draft preliminary outcome (`negative`, `presumptive positive`, `invalid`, or `inconclusive`), test method, run/batch ref, and optional internal lab note → submits to `result_pending_authorisation`.
- **Alternative Path:** Specimen forwarded to another verified facility inside same partner network; intermediate custody transfer recorded.
- **Failure / Recovery Paths:**
  - *Attempt to enter invalid outcome label (e.g., "definitive positive" on preliminary method):* Rejected server-side (`FR-035`).
  - *Draft saved during power/network blip:* Draft autosave/explicit retry preserves input cleanly; student/university never see draft results.
  - *Approaching turnaround SLA:* Warning badge appears in `SCR-LAB-02` & `SCR-QA-03` for lab supervisor attention.

---

### Journey 11 — Result Authorisation *(Incl. Dual-Control / Invalid / Inconclusive)*
- **Primary Actors:** Credentialed MLS Authoriser (`PER-LAB-02`), Second MLS Authoriser (when dual-control active)
- **Screens & `FR`s:** `SCR-LAB-06`, `SCR-LAB-08` | `FR-022`, `FR-035`–`FR-038`
- **Entry Trigger:** Order sits in `result_pending_authorisation`.
- **Primary Flow:** Authorised MLS with verified active credential + MFA opens pending queue → reviews specimen ID, method, and draft entry → completes electronic authorisation sign-off → record freezes as immutable Version 1 (`negative` → ready for release; `presumptive positive` → triggers Journey 12 confirmatory pathway).
- **Alternative Path (Dual-Control):** When programme policy mandates dual-control (e.g., for all results or presumptive positives), first MLS submits first verification and a **distinct** credentialed MLS completes final release sign-off.
- **Failure / Recovery Paths:**
  - *Self-authorisation attempt under dual-control:* Rejected HTTP 403 (`entry_user != authoriser_user`).
  - *Expired practitioner licence:* Blocked server-side (`FR-022`) with link to upload renewed credential in `SCR-LAB-09`.
  - *`invalid` outcome:* Triggers recollection prompt (`appointment_pending`) — never falsely reported as positive or negative.
  - *`inconclusive` outcome:* Flagged per programme policy for recollection or confirmatory referral.
  - *Post-authorisation error discovered:* MLS executes **immutable correction/amendment** (`SCR-LAB-08`), preserving Version 1 untouched, entering mandatory reason code + Version 2 value, and notifying permitted recipients.

---

### Journey 12 — Confirmatory Testing Referral Workflow
- **Primary Actors:** Primary Lab MLS (`PER-LAB-02`), Referral Lab MLS, Student (`PER-STU-01`), Ops (`PER-OPS-01`)
- **Screens & `FR`s:** `SCR-LAB-07`, `SCR-STU-09`, `SCR-OPS-06` | `FR-033`, `FR-037`, `FR-039`
- **Entry Trigger:** Preliminary screening outcome is authorised as `presumptive positive` (or policy-flagged `inconclusive`).
- **Primary Flow:** System automatically sets stage to `confirmatory_required` (**never** displays "confirmed" or "diagnosis"!) → creates linked referral order to assigned GC-MS / LC-MS/MS partner lab → primary lab logs split-sample/specimen custody transfer (`referred_in_progress`) → student receives calm, private notification (*"An update is available"*) showing plain-English status explaining preliminary screen requires confirmatory laboratory testing → referral lab processes, enters, and MLS-authorises confirmatory result (`confirmed negative` or `confirmed positive` — per approved clinical terminology) linked to parent preliminary record → proceeds to Journey 13 final release.
- **Alternative Path:** Confirmatory testing returns **negative** (false preliminary positive); final released state clearly resolves as *Confirmed Negative* while preserving immutable preliminary audit history.
- **Failure / Recovery Paths:**
  - *Confirmatory lab capacity/delay breach:* Escalates inside `SCR-OPS-06` & `SCR-QA-03`; student sees calm *"Still in confirmatory review"* status—never mislabelled final.
  - *No referral lab active (e.g., sudden suspension):* Ops reassigns to backup verified confirmatory partner lab with custody transfer log.
  - *Zero automated adverse action:* At **no** point in this flow does any automatic expulsion, admission block, or disciplinary event trigger.

---

### Journey 13 — Result Release & Recipient-Scoped Access
- **Primary Actors:** System, Student (`PER-STU-01`), Authorised Campus Medical/Counselling Lead (`PER-UNI-03`), General Uni Admin (`PER-UNI-01`)
- **Screens & `FR`s:** `SCR-STU-09`, `SCR-UNI-05`, `SCR-UNI-06` | `FR-039`, `FR-045`, `FR-049`, `FR-050`, `FR-052`
- **Entry Trigger:** Final authorised result (`negative` or `confirmatory_authorised`) meets policy release rules.
- **Primary Flow:** System releases result strictly to permitted recipients (student first) → sends privacy-safe alert (*"Your Ally Care update is ready — sign in to view"*, zero outcome text in SMS/email) → Student signs in securely and reads plain-English result view + optional voluntary wellness/support contact → University aggregate read model refreshes asynchronously with `last_updated_at` and small-group suppression (`< k` hidden).
- **Alternative Path (Authorised Welfare Follow-Up):** Specifically authorised Campus Medical/Counselling Lead (`PER-UNI-03`, MFA active) navigates to `SCR-UNI-06`, fills mandatory **Purpose of Access** form, unlocks specific permitted student view for short expiring session, and logs immutable audit row.
- **Failure / Recovery Paths:**
  - *General Uni Admin / Ops staff attempts direct URL/API access:* Blocked HTTP 403, zero existence leaked, security audit entry written.
  - *Small cohort filter (`< k` students) on `SCR-UNI-05`:* Backend masks exact count (`Suppressed for privacy`) in UI **and** async exports.
  - *Amended result released post-correction:* Badge displays *Amended Result*, old version retained for QA/clinical history, and privacy-safe update notice dispatched.

---

### Journey 14 — Finance Reconciliation & Refunds *(Partial / Full)*
- **Primary Actors:** Ops Finance Maker & Checker (`PER-OPS-02`), Student (`PER-STU-01`), Bursar (`PER-UNI-02`)
- **Screens & `FR`s:** `SCR-OPS-07`, `SCR-OPS-08`, `SCR-UNI-07`, `SCR-STU-06` | `FR-043`, `FR-044`
- **Entry Trigger:** Scheduled PSP settlement report import OR approved refund/dispute case.
- **Primary Flow (Reconciliation):** Recon job ingests PSP payout statement → auto-matches gateway reference, currency (`NGN`), and kobo amount against immutable ledger → marks matched batches ready for settlement summary (`SCR-UNI-07` updates institution allocation view).
- **Primary Flow (Refund):** Eligible student (e.g., cancelled before collection / duplicate payment) or Ops requests refund → Finance Maker enters full or partial amount + structured reason code → distinct Finance Checker reviews split reversal preview & approves (dual-control) → API calls PSP refund endpoint with idempotency key → immutable compensating reversal journal unwinds provider payable, Ally Care fee, and institution allocation proportionally → student notified & receipt updated.
- **Alternative Path:** Small-value duplicate-payment reversal below approved contract threshold follows streamlined single-checker verification rule (threshold = `OPEN DECISION` per contract).
- **Failure / Recovery Paths:**
  - *Amount variance / missing webhook in settlement file:* Quarantined into discrepancy exception queue (`SCR-OPS-07`); never silently written off or overwritten.
  - *Maker attempts to self-approve refund:* Blocked server-side HTTP 403.
  - *PSP refund API timeout:* Remains `refund_processing` until S2S query confirms final status; no duplicate refund issued.

---

### Journey 15 — Support, Incident & Dispute / Appeal Management
- **Primary Actors:** Student (`PER-STU-01`), Lab Lead (`PER-LAB-02`), Ops (`PER-OPS-01`), QA Auditor (`PER-QA-01`)
- **Screens & `FR`s:** `SCR-STU-10`, `SCR-LAB-09`, `SCR-OPS-10`, `SCR-QA-05`, `SCR-QA-06` | `FR-052`–`FR-055`
- **Entry Trigger:** Student opens helpdesk inquiry or **result dispute/appeal**; OR system/lab flags specimen, TAT, payment, or privacy incident.
- **Primary Flow:** Requester submits structured ticket (auto-tagged with correlation/order ref, no clinical text pushed into general SMS/emails) → router sends payment/booking issues to Ops/Finance, clinical/result disputes confidentially to assigned Lab MLS Lead + QA oversight, and privacy/security incidents immediately to QA/Security → investigator reviews immutable custody/audit timeline → documents outcome & reason → closes ticket & notifies requester privately.
- **Alternative Path (Break-Glass Clinical Inspection):** If urgent technical investigation genuinely requires internal Ops/QA inspection of a clinical record, staff submits `FR-055` break-glass request → separate approver grants short TTL access → high-priority alert fires to QA → post-event audit review mandatory in `SCR-QA-06`.
- **Failure / Recovery Paths:**
  - *Dispute reveals lab error:* Triggers Journey 11 immutable result correction (`FR-038`) + QA CAPA entry (`SCR-QA-05`).
  - *SLA breach on open ticket/CAPA:* Escalates visibly inside `SCR-OPS-01` & `SCR-QA-01` dashboards until resolved.
  - *Attempt to delete/alter ticket or audit history:* Strictly forbidden at DB layer.
