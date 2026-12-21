# Ally Care — Workflow Specifications & State Machines

| Field | Value |
|---|---|
| **Document ID** | `UX-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product, Architecture & UX Leads |
| **Source References** | `SRC-001` (Sections 3, 6, 8–9, 11–12, 14, 16) |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`USER_JOURNEYS.md`](USER_JOURNEYS.md), [`INFORMATION_ARCHITECTURE.md`](INFORMATION_ARCHITECTURE.md) |

> **Clinical Review Caveat (`SRC-001` §8):** These workflow state machines are engineering and UX baseline specifications for **review by qualified Nigerian clinical, laboratory-governance, and legal advisers**—not a substitute for formally approved Standard Operating Procedures (SOPs).

---

## 1. Universal Transition Audit Envelope (`SRC-001` §8)

Every state-changing transition across all workflows below is executed **strictly server-side** inside a database transaction and writes an append-only transition/audit record capturing:

| Field | Type / Rule | Purpose |
|---|---|---|
| `transition_id` | Opaque UUID/ULID | Unique immutable event identifier |
| `tenant_id` | Immutable institution tenant ref | Enforces multi-tenant audit boundary |
| `entity_type` / `entity_id` | Domain entity & opaque ID | Exact record changed (no PII) |
| `prior_state` → `new_state` | Strict enum pair | Verified against allowed server-side transition matrix |
| `actor_id` / `actor_role` | Authenticated user & active role (or `SYSTEM_WEBHOOK`) | Accountability |
| `timestamp_utc` | ISO-8601 UTC (`Z`) | Unambiguous ordering (displayed in `Africa/Lagos` WAT) |
| `source` | `web_portal`, `ops_console`, `psp_webhook`, `worker_job`, `api` | Provenance |
| `reason_code` / `note` | Required for overrides, rejections, refunds, corrections, disputes | Fairness & governance (redacted of unnecessary PII) |
| `correlation_id` | Request/job/webhook trace ID | End-to-end distributed observability |
| `policy_version_id` | Pinned `programme_version_id` / `notice_version_id` / `fee_schedule_version_id` | Reproducibility of rules active at transition time |

Invalid transitions **MUST** be rejected server-side with structured HTTP `409 Conflict` / `422 Unprocessable Entity` and leave domain state unchanged.

---

## 2. Full 9-Stage Critical Screening Lifecycle State Machine (`SRC-001` §8)

Matches all 9 stages specified in `SRC-001` Section 8 verbatim, spanning programme approval through released/closed/disputed/corrected outcomes:

```mermaid
stateDiagram-v2
    direction TB

    state "Stage 1: Programme Setup" as S1 {
        [*] --> drafted
        drafted --> institution_approval : submit_for_approval
        institution_approval --> approved_published : institution_approve
        institution_approval --> drafted : request_changes
        approved_published --> paused : pause_programme
        paused --> approved_published : resume_programme
        approved_published --> closed : close_programme
    }

    state "Stage 2: Student Onboarding & Authorisation" as S2 {
        student_invited --> registration : student_registers
        registration --> eligibility_verified : cohort_match_and_verify
        registration --> exception_review : mismatch_or_edge_case
        exception_review --> eligibility_verified : manual_override_with_reason
        eligibility_verified --> authorisation_recorded : notice_consent_captured
    }

    state "Stage 3: Payment Verification" as S3 {
        payment_pending --> verified_payment : signed_webhook_or_s2s_ok
        payment_pending --> payment_failed : gateway_decline_or_timeout
        payment_failed --> payment_pending : retry_with_new_idempotency
        verified_payment --> refund_workflow : approved_refund_request
    }

    state "Stage 4: Appointment Scheduling" as S4 {
        appointment_pending --> booked : atomic_slot_reserve
        booked --> rescheduled : change_before_cutoff
        rescheduled --> booked : new_slot_locked
        booked --> cancelled : cancel_release_slot
        booked --> attended : lab_checkin_verified
        booked --> no_show : window_expired
        no_show --> appointment_pending : prompt_rebook
    }

    state "Stage 5: Specimen Collection" as S5 {
        collection_pending --> specimen_collected : id_check_and_pseudonym_id
        collection_pending --> rejected_recollection : reject_with_reason_code
        specimen_collected --> rejected_recollection : lab_integrity_rejection
        rejected_recollection --> appointment_pending : schedule_recollection
    }

    state "Stage 6: Lab Processing" as S6 {
        laboratory_processing --> result_pending_authorisation : draft_result_entered
    }

    state "Stage 7: Preliminary Authorised Outcome" as S7 {
        result_pending_authorisation --> outcome_negative : mls_authorise
        result_pending_authorisation --> outcome_presumptive_positive : mls_authorise
        result_pending_authorisation --> outcome_invalid : mls_authorise
        result_pending_authorisation --> outcome_inconclusive : mls_authorise
        outcome_invalid --> appointment_pending : recollection_required
    }

    state "Stage 8: Confirmatory Pathway" as S8 {
        outcome_presumptive_positive --> confirmatory_required : auto_policy_route
        outcome_inconclusive --> confirmatory_required : policy_flag_if_applicable
        confirmatory_required --> referred_in_progress : referral_lab_assigned
        referred_in_progress --> confirmatory_authorised : ref_lab_mls_authorise
    }

    state "Stage 9: Release & Post-Release" as S9 {
        outcome_negative --> released_scoped : policy_recipient_release
        confirmatory_authorised --> released_scoped : policy_recipient_release
        released_scoped --> record_closed : retention_window_ack
        released_scoped --> disputed : student_appeal_opened
        disputed --> corrected : mls_immutable_amendment
        released_scoped --> corrected : mls_immutable_amendment
        corrected --> released_scoped : re_notify_permitted_recipients
        disputed --> record_closed : appeal_resolved
    }

    S1 --> S2 : programme_live
    S2 --> S3 : waiver_or_invoice
    S3 --> S4 : paid_or_waived
    S4 --> S5 : student_attended
    S5 --> S6 : custody_accepted
    S6 --> S7 : entry_submitted
    S7 --> S8 : presumptive_or_inconclusive
    S7 --> S9 : negative_final
    S8 --> S9 : confirmed_result_final
