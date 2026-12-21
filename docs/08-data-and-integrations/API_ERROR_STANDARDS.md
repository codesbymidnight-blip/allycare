# Ally Care — API Error Standards & Domain Error Registry

| Field | Value |
|---|---|
| **Document ID** | `DAT-005` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & Security Lead |
| **Source References** | `SRC-001` (Sections 3, 6, 8–9, 13–14, 16) |
| **Dependencies** | [`API_SPECIFICATION.md`](API_SPECIFICATION.md), [`../04-user-experience/WORKFLOW_SPECIFICATIONS.md`](../04-user-experience/WORKFLOW_SPECIFICATIONS.md) |

---

## 1. Standard Error Response Envelope

All `/api/v1` error responses (HTTP `4xx` / `5xx`) use a **single, deterministic, RFC 9457 (Problem Details)-inspired JSON envelope** with `Content-Type: application/problem+json` (or `application/json` per client contract; structure identical):

| Field | Type | Required | Description |
|---|---|---|---|
| `type` | `string` (URI) | Yes | Stable documentation reference URI (e.g., `https://docs.allycare.invalid/errors/ERR_SLOT_FULL` — replace host post-`DEC-001`). |
| `title` | `string` | Yes | Short, stable, non-sensitive summary suitable for logging/debugging. |
| `status` | `integer` | Yes | HTTP status code mirroring response header. |
| `code` | `string` | Yes | Canonical machine-readable Ally Care error code (`ERR_*`) for frontend handling. |
| `message` | `string` | Yes | Plain-English, user-safe message (**zero PHI, zero SQL, zero stack traces, zero secret hints**). |
| `correlationId` | `string` (UUID) | Yes | Matches `X-Correlation-Id` header so Support/QA can trace server logs securely. |
| `timestamp` | `string` (ISO-8601 UTC) | Yes | Exact UTC server occurrence time. |
| `retryable` | `boolean` | Yes | Explicit hint telling clients whether automated/manual retry with backoff may succeed. |
| `details` | `array<object>` | Optional | Structured field-level validation items (`{field, rule, message}` — never echoes sensitive input values like passwords or clinical notes!). |

### 1.1 Example Error Payload (Conceptual — Non-Sensitive)

```json
{
  "type": "https://docs.allycare.invalid/errors/ERR_SLOT_FULL",
  "title": "Appointment Slot Capacity Reached",
  "status": 409,
  "code": "ERR_SLOT_FULL",
  "message": "The selected appointment slot just filled up. Please choose another available time.",
  "correlationId": "01950b4c-8d12-7a3e-9c01-445566778899",
  "timestamp": "2026-12-21T14:32:10Z",
  "retryable": true,
  "details": [
    { "field": "slotId", "rule": "capacity_available", "message": "Remaining capacity is 0." }
  ]
}
```

---

## 2. HTTP Status Code Matrix

| HTTP Status | Meaning in Ally Care | `retryable` Default | Typical Trigger |
|---|---|---|---|
| `400 Bad Request` | Malformed JSON, invalid UUID/date format, missing required header (`Idempotency-Key`), or `limit > 100`. | `false` | Client payload bug |
| `401 Unauthorized` | Missing, expired, or revoked auth token; invalid login credentials; failed PSP webhook HMAC signature. | `false` *(refresh token first)* | Unauthenticated / spoofed request |
| `403 Forbidden` | Authenticated user lacks required RBAC/ABAC permission, MFA step-up, active credential, or purpose declaration (`FR-050`) **for an allowed-to-reveal action**. | `false` | Role/MFA/licence gate |
| `404 Not Found` | Resource does not exist **OR belongs to another tenant/unassigned lab** (anti-enumeration rule — see §3). | `false` | Missing or cross-tenant ID |
| `409 Conflict` | Race condition, optimistic-lock stale `version`, final-slot overbook attempt, duplicate idempotency-key body mismatch, or illegal state transition. | `true` *(after re-read)* | Concurrency / state conflict |
| `422 Unprocessable Entity` | Syntactically valid payload violating business/clinical/financial invariant (e.g., missing confirmatory pathway on publish, preliminary label violation, outcome-linked fee rule, unbalanced ledger, raw card field submitted). | `false` | Domain validation failure |
| `429 Too Many Requests` | Rate limit or brute-force lockout exceeded (`Retry-After` seconds header included). | `true` *(after `Retry-After`)* | Abuse / burst throttling |
| `500 Internal Server Error` | Unexpected server defect; generic message only + correlation ID (full redacted trace written server-side). | `true` *(once with backoff)* | Unhandled bug |
| `502 Bad Gateway` | Upstream dependency (PSP, SMS, email adapter) returned malformed/error response during synchronous call. | `true` *(idempotent ops only)* | External provider fault |
| `503 Service Unavailable` | Database unavailable, circuit breaker OPEN, or maintenance mode active (`Retry-After` hint included). | `true` | Transient outage / backpressure |

