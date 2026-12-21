# Ally Care — Backend Architecture (Modular Monolith)

| Field | Value |
|---|---|
| **Document ID** | `ARC-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Backend & Architecture Lead |
| **Source References** | `SRC-001` (Sections 1, 3, 5–9, 11, 13–14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`ARCHITECTURE_DECISION_RECORDS.md`](ARCHITECTURE_DECISION_RECORDS.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/WORKFLOW_SPECIFICATIONS.md`](../04-user-experience/WORKFLOW_SPECIFICATIONS.md) |

> **Conceptual Specification Only:** Module trees and interface outlines illustrate target NestJS (Fastify) structure. **Zero `.ts`/`.js`/`.sql` files are authored in this phase.**

---

## 1. Modular Monolith Structure & Clean Layers (`ADR-001`, `ADR-003`)

All backend HTTP endpoints and background workers compile from one TypeScript codebase organised into **shared kernel / infrastructure** + **exactly 12 isolated domain modules (`M01`–`M12`)**:

```text
apps/api/src/
├── main.ts                          # Fastify bootstrap, Helmet/CSP, OpenAPI, graceful shutdown
├── worker.ts                        # Separate BullMQ worker entrypoint (no HTTP listener)
├── shared/                          # Cross-cutting infrastructure (NO domain business logic!)
│   ├── config/                      # Typed env validation + feature flags (unapproved = false)
│   ├── database/                    # Drizzle/PG pool, TxRunner + RLS SET LOCAL helper, outbox table
│   ├── cache-queue/                 # Redis client, scoped cache helper, BullMQ queue registry
│   ├── security/                    # AuthN guard, MFA guard, RBAC/ABAC policy engine, idempotency
│   ├── observability/               # Pino redacted logger, OTel tracer, correlation ID CLS, Sentry
│   ├── adapters/                    # Ports & feature-flagged adapters (PSP, Email, SMS, S3, ClamAV)
│   └── errors/                      # DomainError hierarchy + uniform HTTP Problem/Error mapper
└── modules/
    ├── m01-identity/                # Identity & Membership
    ├── m02-tenant/                  # Tenant & Institution
    ├── m03-programme/               # Programme Management
    ├── m04-onboarding/              # Student Onboarding
    ├── m05-provider/                # Provider Network
    ├── m06-scheduling/              # Scheduling
    ├── m07-screening/               # Screening Coordination
    ├── m08-results/                 # Results (Immutable)
    ├── m09-finance/                 # Finance & Double-Entry Ledger
    ├── m10-communications/          # Communications (Privacy-Safe)
    ├── m11-dashboards/              # Dashboards & Reports (k-Suppressed)
    └── m12-quality-audit/           # Quality, Support & Audit
```

### Internal Structure of Every Domain Module
Each module follows an identical 4-layer clean internal layout:
- `api/` — Controllers, route guards, DTO schemas, OpenAPI decorators *(zero SQL, zero multi-step business logic)*.
- `application/` — Use-case command/query handlers, transaction boundaries, outbox + audit emission, **public facade service** (`*.facade.ts` — the *only* file other modules may import!).
- `domain/` — Pure entities, value objects, state-machine transition matrices, invariant checks *(zero NestJS/DB/Redis imports — 100% unit-testable per `NFR-020`)*.
- `infrastructure/` — Module-private PostgreSQL repositories, read queries, cache adapters *(never imported by another module)*.

---

## 2. Exact Mapping of All 12 Domain Modules (`M01`–`M12`)