```

> **Invariant Note:** Stage 9 emits **zero** automated disciplinary, expulsion, admission-denial, or clearance-blocking events. Transition audit metadata (actor, timestamp, source, reason, prior/new state, tenant, correlation ID, policy version) applies to every arrow above.

---

## 3. Programme Lifecycle Workflow (`FR-010` – `FR-013`)

```mermaid
flowchart TD
    D["drafted<br/>(Ops or Uni drafts rules, panel, notice, fee schedule link)"]
    CHK{"Ready Check:<br/>Verified Primary Lab +<br/>Confirmatory Pathway +<br/>Notice Version + Fee Schedule?"}
    IA["institution_approval<br/>(Assigned University Approver reviews)"]
    AP["approved_published<br/>(Immutable policy snapshot locked;<br/>student onboarding & booking open)"]
    PA["paused<br/>(Temporarily halts new bookings;<br/>existing orders continue safely)"]
    CL["closed<br/>(Read-only archive; audit & results<br/>accessible per retention policy)"]
    NV["Create New Draft Version<br/>(v+1; v stays pinned to existing orders)"]

    D --> CHK
    CHK -- "Missing prerequisite" --> D
    CHK -- "Complete" --> IA
    IA -- "Request changes + reason" --> D
    IA -- "Approved + signed actor logged" --> AP
    AP -- "Pause + reason" --> PA
    PA -- "Resume" --> AP
    AP -- "End window / close" --> CL
    PA -- "Close permanently" --> CL
    AP -. "Policy update needed" .-> NV
    NV --> D
```

---

## 4. Payment, Verification & Immutable Double-Entry Ledger Flow (`FR-040` – `FR-044`)

```mermaid
sequenceDiagram
    autonumber
    actor S as Student (STU)
    participant API as Ally Care API
    participant DB as PostgreSQL Ledger
    participant PSP as Licensed Nigerian PSP
    participant W as Async Worker / Recon

    S->>API: Initiate Checkout (Idempotency-Key)
    API->>DB: Lock invoice to FeeScheduleVersion (server-calculated kobo)
    API->>PSP: Create Hosted Checkout Session (amount, ref, metadata — NO card data)
    PSP-->>API: Checkout Redirect URL
    API-->>S: Redirect to PSP Hosted Page
    S->>PSP: Completes Payment on PSP
    PSP-->>S: Browser Redirect Return ("Verifying payment...")
    Note over S,API: Browser redirect is NEVER proof of payment!

    par Signed Webhook Path
        PSP->>API: POST Webhook (HMAC Signature + Event ID + Ref)
        API->>API: Verify HMAC Signature & Replay Window
        API->>DB: Check Idempotency / Event ID (skip if duplicate)
        API->>DB: Atomic Tx: Mark Paid + Post Balanced Journal (Dr = Cr)
        Note over DB: Separate entries: Gross, Tax, Gateway Fee,<br/>Lab Payable, Ally Care Fee, Institution Allocation
        API-->>PSP: HTTP 200 OK
    and Fallback Server-to-Server Verify Path
        W->>PSP: Query Transaction Status (if webhook delayed)
        PSP-->>W: Verified Settlement Status
        W->>DB: Same Idempotent Atomic Posting Guard
    end

    DB-->>W: Transactional Outbox -> Notify Student (Privacy-Safe)
    S->>API: Poll / Refresh Status
    API-->>S: Verified Paid + Receipt Ready -> Booking Unlocked

    opt Partial / Full Refund Flow
        Note over API,DB: Finance Maker initiates -> Distinct Finance Checker approves<br/>-> Balanced compensating reversal entries unwind splits proportionally
        API->>PSP: Execute Refund API (Idempotency-Key)
        PSP-->>API: Refund Confirmed
        API->>DB: Post Immutable Reversal Journal (linked to original journal_id)
    end