---

## 3. Anti-Enumeration & Cross-Tenant IDOR Rules (`404` vs `403`)

To prevent attackers from probing valid student IDs, screening order IDs, email addresses, or records inside another university tenant (`NFR-001`, `NFR-003`):

| Scenario | Required Status | Rationale |
|---|---|---|
| **Cross-tenant resource access** (Tenant A user requests `/api/v1/screening-orders/{tenantB_order_id}`) | **`404 Not Found`** (`ERR_RESOURCE_NOT_FOUND`) | Identical response whether `{id}` exists in Tenant B or does not exist at all — leaks **zero** existence oracle. Security audit event logged silently server-side (`CROSS_TENANT_ACCESS_ATTEMPT`). |
| **Unassigned partner lab probing another lab's order/specimen** | **`404 Not Found`** (`ERR_RESOURCE_NOT_FOUND`) | Prevents labs from enumerating competing labs' caseloads or student counts. |
| **Authenticated student probing another student's order/result/invoice** | **`404 Not Found`** (`ERR_RESOURCE_NOT_FOUND`) | Zero peer enumeration inside the same institution. |
| **Authenticated user calling a role-restricted route** (e.g., `UNI_ADMIN` calling `/api/v1/university/students/{id}/clinical-view` or `STU` calling `/api/v1/ops/finance/ledger/journals`) | **`403 Forbidden`** (`ERR_ACCESS_DENIED`) | Endpoint itself is restricted by role regardless of ID; returns generic denial **before** DB lookup so existence is never checked or revealed. |
| **Privileged user missing MFA step-up** | **`403 Forbidden`** (`ERR_MFA_REQUIRED`) | Signals UI to redirect to `/auth/mfa`. |
| **Password reset / Student claim / Login email check** | Uniform `202` / generic `401` / review queue | Never tells caller `"Email not found"` vs `"Wrong password"` (`FR-005`, `FR-016`). |

---

## 4. Canonical Domain Error Code Registry

### 4.1 Auth, Session & Tenancy (`M01`–`M02`)
| Code | HTTP | `retryable` | Safe User Message / Trigger |
|---|---|---|---|
| `ERR_AUTH_INVALID_CREDENTIALS` | `401` | `false` | `"Email or password was not recognised."` |
| `ERR_AUTH_ACCOUNT_LOCKED` | `429` | `true` | `"Too many failed attempts. Please wait before trying again."` |
| `ERR_AUTH_SESSION_REVOKED` | `401` | `false` | Token family reuse or admin suspension invalidated session. |
| `ERR_MFA_REQUIRED` | `403` | `false` | `"Two-step verification is required to access this workspace."` |
| `ERR_ACCESS_DENIED` | `403` | `false` | `"You do not have permission to perform this action."` |
| `ERR_PURPOSE_REQUIRED` | `403` | `false` | Missing `X-Access-Purpose` header on `UNI_CLN` student-level view (`FR-050`). |
| `ERR_TENANT_SUSPENDED` | `403` | `false` | Institution tenant is currently suspended. |
| `ERR_RESOURCE_NOT_FOUND` | `404` | `false` | Missing resource or cross-tenant/unassigned lookup (anti-enumeration). |
| `ERR_CONCURRENCY_STALE` | `409` | `true` | Optimistic lock mismatch (`version` changed); client refreshes and retries. |
| `ERR_IDEMPOTENCY_CONFLICT` | `409` | `false` | Same `Idempotency-Key` reused with a different request payload. |

### 4.2 Programme, Onboarding & Provider Readiness (`M03`–`M05`)
| Code | HTTP | `retryable` | Safe User Message / Trigger |
|---|---|---|---|
| `ERR_PROG_CONFIRMATORY_PATH_REQUIRED` | `422` | `false` | Cannot publish drug-screening programme without verified confirmatory referral pathway (`FR-012`). |
| `ERR_PROG_VERSION_IMMUTABLE` | `409` | `false` | Published programme versions cannot be edited; create a new draft version (`FR-011`). |
| `ERR_STUDENT_NOT_ELIGIBLE` | `422` | `false` | Student eligibility is not `eligible` for booking/payment (`FR-017`). |
| `ERR_AUTHORISATION_REQUIRED` | `422` | `false` | Required privacy notice consent/lawful-basis record missing (`FR-018`). |
| `ERR_IMPORT_SCHEMA_INVALID` | `422` | `false` | Uploaded roster CSV/XLSX failed header/formula-injection/type checks (`FR-015`). |
| `ERR_CREDENTIAL_EXPIRED` | `422` | `false` | Partner lab or authorising MLS licence is expired or suspended (`FR-022`). |
| `ERR_CREDENTIAL_UNVERIFIED` | `403` | `false` | Mandatory credential has not passed QA verification. |