| Code | Domain Module | Owned Core Aggregates / Tables (Conceptual) | Key `FR` Coverage | Critical Server-Side Invariants |
|---|---|---|---|---|
| `M01` | **Identity & Membership** | `users`, `credentials`, `sessions`, `refresh_tokens`, `mfa_factors`, `recovery_codes`, `memberships`, `invites` | `FR-001`–`FR-005` | Argon2id hashes; mandatory MFA for privileged roles; refresh-token reuse revokes family; active context verified server-side. |
| `M02` | **Tenant & Institution** | `tenants`, `campuses`, `faculties`, `departments`, `academic_sessions`, `cohorts`, `tenant_configs`, `tenant_admin_delegations` | `FR-006`–`FR-009` | Immutable `tenant_id`; suppression floor `k` cannot drop below platform minimum; self-granting elevated roles blocked. |
| `M03` | **Programme Management** | `programmes`, `programme_versions`, `programme_panels`, `programme_policies`, `notice_versions` | `FR-010`–`FR-014` | Published versions immutable (`v+1` required for edits); drug-screening cannot publish without verified primary lab + confirmatory pathway. |
| `M04` | **Student Onboarding** | `roster_import_batches`, `cohort_records`, `student_profiles`, `eligibility_evaluations`, `authorisation_records` | `FR-015`–`FR-019` | CSV formula injection stripped; mismatch hides other students; versioned consent/authorisation never overwritten; required before payment/booking. |
| `M05` | **Provider Network** | `providers`, `provider_locations`, `provider_credentials`, `practitioner_credentials`, `qc_eqa_evidence`, `provider_assignments` | `FR-020`–`FR-023` | Separate entity from Ally Care; expired/suspended mandatory credential blocks assignment & result authorisation (`FR-022`). |
| `M06` | **Scheduling** | `slot_templates`, `slots`, `appointments`, `appointment_events`, `waitlist_entries` | `FR-024`–`FR-028` | `booked_count <= capacity` DB check + `FOR UPDATE` row lock (`NFR-010`); reschedule frees old + locks new atomically. |
| `M07` | **Screening Coordination** | `screening_orders`, `specimens`, `chain_of_custody_events`, `confirmatory_referrals` | `FR-029`–`FR-033` | Order pins `programme_version_id`; pseudonymised non-PII `specimen_code`; append-only custody events; auto-referral on `presumptive_positive`. |
| `M08` | **Results** | `result_entries`, `result_versions`, `result_authorisations`, `result_releases`, `correction_requests` | `FR-034`–`FR-039` | Strict enum (`negative`, `presumptive_positive`, `invalid`, `inconclusive`); dual-control MLS separates entry vs authoriser; **DB forbids UPDATE/DELETE**; **zero adverse-action hooks**. |
| `M09` | **Finance** | `fee_schedules`, `fee_schedule_versions`, `invoices`, `waivers`, `payment_attempts`, `psp_webhook_events`, `ledger_journals`, `ledger_lines`, `reconciliation_batches`, `refund_requests` | `FR-040`–`FR-044` | `BIGINT` kobo integer minor units; splits sum to `10,000 bps`; zero outcome-linked pricing; zero hardcoded AE-FUNAI `₦30,000`/`30-70`; `SUM(dr)=SUM(cr)`; dual-control refunds. |
| `M10` | **Communications** | `notification_templates`, `notification_jobs`, `delivery_attempts`, `user_notification_prefs`, `announcements` | `FR-045`–`FR-047` | Privacy-safe templates only (zero result values/analytes/tokens in email/SMS/push); mandatory security/legal notices non-opt-outable. |
| `M11` | **Dashboards & Reports** | `dashboard_summary_*` read models, `export_jobs`, `export_artifacts` | `FR-048`–`FR-051` | Default aggregate + server-side `k`-suppression (plus complementary suppression); `SCR-UNI-06` gated by role + MFA + purpose + audit; exports re-check permissions on download. |
| `M12` | **Quality, Support & Audit** | `audit_logs` (append-only), `support_tickets`, `dispute_appeals`, `quality_incidents`, `capa_items`, `break_glass_requests` | `FR-052`–`FR-055` | App DB role cannot `UPDATE`/`DELETE` `audit_logs`; break-glass prohibits self-approval, expires at TTL, alerts QA immediately. |

---

## 3. Explicit Module Dependency Rules (Zero Circular Imports)

To preserve modular-monolith cleanliness and future extraction optionality, ESLint dependency-cruiser rules in CI enforce a **strict Directed Acyclic Graph (DAG)** for synchronous facade calls:

```mermaid
flowchart TD
    M11["M11 Dashboards & Reports<br/>(Read-Only Facades / Views)"]
    M10["M10 Communications<br/>(Event Consumer Only)"]
    M08["M08 Results"]
    M07["M07 Screening Coordination"]
    M06["M06 Scheduling"]
    M09["M09 Finance"]
    M04["M04 Student Onboarding"]
    M03["M03 Programme Management"]
    M05["M05 Provider Network"]
    M02["M02 Tenant & Institution"]
    M01["M01 Identity & Membership"]
    M12["M12 Quality, Support & Audit<br/>(Append-Only Audit Sink)"]

    M11 --> M02
    M11 --> M03
    M11 --> M04
    M11 --> M06
    M11 --> M07
    M11 --> M08
    M11 --> M09
    M08 --> M07
    M08 --> M05
    M07 --> M06
    M07 --> M04
    M07 --> M03
    M07 --> M05
    M06 --> M05
    M06 --> M04
    M06 --> M09
    M09 --> M03
    M09 --> M04
    M04 --> M03
    M04 --> M02
    M03 --> M05
    M03 --> M02
    M05 --> M02
    M02 --> M01
    M01 -. "Audit Writes" .-> M12
    M08 -. "Audit + Outbox Events" .-> M12
    M09 -. "Audit + Outbox Events" .-> M12
```