```

---

## 5. Appointment Concurrency & Final-Slot Reservation Flow (`FR-025`, `NFR-010`)

```mermaid
sequenceDiagram
    autonumber
    actor A as Student A
    actor B as Student B
    participant API as Ally Care API
    participant DB as PostgreSQL (Tx + Row Lock)

    Note over DB: Slot X: capacity = 1, booked_count = 0

    par Simultaneous Booking Attempts
        A->>API: POST /appointments (Slot X, Idempotency-Key-A)
        B->>API: POST /appointments (Slot X, Idempotency-Key-B)
    end

    API->>DB: BEGIN Tx A -> SELECT Slot X FOR UPDATE
    Note over DB: Tx A acquires row lock; Tx B waits briefly
    DB-->>API: Slot X available (0 < 1)
    API->>DB: CHECK authorisation=recorded & payment=verified/waived
    API->>DB: INSERT Appointment A; UPDATE booked_count = 1
    API->>DB: COMMIT Tx A (CHECK constraint: booked_count <= capacity)
    API-->>A: HTTP 201 Created + Digital Appointment Pass

    DB-->>API: Tx B lock released -> reads booked_count = 1
    API->>DB: ROLLBACK Tx B (1 < 1 is FALSE)
    API-->>B: HTTP 409 Conflict ("Slot just filled — pick another slot")
```

---

## 6. Presumptive Positive → Confirmatory Referral → Final Release Flow (`FR-033` – `FR-039`)

```mermaid
flowchart TD
    PRE["Primary Screening Entry<br/>(Assigned Lab Technician)"]
    AUT{"Credentialed MLS Authorisation<br/>(Distinct user if Dual-Control)"}
    NEG["Authorised: negative"]
    INV["Authorised: invalid<br/>(Specimen/Run issue)"]
    PP["Authorised: presumptive positive<br/>(NOT a definitive diagnosis!)"]
    INC["Authorised: inconclusive"]

    REC["Trigger Recollection Workflow<br/>(No punitive status; private prompt)"]
    REF["Auto-Create Confirmatory Referral Order<br/>(Linked to approved GC-MS / LC-MS/MS Lab)"]
    CUST["Chain-of-Custody Handoff Logged<br/>(Pseudonymised Specimen ID)"]
    CONF["Confirmatory Result Entered & Authorised<br/>(Referral Lab Credentialed MLS)"]
    REL["Policy-Scoped Final Release<br/>(Student first; other recipients ONLY if<br/>permitted by approved policy & lawful basis)"]
    SUP["Optional Voluntary Support / Counselling Info<br/>(Human-led, non-punitive)"]

    NOAUTO["NO AUTOMATED ADVERSE ACTION<br/>Zero expulsion | Zero admission denial<br/>Zero automatic clearance block | Zero outcome-linked fee"]

    PRE --> AUT
    AUT --> NEG
    AUT --> INV
    AUT --> PP
    AUT --> INC

    NEG --> REL
    INV --> REC
    PP --> REF
    INC --> REF
    REF --> CUST --> CONF --> REL
    REL --> SUP
    REL -. "Hard System Invariant" .-> NOAUTO
