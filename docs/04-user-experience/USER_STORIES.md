# AP Care — User Stories & Acceptance Criteria

| Field | Value |
|---|---|
| **Document ID** | `UX-003` |
| **Status** | `APPROVED` (Phase 0 `DEC-025` Canonical Alignment — `2026-12-22`) |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-22` |
| **Owner** | Ally Partners — Product & UX Leads |
| **Source References** | `SRC-001` (Sections 3–4, 7–10, 14–16) |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`USER_PERSONAS.md`](USER_PERSONAS.md), [`USER_JOURNEYS.md`](USER_JOURNEYS.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) |

> **Total Story Count:** **45 testable stories** — `US-STU-01..10` (10), `US-LAB-01..10` (10), `US-UNI-01..08` (8), `US-OPS-01..10` (10), `US-QA-01..07` (7). Every story follows the exact format `As a [user], I want [action], so that [benefit]` with **Given / When / Then** acceptance criteria and explicit `FR-xxx` traceability.

---

## 1. Student Portal Stories (`US-STU-01` – `US-STU-10`)

### `US-STU-01` — Register & Match Cohort Record
- **Story:** As an invited student, I want to activate my account and verify my institutional cohort identity, so that I can access only my own approved screening programme securely.
- **Mapped `FR`s / Screen:** `FR-001`, `FR-016` | `SCR-PUB-03`, `SCR-STU-02`
- **Acceptance Criteria:**
  - **Given** my record exists in my university's imported cohort batch, **when** I register and submit my institutional identifier and secondary verifier, **then** my account links to that single cohort record and redirects me to my Student Home timeline.
  - **Given** my submitted identifier does not match any record, **when** I submit verification, **then** the system shows a calm non-revealing message without exposing whether another student exists and offers a support/exception request link.

### `US-STU-02` — View Eligibility & Screening Timeline
- **Story:** As a registered student, I want to see my current eligibility status and step-by-step screening timeline on one mobile-friendly home screen, so that I always know my exact next step without confusion.
- **Mapped `FR`s / Screen:** `FR-017`, `FR-048` | `SCR-STU-01`
- **Acceptance Criteria:**
  - **Given** I am signed in on a 360px Android viewport, **when** I load `/student/home`, **then** I see my own timeline steps (`Verification`, `Authorisation`, `Payment`, `Appointment`, `Sample`, `Result`) with clear plain-English status badges and zero horizontal overflow.
  - **Given** my eligibility status is `ineligible` or `exception_review`, **when** I view `/student/home`, **then** payment and booking actions remain disabled and a clear explanation plus support link is shown.

### `US-STU-03` — Review Notice & Record Consent / Authorisation
- **Story:** As an eligible student, I want to read the institution-approved privacy notice and record my acknowledgement/authorisation before paying or booking, so that I understand how my sensitive information is handled and who can view it.
- **Mapped `FR`s / Screen:** `FR-018` | `SCR-STU-03`
- **Acceptance Criteria:**
  - **Given** my eligibility is verified, **when** I review the versioned privacy notice and submit required authorisation checkboxes, **then** the server records an immutable record containing my user ID, UTC timestamp, `notice_version_id`, and method, and unlocks the payment step.
  - **Given** I have not submitted required authorisation, **when** I call the checkout or booking API directly, **then** the server rejects the request with HTTP `403`/`422`.

### `US-STU-04` — Review Prep Guide & Request Accessibility Support
- **Story:** As a student preparing for screening, I want clear test-day preparation guidance and an option to note non-clinical accessibility accommodations, so that my visit goes smoothly and respectfully.
- **Mapped `FR`s / Screen:** `FR-019` | `SCR-STU-02`, `SCR-STU-06`
- **Acceptance Criteria:**
  - **Given** I open `/student/profile`, **when** I read the preparation checklist, **then** instructions are written in plain English, accessible by keyboard/screen reader, and note that partner laboratories perform collection and testing.
  - **Given** I submit a non-clinical accessibility note (e.g., wheelchair access), **when** I check in at the partner lab, **then** only assigned check-in staff see that note on the roster card.

### `US-STU-05` — View Itemised Fees & Complete Verified Payment
- **Story:** As an authorised student, I want to review an itemised fee summary (including any approved waiver/sponsorship credit) and pay securely through a licensed payment gateway, so that I am never surprised by hidden charges or charged twice on a slow connection.
- **Mapped `FR`s / Screen:** `FR-041`, `FR-042` | `SCR-STU-04`
- **Acceptance Criteria:**
  - **Given** I owe a non-zero fee, **when** I tap *Pay Now* twice quickly on a slow 3G connection, **then** the server reuses my idempotency key and redirects me to one hosted PSP checkout page without asking for or storing raw card details on AP Care.
  - **Given** the PSP browser redirect returns before the webhook arrives, **when** `/student/pay` loads, **then** it displays *"Verifying payment…"* and does **not** unlock booking until a signed webhook or server-to-server verification confirms payment.

### `US-STU-06` — Download Privacy-Safe Payment Receipt
- **Story:** As a student who paid or received a fee waiver, I want to view and download a payment receipt containing financial details only, so that I have proof of payment without exposing private health information.
- **Mapped `FR`s / Screen:** `FR-041`, `FR-045` | `SCR-STU-05`
- **Acceptance Criteria:**
  - **Given** my invoice is verified paid or waived, **when** I open `/student/payments`, **then** I can view/download a receipt showing invoice ref, date/time (WAT), itemised amount, and status—and **zero** screening result data.

### `US-STU-07` — Book an Appointment Slot Safely
- **Story:** As a paid or waived student, I want to choose an available partner laboratory date and time slot and receive a digital appointment pass, so that I avoid long unscheduled campus queues.
- **Mapped `FR`s / Screen:** `FR-025`, `FR-029` | `SCR-STU-06`
- **Acceptance Criteria:**
  - **Given** a slot has 1 remaining seat and two students submit booking requests simultaneously, **when** transactions execute, **then** exactly one student receives HTTP `201` with a digital Appointment Pass and the other receives HTTP `409` with refreshed open slots.
  - **Given** my booking succeeds, **when** I open `/student/schedule`, **then** I see the lab address, date/time, opaque booking reference, and prep reminders with no PII exposed in the URL.

### `US-STU-08` — Reschedule or Cancel Before Cutoff
- **Story:** As a booked student, I want to reschedule or cancel my appointment within the allowed cutoff window, so that I can adjust for exam or travel conflicts without wasting a lab slot.
- **Mapped `FR`s / Screen:** `FR-026` | `SCR-STU-06`
- **Acceptance Criteria:**
  - **Given** the current time is before the programme's reschedule cutoff, **when** I choose a new open slot, **then** my old slot is freed and my new slot is reserved atomically in one transaction with an updated confirmation alert.
  - **Given** the cutoff has passed, **when** I attempt to reschedule, **then** self-service change is disabled and a button guides me to submit a support assistance request.

### `US-STU-09` — View Authorised Result & Confirmatory Guidance Privately
- **Story:** As a student whose screening progressed through laboratory review, I want to view my released status securely with clear plain-English context—especially if confirmatory testing is required—so that I am informed accurately and never alarmed by misleading labels.
- **Mapped `FR`s / Screen:** `FR-035`, `FR-037`, `FR-039`, `FR-045` | `SCR-STU-07`, `SCR-STU-08`
- **Acceptance Criteria:**
  - **Given** my preliminary result is `presumptive positive`, **when** I receive an SMS/email alert, **then** the message states only that an update is available in the portal (zero result text), and `/student/results` clearly states the result is **presumptive — NOT a definitive diagnosis** and explains the pending confirmatory testing pathway.
  - **Given** my confirmatory result returns `negative`, **when** I open `/student/results`, **then** the page clearly displays the final confirmed status along with optional non-punitive support contact details.

### `US-STU-10` — Submit Support Request or Result Dispute / Appeal
- **Story:** As a student experiencing a payment delay, booking conflict, or concern about a screening result, I want to submit a tracked support ticket or confidential appeal, so that a qualified human reviews my issue fairly.
- **Mapped `FR`s / Screen:** `FR-053` | `SCR-STU-09`, `SCR-STU-10`
- **Acceptance Criteria:**
  - **Given** I open `/student/support` and submit a payment ticket or result appeal, **when** saved, **then** I receive a ticket reference, live status (`open`, `in_review`, `resolved`), and privacy-safe reply alerts.
  - **Given** I attempt to view another student's ticket ID by editing the request, **then** the server returns HTTP `403`.

---

## 2. Laboratory Portal Stories (`US-LAB-01` – `US-LAB-10`)

### `US-LAB-01` — Access Only Assigned Laboratory Work Queue
- **Story:** As a partner laboratory staff member, I want to sign in with MFA (where privileged) and view only my laboratory's assigned work queue, so that I stay focused and never see records belonging to other labs or institutions.
- **Mapped `FR`s / Screen:** `FR-002`, `FR-023`, `FR-048` | `SCR-LAB-01`, `SCR-LAB-02`
- **Acceptance Criteria:**
  - **Given** my lab is assigned only to Programme A at Institution X, **when** I load `/lab/queue` or call the queue API with Programme B's ID, **then** Programme B returns HTTP `403` and only assigned Programme A orders appear.

### `US-LAB-02` — Manage Daily Check-In Roster & Attendance
- **Story:** As a lab check-in officer, I want to view today's scheduled appointments and mark students `attended` or `no-show`, so that clinic flow and institutional attendance metrics stay accurate.
- **Mapped `FR`s / Screen:** `FR-027` | `SCR-LAB-03`
- **Acceptance Criteria:**
  - **Given** a student is booked for today's window, **when** I mark them `attended` after verifying identity, **then** the order transitions to `collection_pending` and logs my actor ID and UTC timestamp.
  - **Given** a student misses the window and I mark `no-show`, **then** the system sends a rebooking prompt without applying any punitive status.

### `US-LAB-03` — Issue Pseudonymised Specimen ID at Collection
- **Story:** As a lab collection officer, I want to record specimen collection using a pseudonymised non-PII specimen identifier, so that physical tubes and lab benches minimise exposure of student names or matric numbers.
- **Mapped `FR`s / Screen:** `FR-030`, `FR-031` | `SCR-LAB-04`
- **Acceptance Criteria:**
  - **Given** a student is checked in (`attended`), **when** I generate/bind a specimen ID and confirm collection, **then** the ID contains zero student PII, is unique database-wide, and logs an initial chain-of-custody entry.

### `US-LAB-04` — Reject Compromised Specimen & Trigger Recollection
- **Story:** As a lab collection or receiving technician, I want to reject an insufficient or compromised specimen using a structured reason code, so that clinical integrity is protected and the student is invited to rebook fairly.
- **Mapped `FR`s / Screen:** `FR-031`, `FR-054` | `SCR-LAB-04`
- **Acceptance Criteria:**
  - **Given** a specimen fails integrity/volume checks, **when** I select a rejection reason code and confirm rejection, **then** the order moves to `rejected_recollection`, the student receives a private recollection booking prompt, and the event appears in QA rejection analytics.

### `US-LAB-05` — Log Chain-of-Custody Handoffs
- **Story:** As a lab staff member, I want to record timestamped custody handoffs between collection point, primary lab, and confirmatory referral lab, so that specimen traceability holds up under disputes or audits.
- **Mapped `FR`s / Screen:** `FR-032` | `SCR-LAB-04`, `SCR-LAB-07`
- **Acceptance Criteria:**
  - **Given** a specimen transfers to another facility or courier, **when** I log the handoff with seal status and ref, **then** an append-only custody event is recorded with actor, UTC timestamp, facility ID, and correlation ID.

### `US-LAB-06` — Enter Draft Preliminary Screening Result
- **Story:** As a lab technician, I want to enter draft preliminary outcomes restricted to approved enum values, so that results await qualified MLS review before anyone outside the lab can view them.
- **Mapped `FR`s / Screen:** `FR-034`, `FR-035` | `SCR-LAB-05`
- **Acceptance Criteria:**
  - **Given** an order is `laboratory_processing`, **when** I submit a draft outcome, **then** only `negative`, `presumptive positive`, `invalid`, or `inconclusive` are accepted (any "definitive" label is rejected), and students/universities cannot view the draft.

### `US-LAB-07` — Authorise Results Under Credential & Dual-Control Gates
- **Story:** As a credentialed Medical Laboratory Scientist (MLS), I want to authorise pending results separated from data entry—enforcing dual-control sign-off when configured—so that clinical responsibility rests strictly with verified professionals.
- **Mapped `FR`s / Screen:** `FR-022`, `FR-036` | `SCR-LAB-06`
- **Acceptance Criteria:**
  - **Given** dual-control is enabled on the programme, **when** the same user who entered the draft tries to authorise it, **then** the server rejects the request with HTTP `403`.
  - **Given** my practitioner licence credential is expired, **when** I attempt to authorise a result, **then** the server blocks authorisation and displays remediation guidance pointing to `/lab/settings`.

### `US-LAB-08` — Route & Track Confirmatory Referrals
- **Story:** As an authorising MLS, I want presumptive positive (or policy-flagged inconclusive) results to route into a linked confirmatory referral workflow with an approved reference lab, so that no preliminary screen is ever treated as final diagnosis.
- **Mapped `FR`s / Screen:** `FR-033`, `FR-037` | `SCR-LAB-07`
- **Acceptance Criteria:**
  - **Given** I authorise a preliminary outcome as `presumptive positive`, **when** sign-off commits, **then** the order transitions automatically to `confirmatory_required`, a linked referral record appears for the assigned confirmatory lab, and no automated adverse action fires.
  - **Given** the referral lab MLS authorises the confirmatory GC-MS / LC-MS/MS result, **then** it links to `parent_result_id` and unlocks final policy-scoped release.

### `US-LAB-09` — Issue Immutable Result Correction / Amendment
- **Story:** As an authorising MLS, I want to amend a previously authorised result by creating a linked new version with a documented reason, so that genuine corrections preserve full clinical history.
- **Mapped `FR`s / Screen:** `FR-038` | `SCR-LAB-08`
- **Acceptance Criteria:**
  - **Given** Result Version 1 is already authorised, **when** I submit a correction with reason code and updated outcome, **then** Version 1 remains untouched in the database, Version 2 links to Version 1 displaying an *Amended* badge, and permitted recipients receive a privacy-safe update alert.

### `US-LAB-10` — Monitor Lab QC, Credentials & Turnaround Metrics
- **Story:** As a lab supervisor/MLS, I want to review my lab's credential expiry dates, turnaround times, rejected-specimen rate, and open lab-assigned tickets, so that we maintain quality compliance and SLA readiness.
- **Mapped `FR`s / Screen:** `FR-021`, `FR-053`, `FR-054` | `SCR-LAB-09`
- **Acceptance Criteria:**
  - **Given** a practitioner credential expires within 30 days, **when** I open `/lab/settings`, **then** an expiry warning banner is shown alongside clear TAT denominators and `last_updated_at` timestamp.

---

## 3. University Dashboard Stories (`US-UNI-01` – `US-UNI-08`)

### `US-UNI-01` — Monitor Aggregate Programme Overview
- **Story:** As a university programme lead, I want to view an aggregate-only overview dashboard showing onboarding completion, slot fill, turnaround, and freshness metadata, so that I track progress without accessing individual student health records.
- **Mapped `FR`s / Screen:** `FR-048`, `FR-049` | `SCR-UNI-01`
- **Acceptance Criteria:**
  - **Given** I sign in as a general institutional admin, **when** `/institution/dashboard` loads, **then** all cards/charts display aggregate counts with denominators, time windows, and `last_updated_at` timestamps—and zero student names or individual test outcomes.

### `US-UNI-02` — Import Cohort Roster Safely
- **Story:** As a university administrator, I want to upload a CSV/XLSX cohort roster with dry-run validation and downloadable error reports, so that student onboarding starts cleanly without manual database work or SIS delays.
- **Mapped `FR`s / Screen:** `FR-015` | `SCR-UNI-03`
- **Acceptance Criteria:**
  - **Given** a CSV contains 98 valid rows and 2 duplicate/invalid rows, **when** I run dry-run validation, **then** no rows commit prematurely and I can download a sanitised error report pinpointing the 2 rows.

### `US-UNI-03` — Manage Campus/Cohort Hierarchy & Onboarding Progress
- **Story:** As a university administrator, I want to maintain campuses, faculties, departments, and cohort onboarding funnels, so that I can see which faculties need communication reminders.
- **Mapped `FR`s / Screen:** `FR-007`, `FR-017` | `SCR-UNI-03`
- **Acceptance Criteria:**
  - **Given** cohorts exist across multiple faculties, **when** I filter `/institution/cohorts` by faculty and session, **then** I see aggregate counts for invited, registered, verified, authorised, paid, and booked stages scoped strictly to my tenant.

### `US-UNI-04` — Review & Approve Programme Versions
- **Story:** As an authorised university approver, I want to review drafted programme rules (methods, confirmatory pathway, notices, fee schedule summary) and formally approve or request changes, so that no screening launches without institutional sign-off.
- **Mapped `FR`s / Screen:** `FR-011`, `FR-012`, `FR-013` | `SCR-UNI-02`
- **Acceptance Criteria:**
  - **Given** a programme sits in `institution_approval`, **when** I approve it with confirmation, **then** it transitions to `approved_published`, locks an immutable snapshot, and logs my actor ID and timestamp.
  - **Given** I click *Request Changes*, **when** I leave the reason blank, **then** the server rejects the transition until a comment is supplied.

### `US-UNI-05` — View Appointment Distribution & Capacity Health
- **Story:** As a university programme coordinator, I want to view aggregate appointment bookings, attendance, no-shows, and remaining slot capacity by campus/lab, so that bottlenecks are resolved before orientation deadlines.
- **Mapped `FR`s / Screen:** `FR-024`, `FR-027`, `FR-048` | `SCR-UNI-04`
- **Acceptance Criteria:**
  - **Given** slots span multiple labs/days, **when** I load `/institution/reports`, **then** I see capacity utilisation and attendance ratios with clear denominators and no individual student identifiers.

### `US-UNI-06` — View Suppressed Aggregate Reports & Async Exports
- **Story:** As a university programme lead, I want to generate aggregate outcome reports and download exports where small groups are automatically suppressed, so that reporting protects individual students from indirect re-identification.
- **Mapped `FR`s / Screen:** `FR-049`, `FR-051` | `SCR-UNI-04`
- **Acceptance Criteria:**
  - **Given** a filtered faculty/cohort bucket has fewer than `k` students, **when** I view the chart or request an async CSV/PDF export, **then** the server suppresses the exact count identically in both UI and exported file.
  - **Given** my role is revoked before downloading an async export, **when** I click the signed download link, **then** the server returns HTTP `403`.

### `US-UNI-07` — Access Student-Level Support View Only With Role, MFA & Purpose
- **Story:** As an explicitly authorised campus medical or counselling lead, I want to unlock a specific student-level support record only after declaring a valid purpose under MFA protection, so that I can offer confidential welfare support while maintaining complete auditability.
- **Mapped `FR`s / Screen:** `FR-002`, `FR-050`, `FR-052` | `SCR-UNI-06`
- **Acceptance Criteria:**
  - **Given** I hold a general `university_admin` role, **when** I navigate to `/institution/student-access` or call its API, **then** access is denied with HTTP `403`.
  - **Given** I hold the explicit authorised role with active MFA, **when** I enter a mandatory purpose of access, **then** a short expiring view unlocks and writes an immutable audit event capturing my ID, timestamp, record ref, and stated purpose.

### `US-UNI-08` — Review Approved Finance Summary & Manage Tenant Admins
- **Story:** As a university bursar/admin, I want to review approved fee-allocation and waiver summaries and manage delegated institutional user seats, so that governance and bursary oversight remain transparent and separated by duty.
- **Mapped `FR`s / Screen:** `FR-009`, `FR-040`, `FR-048` | `SCR-UNI-05`, `SCR-UNI-08`
- **Acceptance Criteria:**
  - **Given** I open `/institution/finance`, **when** viewing a period summary, **then** I see paid counts, waivers issued, gross collected, and institution allocation payable/settled—strictly outcome-neutral and free of internal AP Care margins unless contracted.
  - **Given** a general admin attempts to self-grant the student-level clinical role inside `/institution/settings`, **then** the server blocks the request.

---

## 4. AP Care Operations Console Stories (`US-OPS-01` – `US-OPS-10`)

### `US-OPS-01` — Monitor Platform Operations & Queue Health Overview
- **Story:** As an AP Care operations specialist, I want a consolidated operational overview of active tenants, onboarding status, exception counts, and SLA queues without viewing raw clinical results, so that I can triage bottlenecks safely.
- **Mapped `FR`s / Screen:** `FR-048`, `NFR-016` | `SCR-OPS-01`
- **Acceptance Criteria:**
  - **Given** I open `/ops`, **when** the bootstrap payload renders, **then** I see tenant status counts, pending approvals, exception backlog, and queue freshness timestamps—with zero clinical result values exposed.

### `US-OPS-02` — Onboard & Configure Institution Tenants
- **Story:** As an operations specialist, I want to create and configure new tertiary institution tenants (including suppression floor, timezone, and admin invites), so that each institution launches inside an isolated environment.
- **Mapped `FR`s / Screen:** `FR-006`, `FR-007`, `FR-008` | `SCR-OPS-02`
- **Acceptance Criteria:**
  - **Given** I submit valid tenant onboarding fields, **when** saved, **then** an immutable `tenant_id` is provisioned with RLS boundary checks active and an audit event written.

### `US-OPS-03` — Onboard Labs, Verify Credentials & Assign Programmes
- **Story:** As an operations specialist, I want to register independent partner laboratories, attach verification evidence, and explicitly assign them to approved institution programmes, so that clinical accountability stays verified and properly routed.
- **Mapped `FR`s / Screen:** `FR-020`, `FR-021`, `FR-023` | `SCR-OPS-03`
- **Acceptance Criteria:**
  - **Given** a partner lab has unverified or expired mandatory credentials, **when** I attempt to assign it to a live programme, **then** the server rejects the assignment until QA completes verification.

### `US-OPS-04` — Draft & Publish Configurable Programmes
- **Story:** As an operations specialist, I want to assemble programme versions (cohorts, panels, confirmatory pathways, notice version, fee schedule link) and route them for institutional approval, so that contract terms are enforced programmatically.
- **Mapped `FR`s / Screen:** `FR-010`, `FR-011`, `FR-012`, `FR-013` | `SCR-OPS-04`
- **Acceptance Criteria:**
  - **Given** I omit a confirmatory pathway on a drug-screening draft, **when** I try to submit for `institution_approval`, **then** the server returns a validation error listing missing prerequisites.

### `US-OPS-05` — Oversee Cross-Lab Capacity & Scheduling Windows
- **Story:** As an operations specialist, I want to monitor slot utilisation, configure blackout dates, and adjust capacity caps with partner labs, so that peak matriculation demand distributes smoothly.
- **Mapped `FR`s / Screen:** `FR-024`, `FR-026` | `SCR-OPS-05`
- **Acceptance Criteria:**
  - **Given** I attempt to reduce a slot's capacity below its current `booked_count`, **then** the server rejects the edit and prompts explicit affected-booking rescheduling.

### `US-OPS-06` — Resolve Stuck-Workflow Exceptions Safely
- **Story:** As an operations specialist, I want a dedicated exception queue showing stalled webhooks, delayed confirmatory referrals, unmatched roster claims, and custody gaps using non-clinical metadata, so that issues recover within SLA.
- **Mapped `FR`s / Screen:** `FR-032`, `FR-033`, `FR-042`, `FR-053` | `SCR-OPS-05`, `SCR-OPS-07`
- **Acceptance Criteria:**
  - **Given** a confirmatory referral breaches its SLA threshold or a PSP webhook fails verification, **when** I open `/ops/scheduling` or `/ops/integrations`, **then** the item surfaces with `correlation_id`, stage, age, and safe action controls—without exposing screening outcome values.

### `US-OPS-07` — Configure Contract-Specific Fee Schedules
- **Story:** As an AP Care finance officer, I want to create versioned, effective-dated fee schedules itemising gross fee, tax, gateway fee rule, lab payable, AP Care fee, and institution allocation in kobo, so that every institution contract runs accurately without hardcoded defaults or outcome-linked pricing.
- **Mapped `FR`s / Screen:** `FR-040` | `SCR-OPS-04`
- **Acceptance Criteria:**
  - **Given** percentage split inputs do not sum to exact `10,000 bps` (100%), **when** I save a schedule, **then** the server rejects it.
  - **Given** any attempt to link a fee component to positive/negative test outcomes, **then** the schema provides zero outcome fields and rejects unexpected payload keys.

### `US-OPS-08` — Reconcile Immutable Balanced Ledger & Discrepancies
- **Story:** As an AP Care finance officer, I want to inspect immutable double-entry ledger journals and match PSP settlement statements against internal entries, so that every kobo reconciles cleanly across partners.
- **Mapped `FR`s / Screen:** `FR-043`, `FR-044` | `SCR-OPS-06`
- **Acceptance Criteria:**
  - **Given** a PSP settlement batch is imported, **when** matching executes, **then** exact matches confirm automatically and any amount/reference variance enters the discrepancy exception queue—with zero edit/delete actions on posted journals.

### `US-OPS-09` — Execute Dual-Controlled Partial & Full Refunds
- **Story:** As an AP Care finance officer (Maker or Checker), I want to initiate and dual-approve partial or full refunds that automatically unwind each party's ledger split proportionally, so that refunds remain fair, accurate, and audit-ready.
- **Mapped `FR`s / Screen:** `FR-044` | `SCR-OPS-06`
- **Acceptance Criteria:**
  - **Given** I created a refund request above the dual-control threshold, **when** I attempt to approve my own request, **then** the server returns HTTP `403`.
  - **Given** a distinct Finance Checker approves, **when** the PSP confirms refund, **then** balanced compensating reversal entries post atomically and the student is notified.

### `US-OPS-10` — Monitor Delivery/DLQ Health & Request Break-Glass Access
- **Story:** As an operations lead handling an urgent escalated case, I want to monitor email/SMS retry queues and submit an auditable Break-Glass request if exceptional clinical record review is genuinely required, so that internal staff never hold blanket clinical access.
- **Mapped `FR`s / Screen:** `FR-046`, `FR-055` | `SCR-OPS-07`, `SCR-OPS-08`
- **Acceptance Criteria:**
  - **Given** an SMS/email fails repeatedly, **when** I open `/ops/integrations`, **then** it appears in the DLQ view with redacted recipient info and safe retry action.
  - **Given** I submit a Break-Glass request, **when** a separate approver approves it, **then** time-limited access grants with a short TTL, immediate QA alert fires, and auto-expiry revokes access promptly.

---

## 5. Quality & Audit Workspace Stories (`US-QA-01` – `US-QA-07`)

### `US-QA-01` — Review Quality & Compliance Overview
- **Story:** As a QA & compliance auditor, I want a read-only quality oversight dashboard highlighting expiring lab credentials, rejection trends, open CAPAs, and recent break-glass events, so that I focus audit effort on highest-risk signals.
- **Mapped `FR`s / Screen:** `FR-048`, `FR-054` | `SCR-QA-01`
- **Acceptance Criteria:**
  - **Given** I sign in with MFA to `/qa`, **then** I see live counts with `last_updated_at` timestamps and zero mutating controls over financial settlements or clinical results.

### `US-QA-02` — Verify Partner Lab Licence & Credential Evidence
- **Story:** As a QA auditor, I want to inspect uploaded MLSCN/facility/practitioner credential files stored privately and record verification decisions with expiry dates, so that only qualified partners operate on AP Care.
- **Mapped `FR`s / Screen:** `FR-021`, `FR-022` | `SCR-QA-04`
- **Acceptance Criteria:**
  - **Given** a lab uploads a renewed licence PDF, **when** I open it via an expiring signed view link and approve with expiry date, **then** the verification status, actor ID, and timestamp persist immutably and lift expiry warnings.

### `US-QA-03` — Monitor QC/EQA Submissions & Turnaround Performance
- **Story:** As a QA auditor, I want to review partner lab QC/EQA submissions and primary/confirmatory turnaround SLA metrics (strictly outcome-neutral), so that labs maintain consistent analytical quality.
- **Mapped `FR`s / Screen:** `FR-022`, `FR-054` | `SCR-QA-04`
- **Acceptance Criteria:**
  - **Given** I inspect `/qa/labs`, **then** metrics display denominators, SLA thresholds, and turnaround distributions—and explicitly omit positive-test-rate targets.

### `US-QA-04` — Analyse Rejected Specimens & Custody Exceptions
- **Story:** As a QA auditor, I want to analyse rejected-specimen counts grouped by partner lab, location, and structured reason code, so that systemic collection or transport problems are fixed quickly.
- **Mapped `FR`s / Screen:** `FR-031`, `FR-032` | `SCR-QA-02`, `SCR-QA-06`
- **Acceptance Criteria:**
  - **Given** specimen rejections occur across a lab location, **when** I filter `/qa/result-audit` by date window and reason code, **then** I see grouped counts and can escalate a recurring pattern into a CAPA record.

### `US-QA-05` — Manage Quality Incidents & CAPA Lifecycle
- **Story:** As a QA auditor, I want to log quality, custody, or privacy incidents, assign Corrective and Preventive Actions (CAPAs) with owners and due dates, and require evidence prior to closure, so that root causes are genuinely remediated.
- **Mapped `FR`s / Screen:** `FR-054` | `SCR-QA-06`
- **Acceptance Criteria:**
  - **Given** an incident CAPA is open, **when** an owner tries to close it without attaching closure evidence/note, **then** the server rejects the transition.
  - **Given** a CAPA passes its due date, **then** it displays an *Overdue* status chip on `SCR-QA-01` and `SCR-QA-06`.

### `US-QA-06` — Search Tamper-Evident Audit Log & Review Break-Glass Events
- **Story:** As a compliance auditor, I want to search append-only audit logs by tenant, actor, action, date range, and correlation ID—and review every break-glass access event—so that I can prove accountability during institutional or regulatory audits.
- **Mapped `FR`s / Screen:** `FR-052`, `FR-055` | `SCR-QA-03`
- **Acceptance Criteria:**
  - **Given** I search by a `correlation_id`, **when** results load with cursor pagination, **then** I see the ordered chain of events (actor, role, prior/new state, policy version, timestamp) with **no** edit/delete actions and **no** raw secrets or result payloads exposed.

### `US-QA-07` — Generate Permission-Checked Compliance Exports & Policy Checks
- **Story:** As a compliance auditor, I want to run asynchronous, watermarked compliance evidence exports and track pre-pilot readiness checks, so that external auditors receive verified snapshots without uncontrolled file sharing.
- **Mapped `FR`s / Screen:** `FR-051`, `FR-052` | `SCR-QA-05`, `SCR-QA-07`
- **Acceptance Criteria:**
  - **Given** I request an audit summary export, **when** the async worker completes it, **then** I receive an expiring signed download link, my download is logged immutably, and synthetic/non-prod exports carry a clear `SYNTHETIC` watermark.

---

## 6. Traceability Check

- **Stories by Workspace:** `STU` (10) + `LAB` (10) + `UNI` (8) + `OPS` (10) + `QA` (7) = **45 total**.
- **FR Coverage:** All MVP `Must` and `Should` requirements (`FR-001`–`FR-055`, noting `Could` items `FR-014`, `FR-028`, `FR-047` are deferred past MVP story set) are covered directly by testable stories and acceptance criteria.
- **Screen Alignment:** Every screen ID `SCR-PUB-06`, `SCR-STU-01..10`, `SCR-LAB-01..09`, `SCR-UNI-01..08`, `SCR-OPS-01..10`, `SCR-QA-01..07` is exercised.