**Hard Architectural Import Rules:**
1. **No Circular Dependencies:** Lower modules **never** import higher modules synchronously (e.g., `M09 Finance` **never** imports `M08 Results` — guaranteeing at the **compiler level** that pricing/fees can never inspect test outcomes!).
2. **Event-Driven Upward Decoupling:** When `M08 Results` authorises a `presumptive_positive`, it emits `result.presumptive_positive.authorised` into the transactional outbox; `M07` creates the confirmatory referral and `M10` dispatches a privacy-safe alert—zero brittle circular service imports.
3. **Private Repositories:** Module B **cannot** import `modules/m0X/infrastructure/*` or execute direct writes against tables owned by Module A.
4. **Domain Purity:** `modules/*/domain/*` files **cannot** import `@nestjs/*`, Drizzle/Prisma, Redis, HTTP clients, or `process.env`.

---

## 4. Server-Side State-Machine Enforcement (`UX-005`, `NFR-020`)

Every workflow entity (`Programme`, `StudentEligibility`, `Invoice`, `Appointment`, `ScreeningOrder`, `Specimen`, `ResultVersion`, `ConfirmatoryReferral`, `RefundRequest`, `Ticket`, `BreakGlassRequest`) implements a **declarative transition table** inside its `domain/` folder:

- Each transition specifies: `(fromState, action, toState, requiredRolePolicy, guardPredicates[], sideEffectEvent)`.
- Executing a transition runs inside **one PostgreSQL transaction** (`TxRunner`):
  1. Bind `SET LOCAL app.current_tenant_id`, `app.current_actor_id`, `app.current_provider_id`.
  2. Load row with version check / `FOR UPDATE` where contention-prone.
  3. Assert `(currentState, action)` is legal and all domain guards pass — else throw `ConflictError` (`HTTP 409`) or `UnprocessableEntityError` (`HTTP 422`).
  4. Persist new state + increment `version` column.
  5. Insert immutable `workflow_transitions` / `audit_logs` envelope (`prior_state`, `new_state`, `actor`, `role`, `timestamp_utc`, `source`, `reason_code`, `correlation_id`, `policy_version_id`).
  6. Insert `outbox_events` row atomically for async downstream work.

---

## 5. Transactional Outbox Pattern (`ADR-005`)

To prevent dual-write inconsistency (e.g., DB payment succeeds while Redis notification push fails):
- Domain command handlers **never** call `queue.add(...)` or third-party email/SMS/PSP APIs inside an open DB transaction.
- Instead, they insert a compact, **PII-minimised** event row into `outbox_events` (`event_id`, `event_type`, `aggregate_id`, `tenant_id`, `correlation_id`, `payload_json`, `status = 'pending'`, `occurred_at`) **in the exact same database transaction** as the domain state change.
- A lightweight Outbox Publisher worker polls pending rows with `SELECT ... FOR UPDATE SKIP LOCKED`, enqueues deterministic BullMQ jobs keyed by `jobId = event_id`, and marks rows `published`.
- **Zero Clinical Payloads in Outbox:** Store entity UUID references, not raw analyte results or student names—consumers fetch scoped data just-in-time under verified authority.

---

## 6. Idempotency Middleware (`FR-025`, `FR-041`, `FR-042`)

Mutating endpoints sensitive to retries/double-clicks (`POST /payments/checkout`, `POST /appointments`, `POST /refunds`, `POST /results/:id/authorise`) require an **`Idempotency-Key`** HTTP header (UUIDv4, 16–128 chars):

1. Server stores `(tenant_id, actor_id, method, route, idempotency_key, request_hash)` in `idempotency_keys` table (24–72h retention) or Redis-backed lock + DB authoritative row.
2. **Same key + same request hash + completed:** Returns the exact original status code and response body safely without re-executing mutations.
3. **Same key + same request hash + still in progress:** Returns `HTTP 409 IDEMPOTENCY_IN_PROGRESS` (`Retry-After: 1`).
4. **Same key + different request payload hash:** Rejects with `HTTP 422 IDEMPOTENCY_PAYLOAD_MISMATCH`.
5. **External PSP Webhooks:** Deduplicated permanently in `psp_webhook_events` via `UNIQUE(provider_code, provider_event_id)` (`NFR-011`).

---

## 7. Non-Punitive Clinical Guardrail Verification

Backend code reviews and automated unit tests explicitly assert:
- **Zero** outbound event listeners, webhooks, or API responses linking `M08 Results` to institutional expulsion, admission-denial, transcript-hold, or clearance-revoke actions.
- **Zero** imports between `M09 Finance` and `M08 Results`.
- **Zero** hardcoded historic pricing constants (`30000`, `3000000` kobo, `0.30`, `0.70`, `AE-FUNAI`) anywhere in source or seed defaults (`DEC-004`).