```

---

## 7. Result Correction / Amendment Immutable History Flow (`FR-038`)

```mermaid
flowchart LR
    V1["Version 1 (Authorised)<br/>Status: IMMUTABLE<br/>Value + MLS Actor + Timestamp"]
    REQ["Correction Request Initiated<br/>(Authorised MLS submits new value<br/>+ structured reason code + note)"]
    DC{"Dual-Control Rule<br/>Active?"}
    APPR["Second Credentialed MLS<br/>Approves Amendment"]
    V2["Version 2 (Amended — Active)<br/>Links parent_version = V1<br/>Preserves V1 payload untouched"]
    AUD["Append-Only Audit Event +<br/>Privacy-Safe Update Notice to<br/>Permitted Recipients"]

    V1 -. "DB forbids UPDATE / DELETE" .-> V1
    V1 --> REQ --> DC
    DC -- "Yes" --> APPR --> V2
    DC -- "No (Single authorised MLS)" --> V2
    V2 --> AUD
```

---

## 8. Multi-Tenant Server-Side Request Authorisation Gate (`FR-004`, `NFR-001`)

```mermaid
flowchart TD
    R["Incoming API Request<br/>(with Correlation ID)"]
    AUTH{"1. Valid Session / Token<br/>& Not Revoked?"}
    MFA{"2. Privileged Route?<br/>MFA Verified?"}
    CTX{"3. Active Membership Valid<br/>& Tenant Not Suspended?"}
    RBAC{"4. RBAC + ABAC Check:<br/>Role + Lab Assignment +<br/>Credential Currency + Purpose"}
    RLS["5. Bind PostgreSQL RLS Session<br/>(app.current_tenant_id) +<br/>Scoped Query Execution"]
    OUT{"6. Aggregate Uni Route?<br/>Apply Small-Group Suppression (k)"}
    AUD["7. Write Audit Log Event<br/>(if sensitive read/mutation/export)"]
    OK["Return Typed DTO Response"]
    DENY401["HTTP 401 Unauthorized<br/>(Generic message + log)"]
    DENY403["HTTP 403 Forbidden<br/>(No record-existence leak + audit)"]

    R --> AUTH
    AUTH -- "No" --> DENY401
    AUTH -- "Yes" --> MFA
    MFA -- "No" --> DENY403
    MFA -- "Yes" --> CTX
    CTX -- "No" --> DENY403
    CTX -- "Yes" --> RBAC
    RBAC -- "No" --> DENY403
    RBAC -- "Yes" --> RLS --> OUT --> AUD --> OK
```

---

## 9. Support, Incident & Dispute/Appeal Escalation Flow (`FR-053` – `FR-055`)

```mermaid
flowchart TD
    IN["Ticket / Dispute / Appeal Opened<br/>(Student, Lab, Uni, or System Alert)"]
    CLS{"Classify Category<br/>(No clinical values leaked to general queue)"}
    PAY["Payment / Booking Issue<br/>(SLA: Urgent &lt; 2h)"]
    LABE["Lab Exception / Specimen Issue<br/>(SLA: Operational review)"]
    APPEAL["Result Dispute / Clinical Appeal<br/>(Flagged confidential)"]
    SEC["Privacy / Security / Break-Glass Event<br/>(Immediate High-Priority Alert)"]

    OPS["Ally Care Ops Triage<br/>(Non-clinical metadata only)"]
    FIN["Finance Checker / Recon<br/>(Refund/adjustment if warranted)"]
    MLS["Assigned Lab Clinical Lead / MLS<br/>(Verifies custody, assay, correction need)"]
    QA["Quality & Audit Lead<br/>(CAPA / Incident / Legal Escalation)"]

    RES["Documented Resolution + Reason<br/>+ Immutable Audit Entry"]
    CLOSE["Notify Requester (Privacy-Safe)<br/>& Close Ticket"]

    IN --> CLS
    CLS --> PAY --> OPS --> FIN --> RES
    CLS --> LABE --> OPS --> MLS --> RES
    CLS --> APPEAL --> MLS
    APPEAL -. "Quality Oversight" .-> QA
    MLS --> RES
    CLS --> SEC --> QA --> RES
    RES --> CLOSE
```

---

## 10. Diagram Governance & Verification

Every diagram above corresponds directly to server-side invariants tested independently of the UI (`NFR-020`):
- **Stage 1–9 transitions:** Verified via domain unit tests & `TC-DOM` suites.
- **Payment webhook replay & balanced ledger:** Verified via `TC-FIN` concurrency/replay tests.
- **Final-slot booking contention:** Verified via `TC-PERF` / `NFR-010` race tests.
- **Tenant authorisation gate & suppression:** Verified via `TC-SEC` IDOR/cross-tenant tampering tests.
- **Non-punitive invariant:** Verified by asserting zero automated adverse-action triggers exist in any Stage 7–9 code path.