### 4.3 Scheduling, Workflow & Clinical Results (`M06`–`M08`)
| Code | HTTP | `retryable` | Safe User Message / Trigger |
|---|---|---|---|
| `ERR_SLOT_FULL` | `409` | `true` | Final slot capacity reached under concurrent booking (`FR-025`, `NFR-010`). |
| `ERR_APPOINTMENT_CUTOFF_PASSED` | `422` | `false` | Reschedule/cancel window passed; contact support/staff (`FR-026`). |
| `ERR_ACTIVE_APPOINTMENT_EXISTS` | `409` | `false` | Order already holds an active appointment; use reschedule instead. |
| `ERR_INVALID_STATE_TRANSITION` | `409` | `false` | Requested lifecycle arrow violates allowed server-side state machine (`UX-005`). |
| `ERR_SPECIMEN_CODE_INVALID` | `422` | `false` | Barcode format rejected or contains forbidden PII pattern (`FR-030`). |
| `ERR_PRELIMINARY_LABEL_FORBIDDEN` | `422` | `false` | Attempt to record definitive label (`confirmed_positive`, `addicted`) on preliminary stage (`FR-035`). |
| `ERR_SELF_AUTHORISATION_FORBIDDEN` | `403` | `false` | Entry technician cannot self-authorise when dual-control is active (`FR-036`). |
| `ERR_RESULT_IMMUTABLE` | `409` | `false` | Authorised result cannot be overwritten; submit a linked amendment (`FR-038`). |
| `ERR_BREAK_GLASS_REQUIRED` | `403` | `false` | Internal Ops/QA attempted clinical record access without active approved grant (`FR-055`). |

### 4.4 Finance, Payments, Webhooks & Exports (`M09`–`M12`)
| Code | HTTP | `retryable` | Safe User Message / Trigger |
|---|---|---|---|
| `ERR_CARD_DATA_REJECTED` | `422` | `false` | Request contained prohibited card fields (PAN/CVV/PIN) (`NFR-017`). |
| `ERR_CLIENT_AMOUNT_REJECTED` | `422` | `false` | Client attempted to override server-computed fee schedule total (`FR-041`). |
| `ERR_OUTCOME_PRICING_FORBIDDEN` | `422` | `false` | Fee schedule contains prohibited outcome-dependent condition (`FR-040`). |
| `ERR_FEE_SPLIT_IMBALANCE` | `422` | `false` | Basis-point splits do not sum to `10000` (or fixed shares != gross). |
| `ERR_LEDGER_IMBALANCE` | `422` / `500` | `false` | Journal rejected because `SUM(debits) != SUM(credits)` (`FR-043`). |
| `ERR_LEDGER_IMMUTABLE` | `409` | `false` | Attempt to modify/delete posted journal entry; use compensating reversal. |
| `ERR_WEBHOOK_SIGNATURE_INVALID` | `401` | `false` | Cryptographic HMAC/signature failed verification (`FR-042`). |
| `ERR_DUAL_CONTROL_VIOLATION` | `403` | `false` | Maker attempted to approve own refund, settlement batch, CAPA, or break-glass request. |
| `ERR_REFUND_EXCEEDS_ORIGINAL` | `422` | `false` | Cumulative refunds exceed original verified captured amount (`FR-044`). |
| `ERR_RECON_VARIANCE_UNRESOLVED` | `409` | `false` | Payout batch cannot release while `variance_kobo != 0` (`DAT-009`). |
| `ERR_SUPPRESSION_FLOOR_BREACH` | `422` | `false` | Requested config lowers `k` below platform privacy minimum (`FR-008`). |
| `ERR_EXPORT_ACCESS_REVOKED` | `403` | `false` | User permission changed between export request and download (`FR-051`). |
| `ERR_INTEGRATION_DISABLED` | `503` | `false` | Feature-flagged integration adapter (e.g., future gov/NIN) is OFF (`NFR-019`). |
| `ERR_UPSTREAM_TIMEOUT` | `502` / `503` | `true` | External PSP/SMS/email provider timed out or circuit breaker open (`NFR-012`). |

---

## 5. Strict Zero-PHI-Leak Error Message Policy (`NFR-004`)

Every developer and automated test must enforce:
1. **Never embed sensitive data in `message` or `details`:** Zero student names, emails, phone numbers, matric numbers, NINs, specimen codes linked to names, assay analytes, preliminary/confirmatory outcomes, or counselling notes.
2. **Never echo secret values:** Validation failures on `password`, `inviteToken`, `otp`, or webhook HMAC headers state only the rule violated (e.g., `"Invalid format"`), never `"Received: sk_live_..."`.
3. **Never expose internals:** Production responses suppress SQL queries, PostgreSQL constraint names, table/column names, file paths, container hostnames, and stack traces. Log full technical context internally using `correlationId` after passing through the structured PII redactor (`NFR-016`).
4. **Automated Verification:** CI integration tests assert error payload schemas on every `4xx`/`5xx` handler and scan captured error bodies/logs against synthetic PII/PHI fixtures to prove zero leakage.
