# AP Care — API Architecture & Contract Governance

| Field | Value |
|---|---|
| **Document ID** | `ARC-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Backend & API Architecture Lead |
| **Source References** | `SRC-001` (Sections 5, 10, 12–14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md), [`FRONTEND_ARCHITECTURE.md`](FRONTEND_ARCHITECTURE.md), [`../04-user-experience/INFORMATION_ARCHITECTURE.md`](../04-user-experience/INFORMATION_ARCHITECTURE.md) |

> **Contract Scope:** This document establishes API conventions, governance, security, pagination, caching, and error standards. Complete endpoint-by-endpoint payload catalogues belong in the downstream API specification (`docs/08-data-and-integrations/API_SPECIFICATION.md`, planned next).

---

## 1. Protocol, Versioning & OpenAPI 3.1 Contract-First (`NFR-018`)

- **Style:** Pragmatic **RESTful JSON over HTTPS (TLS 1.2+/1.3)** using consistent nouns, standard HTTP verbs (`GET`, `POST`, `PATCH`, `DELETE` where soft/non-clinical), and clear HTTP status codes.
- **Base Path & Versioning:** **`/api/v1/...`** — explicit major-version URI prefix.
  - *Non-breaking additions* (new optional response field, new endpoint, new optional filter) remain in `/api/v1`.
  - *Breaking changes* (removing fields, renaming enums, changing semantics) require `/api/v2` with a documented deprecation sunset header (`Deprecation`, `Sunset`) before retiring `/v1`.
- **Single Source of Truth:** **OpenAPI 3.1** specification generated/validated directly in CI from backend route DTO schemas. Frontend TypeScript client (`openapi-typescript`) and contract tests (`Supertest`) validate strictly against it.
- **Special Ingress Path:** External provider webhooks live on a dedicated namespace `/webhooks/v1/psp/{providerCode}` (separate rate-limit bucket, strict HMAC signature guard, zero session cookie auth, raw-body signature verification).

---

## 2. Role-Specific Dashboard Bootstrap & Lazy-Loaded Panels (`FR-048`, `ADR-011`)

Avoid noisy "chatty" frontends issuing 12 parallel API calls on initial page load:

| Workspace | Bootstrap Endpoint | Payload Strategy | Secondary Lazy Panels |
|---|---|---|---|
| **Student (`STU`)** | `GET /api/v1/student/dashboard/bootstrap` | Current active programme, 9-stage status stepper, pending action CTA, next appointment pass summary, unread notification count | Payment receipt history, prep checklist PDF/guide, result detail (`GET /api/v1/student/results/current`) |
| **Lab (`LAB`)** | `GET /api/v1/lab/dashboard/bootstrap` | Assigned lab/programme list, today's queue counts (pending intake, in processing, awaiting MLS auth, referrals, exceptions), credential expiry banner | Paginated work queue, specimen detail, correction diffs |
| **Institution (`UNI`)** | `GET /api/v1/institution/dashboard/bootstrap` | Active session summary KPIs (with denominators + `k`-suppression + `last_updated_at`), onboarding completion bar, upcoming slot fill | Charts series endpoints (bounded dates), cohort imports, report export jobs |
| **Ops (`OPS`)** | `GET /api/v1/ops/dashboard/bootstrap` | Exception queue counts, SLA risk tiles, webhook/DLQ health counts, active tenants/labs status | Reconciliation batches, refund queue, queue inspector |
| **QA / Audit (`QA`)** | `GET /api/v1/qa/dashboard/bootstrap` | Open CAPAs, expiring lab credentials, rejection-rate summary, recent break-glass count | Audit log explorer (bounded cursor), evidence viewer |

**Freshness Metadata Envelope (Mandatory on Every Aggregate Response):**
Every dashboard summary/chart response includes:
- `data` — typed KPI/series payload (with `"suppressed": true` + `null` count wherever `< k`, never `0`!)
- `meta.denominator` — explicit cohort/order count basis
- `meta.window` — `{ from_utc, to_utc, display_timezone: "Africa/Lagos" }`
- `meta.last_updated_at` — ISO-8601 UTC timestamp (`2026-12-21T18:30:00Z`)
- `meta.is_stale` — boolean flag if refresh lag exceeds configured threshold
- `meta.data_mode` — `"live"` or `"synthetic"` (`NFR-022`)

---

## 3. Pagination, Sorting, Filtering & Bounded Date Ranges (`NFR-009`)

1. **Cursor Pagination (Default for Lists & Logs):**
   - Query params: `?limit=25&cursor=<opaque-base64-token>`.
   - Default `limit = 25`; **hard server max `limit = 100`** (higher requests clamped or rejected with `400`).
   - Response returns `items[]`, `pageInfo: { nextCursor, hasNextPage }` (no expensive `SELECT COUNT(*)` on massive append-only audit/ledger tables unless explicitly requested on bounded views!).
2. **Allowlisted Server-Side Sorting & Filtering:**
   - Every endpoint explicitly allowlists sortable fields and filter keys. Unknown sort/filter fields return `HTTP 400` (prevents arbitrary column probing and SQL injection).
3. **Bounded Date Ranges (Mandatory on Reports, Logs & Exports):**
   - Endpoints querying `audit_logs`, `ledger_journals`, `appointments`, `notifications`, or aggregate reports **require bounded `from` / `to` UTC timestamps** (default e.g. last 30 days; max range e.g. `366` days for operational tables, `90` days for raw audit-log scans unless async export job).
4. **Mass Assignment Protection:**
   - Request bodies validated with strict DTO schemas rejecting unknown/extra properties (`forbidNonWhitelisted: true`). Client-supplied fields like `tenant_id`, `role`, `status`, `price_kobo`, `authorised_by`, or `is_paid` are **strictly rejected**.

---

## 4. Correlation IDs, Timestamps & Money Representation

- **Correlation ID (`NFR-005`):** Client may pass `X-Correlation-Id` (validated UUID/safe ASCII max 64 chars); otherwise API generates one. Echoed on response header, propagated through DB audit rows, outbox events, BullMQ jobs, logs, and Sentry errors.
- **Timestamps (`NFR-021`):** All API inputs and outputs use **strict UTC ISO-8601 strings ending in `Z`** (e.g., `2026-12-21T19:00:00Z`). Formatting into `Africa/Lagos` (`WAT`, `UTC+1`) occurs at the presentation layer (with explicit `WAT` label).
- **Monetary Amounts (`ADR-008`, `NFR-017`):** JSON represents money strictly as **integer minor units with explicit currency code** (e.g., `{ "amount_kobo": 1500000, "currency": "NGN" }` — **never** floating-point `"15000.00"` JSON numbers!).
- **Idempotency Keys:** Accepted on mutating checkout/booking/refund/authorisation endpoints via `Idempotency-Key` header (see [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md) §6).

---

## 5. Standard Error Envelope & HTTP Status Semantics

Every non-2xx response returns a uniform, machine-readable, **PII-free** JSON structure (inspired by RFC 9457 Problem Details):

| Field | Example | Purpose |
|---|---|---|
| `error.code` | `SLOT_CAPACITY_EXHAUSTED` | Stable enum for frontend/clients to branch on |
| `error.message` | `"This appointment slot just filled. Please choose another available time."` | Plain-English, safe to show user |
| `error.details` | `[{ "field": "slot_id", "issue": "capacity_reached" }]` | Optional field validation hints (zero raw secrets/SQL) |
| `error.correlation_id` | `"01J9X..."` | Links user screenshot/ticket directly to backend logs |
| `error.retryable` | `false` | Tells client whether backoff retry makes sense |
| `error.timestamp` | `"2026-12-21T19:00:00Z"` | UTC error time |

**Status Code Discipline:**
- `200 OK` / `201 Created` / `202 Accepted` (async export/job queued) / `204 No Content`.
- `400 Bad Request` (malformed syntax/query) · `401 Unauthorized` (missing/expired/invalid session or bad HMAC webhook) · `403 Forbidden` (insufficient RBAC/ABAC/MFA/tenant/purpose — **never leak record existence!**) · `404 Not Found` (strictly scoped within caller's authorised tenant) · `409 Conflict` (slot race, illegal workflow state transition, stale optimistic `version`, idempotency conflict) · `413 Payload Too Large` · `422 Unprocessable Entity` (business invariant failure, e.g., expired lab credential, unbalanced split, invalid preliminary enum) · `429 Too Many Requests` (with `Retry-After` header) · `503 Service Unavailable` (DB pool saturation/readiness failure).

---

## 6. Request-Size Limits & Rate Limiting (`NFR-003`, `NFR-008`)

| Endpoint Class | Max Request Body | Provisional Rate Limit (Redis-backed) |
|---|---:|---|
| Standard JSON API (`GET`/`POST`/`PATCH`) | **`1 MB`** | `120 req/min` per authenticated user (+ IP ceiling) |
| Login / Password Reset / MFA / Invite Claim | **`32 KB`** | `5–10 req/min` per IP + per identifier (progressive backoff) |
| PSP Webhook Ingress | **`256 KB`** | Separate high ceiling per verified provider IP/HMAC bucket |
| Roster Import Metadata / File Upload | Multipart via **presigned quarantine upload** (or `5–10 MB` max strictly scoped) | `10 uploads/hour` per user |
| Async Report Export Request | **`64 KB`** | `10 export requests/hour` per user |

*(Exact thresholds tuned during `k6` load testing per `NFR-006`–`NFR-008`.)*

---

## 7. Strict URL & Query-String Privacy Rule (`NFR-004`, `UX-004`)

HTTP proxies, CDNs, reverse-proxy access logs, and browser histories routinely record full request URLs and query strings. Therefore **API routes and query strings MUST NEVER contain**:
- Raw screening outcomes or analyte names (use opaque order/result UUIDs behind POST/scoped GET).
- Personally Identifiable Information (names, emails, phone numbers, matric numbers, NIN — search inputs for authorised `SCR-UNI-06` lookup use **`POST /api/v1/institution/student-access/search`** JSON bodies, never `?matric=...`!).
- Auth tokens, password-reset tokens, MFA codes, OTPs, API keys, or PSP secrets.
- Signed storage URLs in logs or webhooks.

---

## 8. Health & Readiness Endpoints

- `GET /health/live` — Lightweight process heartbeat (`200 OK` if Node event loop responds; zero DB call; used by container restart checks).
- `GET /health/ready` — Verifies PostgreSQL (`SELECT 1` with `1s` timeout) and Redis ping (`503` if unhealthy; never leaks version numbers, stack traces, or hostnames to public callers).
- OpenAPI Swagger UI (`/api/docs`) enabled **strictly in `local` and `staging`**, disabled or internal-auth-gated in `production`.
