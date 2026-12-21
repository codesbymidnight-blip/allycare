# AP Care — REST API Specification (`/api/v1`)

| Field | Value |
|---|---|
| **Document ID** | `DAT-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & API Lead |
| **Source References** | `SRC-001` (Sections 4, 6–13, 16) |
| **Dependencies** | [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md), [`DATA_DICTIONARY.md`](DATA_DICTIONARY.md), [`API_ERROR_STANDARDS.md`](API_ERROR_STANDARDS.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Contract Notice:** All endpoints documented below represent the **conceptual `/api/v1` contract baseline** (`NFR-018`) to be codified into an OpenAPI 3.1 specification during implementation. Zero standalone `.yaml`/`.json` specs or server code files are created in this documentation phase.

---

## 1. Global API Conventions & Transport Security

| Convention | Standard Rule |
|---|---|
| **Base Path & Versioning** | `/api/v1` (breaking changes bump URI major version `/api/v2`; additive fields are backwards-compatible). |
| **Transport & Headers** | HTTPS TLS 1.2+/1.3 only (`NFR-002`). Content type: `application/json; charset=utf-8` (file uploads use `multipart/form-data` with MIME/size checks & malware scan). |
| **Correlation ID** | Every request accepts optional `X-Correlation-Id` (UUID); API generates one if absent and echoes `X-Correlation-Id` on every response, audit row, outbox event, and error envelope (`NFR-005`). |
| **Tenant Context Binding** | Tenant scope is **always derived from the server-verified active session/membership (`auth_sessions.active_tenant_id`)** — never trusted solely from query strings or request body (`FR-003`, `FR-004`). Any mismatched `tenantId` in payload returns `HTTP 403` / `404` per [`API_ERROR_STANDARDS.md`](API_ERROR_STANDARDS.md). |
| **Authentication** | Short-lived opaque/JWT access token (`Authorization: Bearer <token>` or `HttpOnly; Secure; SameSite=Lax` cookie) + rotated refresh token (`FR-001`). Privileged roles require MFA claim (`FR-002`). |
| **Idempotency** | State-creating payments, bookings, refunds, bulk commits, and webhook processors **require** `Idempotency-Key` header (UUIDv4/v7, 24h replay cache + DB unique constraint). Replaying same key with same body returns original response; mismatched body returns `409 Conflict`. |
| **Optimistic Concurrency** | Mutable `PATCH` / state-transition endpoints accept `expectedVersion` (or `If-Match` ETag) mapped to DB `version`. Stale writes return `409 Conflict` (`ERR_CONCURRENCY_STALE`). |
| **Timestamps & Money** | Dates/times strictly **ISO-8601 UTC** (`2026-12-21T14:30:00Z`). Money strictly **integer minor units** (`amountKobo: 150000`, `currency: "NGN"` — zero floats!). |
| **Zero Sensitive Data in URLs** | **Never** pass emails, phone numbers, matric numbers, NIN, specimen results, auth tokens, or reset tokens in query strings or path segments (`NFR-004`). Use opaque UUIDs in paths and `POST` bodies for secrets/lookups. |
| **Rate Limiting** | Sliding-window per IP + user/tenant (`429 Too Many Requests` + `Retry-After` header). Stricter limits on `/auth/*`, `/payments/*`, `/exports/*`. |
| **Health & Readiness** | `GET /health/live` (process up, no DB) and `GET /health/ready` (DB pool + Redis/queue ping, redacted payload, internal/infra restricted) (`NFR-016`). |

---

## 2. Standard Pagination, Filtering & Sorting

### 2.1 Cursor Pagination (All List Endpoints)

Offset pagination (`OFFSET 9000`) degrades under 10,000+ student cohorts (`NFR-009`). All collection endpoints use **opaque base64url keyset cursor pagination**:

- **Query Parameters:** `?limit=25` (default `25`, hard **max `100`** — exceeding returns `400`), `&cursor=<opaque_token>`, `&sort=<field>:<asc|desc>` (allowlisted fields only per endpoint!).
- **Response Envelope (Conceptual):**
  ```json
  {
    "data": [ { "id": "01950a..." } ],
    "pageInfo": {
      "limit": 25,
      "nextCursor": "eyJpZCI6IjAxOTUwYS4uLiJ9",
      "hasNextPage": true
    },
    "meta": {
      "correlationId": "01950b...",
      "generatedAtUtc": "2026-12-21T14:30:00Z",
      "lastUpdatedAtUtc": "2026-12-21T14:28:12Z",
      "isSynthetic": true
    }
  }
  ```

### 2.2 Filtering Conventions
- Exact equality filters use allowlisted query keys: `?status=booked&orgUnitId=<uuid>&programmeVersionId=<uuid>`.
- Date windows use explicit UTC bounds: `?fromUtc=2026-11-01T00:00:00Z&toUtc=2026-11-30T23:59:59Z` (server caps max window span to prevent expensive table scans).
- Free-text search uses `?q=<term>` (min 2 chars, rate-limited, parametrised prefix/trigram search — never dynamic SQL string concat!). **Prohibited:** University aggregate endpoints reject filter combinations exposing clinical results for individuals unless routed through `FR-050`.

---

## 3. Dedicated Workspace Bootstrap Endpoints (`FR-048`)

Each of the **5 workspaces** loads its initial view in **one typed bootstrap request** (avoiding chatty waterfall requests on 3G Nigerian mobile networks, `NFR-015`). Secondary tables, historical charts, and drill-downs **lazy-load** on tab open.

| Method | Path | Auth / Role | Purpose & Primary Payload | Lazy-Loaded Secondary Panels |
|---|---|---|---|---|
| `GET` | `/api/v1/student/dashboard` | `STUDENT` | Active order stage summary, onboarding/consent gate status, payment/waiver status, next appointment pass, latest **released** result alert flag (no raw analytes until explicit view), unread privacy-safe notification count. | `GET /api/v1/student/appointments`, `GET /api/v1/student/results`, `GET /api/v1/student/receipts`, `GET /api/v1/support/tickets` |
| `GET` | `/api/v1/lab/workbench` | `LAB_CHECKIN`, `LAB_TECH`, `LAB_MLS`, `LAB_ADMIN` (MFA) | Assigned lab/branch metadata, credential expiry warning banner, today's check-in count, queue counts (pending collection, lab processing, awaiting MLS auth, pending confirmatory referral), SLA breach alerts. | `GET /api/v1/lab/appointments`, `GET /api/v1/lab/orders`, `GET /api/v1/lab/results/queue`, `GET /api/v1/lab/referrals`, `GET /api/v1/lab/credentials` |
| `GET` | `/api/v1/institution/overview` | `UNI_ADMIN`, `UNI_LEAD`, `UNI_BURSARY`, `UNI_CLINICAL` (MFA) | Tenant header, programme completion funnel counts, aggregate attendance/no-show counts, small-group **suppressed** (`k`) outcome distribution (if policy-enabled), freshness `lastUpdatedAtUtc`, active programme versions. | `GET /api/v1/institution/analytics/cohorts`, `GET /api/v1/institution/cohorts/students`, `GET /api/v1/institution/finance/summary`, `GET /api/v1/institution/exports` |
| `GET` | `/api/v1/ops/overview` | `OPS_ADMIN`, `OPS_SUPPORT`, `OPS_FINANCE` (MFA) | Active tenants summary, live programme readiness flags, expiring lab credentials count, DLQ notification count, open support ticket SLA counts, pending refund/recon exception counts (**zero clinical result payloads!**). | `GET /api/v1/ops/tenants`, `GET /api/v1/ops/labs`, `GET /api/v1/ops/finance/ledger`, `GET /api/v1/ops/reconciliation/exceptions`, `GET /api/v1/ops/comms/dlq` |
| `GET` | `/api/v1/quality/overview` | `QA_AUDITOR`, `SECURITY_LEAD` (MFA) | Open CAPA counts & overdue alerts, specimen rejection rate trend (aggregate), expiring/suspended MLSCN licences, pending break-glass reviews, recent critical audit alerts. | `GET /api/v1/qa/incidents`, `GET /api/v1/qa/audit-events`, `GET /api/v1/qa/break-glass`, `GET /api/v1/qa/providers/compliance`, `GET /api/v1/qa/exports` |

---

## 4. Complete `/api/v1` Endpoint Catalogue (All 12 Domain Modules)

*Role shorthand: `PUB` Public · `STU` Student · `LAB_*` Partner Lab roles (`CHK` Check-in, `TECH` Technician, `MLS` Authorised MLS, `ADM` Lab Admin) · `UNI_*` Institution roles (`ADM` Admin, `APP` Programme Approver, `BUR` Bursary, `CLN` Authorised Clinical/Counselling) · `OPS_*` AP Care Internal (`ADM`, `SUP`, `FIN`) · `QA` Quality & Audit / Security Lead.*

### 4.1 M01 — Identity & Membership
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/auth/login` | `PUB` | None (resolves memberships) | No | Req: `{email, password}` → Res: `{sessionState: "authenticated" \| "mfa_required", memberships[]}` | `FR-001` |
| `POST` | `/api/v1/auth/mfa/verify` | Pre-MFA | Active session | No | Req: `{code \| recoveryCode}` → Res: `{accessToken, expiresInSec}` | `FR-002` |
| `POST` | `/api/v1/auth/mfa/enroll` | Authenticated | Global | No | Returns TOTP provisioning URI + one-time recovery codes (shown once) | `FR-002` |
| `POST` | `/api/v1/auth/refresh` | Refresh Cookie/Token | Active session | No | Rotates refresh token family; reuse revokes entire family | `FR-001` |
| `POST` | `/api/v1/auth/logout` | Authenticated | Active session | No | Query/body `{allDevices: bool}` → revokes session(s) | `FR-001` |
| `POST` | `/api/v1/auth/context-switch` | Multi-role Auth | Verified membership | No | Req: `{membershipId}` → updates server session + returns new scoped token | `FR-003` |
| `POST` | `/api/v1/auth/invites/accept` | `PUB` (signed token) | From token | Yes | Req: `{inviteToken, password, phone?}` → activates account & membership | `FR-005` |
| `POST` | `/api/v1/auth/password-reset/request` | `PUB` | None | No | Always returns uniform `202 Accepted` (anti-enumeration) | `FR-005` |
| `POST` | `/api/v1/auth/password-reset/confirm` | `PUB` (token body) | None | Yes | Req: `{resetToken, newPassword}` → revokes active sessions | `FR-005` |
| `POST` | `/api/v1/memberships/invite` | `OPS_ADM`, `UNI_ADM` | Active tenant | Yes | Req: `{email, roleCode, scopedLabId?, orgUnitId?}` → issues expiring invite | `FR-005`, `FR-009` |
| `PATCH` | `/api/v1/memberships/{id}/status` | `OPS_ADM`, `UNI_ADM` | Active tenant | No | Suspend/revoke membership + instant session termination | `FR-005` |

### 4.2 M02 — Tenant & Institution
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` / `POST` | `/api/v1/ops/tenants` | `OPS_ADM` (MFA) | Global ops | `POST` Yes | List/onboard independent tertiary institution tenant | `FR-006` |
| `PATCH` | `/api/v1/ops/tenants/{id}/status` | `OPS_ADM` (MFA) | Global ops | No | Activate, suspend, or archive tenant (`expectedVersion`) | `FR-006` |
| `GET` / `POST` | `/api/v1/institution/org-units` | `UNI_ADM`, `OPS_ADM` | Active tenant | `POST` Yes | List/create campus, faculty, department, session, cohort nodes | `FR-007` |
| `PATCH` | `/api/v1/institution/org-units/{id}` | `UNI_ADM`, `OPS_ADM` | Active tenant | No | Rename or archive hierarchy node (no hard delete if linked) | `FR-007` |
| `GET` / `POST` | `/api/v1/institution/config` | `UNI_ADM`, `OPS_ADM` | Active tenant | `POST` Yes | Read active config / submit new version (`suppressionFloorK`, channels) | `FR-008` |

### 4.3 M03 — Programme Management
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` / `POST` | `/api/v1/programmes` | `OPS_ADM`, `UNI_LEAD` | Active tenant | `POST` Yes | List/create programme series (`programmeType`, code, name) | `FR-010` |
| `POST` | `/api/v1/programmes/{id}/versions` | `OPS_ADM`, `UNI_LEAD` | Active tenant | Yes | Create new draft version (or clone existing version) | `FR-010`, `FR-014` |
| `PATCH` | `/api/v1/programme-versions/{id}` | `OPS_ADM`, `UNI_LEAD` | Active tenant | No | Edit **draft** rules, panel, confirmatory path, recipient policy | `FR-012`, `FR-013` |
| `POST` | `/api/v1/programme-versions/{id}/transitions` | `OPS_ADM`, `UNI_APP` | Active tenant | Yes | Req: `{action: "submit"\|"approve"\|"request_changes"\|"pause"\|"resume"\|"close", reason?}` | `FR-011` |
| `POST` | `/api/v1/programme-versions/{id}/lab-assignments` | `OPS_ADM` (MFA) | Active tenant | Yes | Bind verified primary or confirmatory lab (`serviceRole`) | `FR-023` |

### 4.4 M04 — Student Onboarding
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/institution/imports` | `UNI_ADM`, `OPS_ADM` | Active tenant | Yes | Multipart CSV/XLSX upload (`mode=dry_run\|commit`) → returns batch ID & preview | `FR-015` |
| `GET` | `/api/v1/institution/imports/{batchId}` | `UNI_ADM`, `OPS_ADM` | Active tenant | No | Batch counts + short-lived signed sanitised error report URL | `FR-015` |
| `POST` | `/api/v1/student/claim` | `STU` | Active tenant | Yes | Req: `{institutionalRef, secondaryVerifier}` → links cohort record or queues review | `FR-016` |
| `GET` | `/api/v1/institution/cohorts/students` | `UNI_ADM`, `OPS_ADM` | Active tenant | No | Paginated cohort status (**no clinical result values!**) | `FR-017` |
| `POST` | `/api/v1/students/{id}/eligibility-override` | `UNI_ADM`, `OPS_ADM` | Active tenant | Yes | Req: `{newStatus, reasonCode, note}` → audited human resolution | `FR-017` |
| `GET` | `/api/v1/student/privacy-notice/active` | `STU` | Active tenant | No | Returns active approved notice markdown + version ID | `FR-018` |
| `POST` | `/api/v1/student/authorisations` | `STU` | Active tenant | Yes | Records immutable consent/lawful-basis acknowledgment (`privacyNoticeId`) | `FR-018` |
| `PATCH` | `/api/v1/student/accommodations` | `STU` | Active tenant | No | Optional non-clinical check-in accommodation note | `FR-019` |

### 4.5 M05 — Provider Network
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` / `POST` | `/api/v1/ops/labs` | `OPS_ADM`, `QA` | Global pool | `POST` Yes | List/onboard independent partner laboratories | `FR-020` |
| `PATCH` | `/api/v1/ops/labs/{id}/status` | `OPS_ADM`, `QA` | Global pool | No | Activate, suspend, or offboard partner lab | `FR-020` |
| `POST` | `/api/v1/ops/labs/{id}/locations` | `OPS_ADM`, `LAB_ADM` | Global/Lab | Yes | Add collection/processing physical branch | `FR-020` |
| `POST` | `/api/v1/lab/credentials` | `LAB_ADM`, `OPS_ADM` | Scoped Lab | Yes | Multipart upload MLSCN/EQA evidence to private encrypted storage | `FR-021` |
| `POST` | `/api/v1/qa/credentials/{id}/verify` | `QA` (MFA) | Global pool | Yes | Verify/reject credential, record `expiresOn`, trigger alerts | `FR-021`, `FR-022` |

### 4.6 M06 — Scheduling
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/lab/slot-templates` | `LAB_ADM`, `OPS_ADM` | Active tenant + Lab | Yes | Create operating hours, duration, capacity, blackout template | `FR-024` |
| `POST` | `/api/v1/lab/slots/generate` | `LAB_ADM`, `OPS_ADM` | Active tenant + Lab | Yes | Materialise slots deterministically for date range | `FR-024` |
| `GET` | `/api/v1/scheduling/slots` | `STU`, `LAB_*`, `OPS_*` | Active tenant | No | Query open slots by `labLocationId`, `fromUtc`, `toUtc` | `FR-024` |
| `POST` | `/api/v1/student/appointments` | `STU` | Active tenant | **Yes** | Atomic `FOR UPDATE` reservation; returns `201` pass or `409` slot full | `FR-025`, `NFR-010` |
| `POST` | `/api/v1/appointments/{id}/reschedule` | `STU`, `LAB_CHK`, `OPS_SUP` | Active tenant | **Yes** | Atomic swap of old/new slots enforcing cutoff policy | `FR-026` |
| `POST` | `/api/v1/appointments/{id}/cancel` | `STU`, `OPS_SUP` | Active tenant | Yes | Cancels & frees capacity atomically | `FR-026` |
| `POST` | `/api/v1/lab/appointments/{id}/attendance` | `LAB_CHK`, `LAB_ADM` | Active tenant + Lab | Yes | Mark `attended` or `no_show` (triggers rebook prompt) | `FR-027` |

### 4.7 M07 — Screening Coordination
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/screening-orders/{id}` | `STU` (own), `LAB_*` (assigned), `OPS_SUP` (non-clinical) | Active tenant | No | Role-shaped DTO (`OPS_SUP` gets stage/refs only, zero clinical outcome) | `FR-029` |
| `POST` | `/api/v1/lab/orders/{id}/check-in` | `LAB_CHK` | Active tenant + Lab | Yes | Verify student ID, bind **pseudonymised `specimenCode`**, transition state | `FR-030` |
| `PATCH` | `/api/v1/lab/specimens/{id}/collection` | `LAB_CHK`, `LAB_TECH` | Active tenant + Lab | Yes | Mark `collected` or `rejected` (+ structured reason code → recollection) | `FR-031` |
| `POST` | `/api/v1/lab/specimens/{id}/custody-events` | `LAB_CHK`, `LAB_TECH`, `LAB_MLS` | Active tenant + Lab | Yes | Append chain-of-custody handoff event (`seal`, `dispatch`, `receive`) | `FR-032` |
| `GET` | `/api/v1/lab/referrals` | `LAB_*` (confirmatory) | Active tenant + Lab | No | Incoming confirmatory referrals linked by pseudonymised `specimenCode` | `FR-033` |

### 4.8 M08 — Results
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `POST` | `/api/v1/lab/orders/{id}/results/draft` | `LAB_TECH`, `LAB_MLS` (MFA) | Active tenant + Lab | Yes | Enter preliminary draft (`negative`/`presumptive_positive`/`invalid`/`inconclusive`) — blocks definitive labels on preliminary stage! | `FR-034`, `FR-035` |
| `POST` | `/api/v1/lab/results/{id}/authorise` | `LAB_MLS` (MFA + valid licence) | Active tenant + Lab | Yes | Primary/dual-control MLS sign-off; freezes immutable version; auto-routes confirmatory if `presumptive_positive` | `FR-036`, `FR-033` |
| `POST` | `/api/v1/lab/referrals/{id}/results/draft` | Confirmatory `LAB_TECH`/`LAB_MLS` | Active tenant + Lab | Yes | Draft linked confirmatory result (`gc_ms`/`lc_ms_ms`, `parentResultId`) | `FR-037` |
| `POST` | `/api/v1/lab/results/{id}/amendments` | `LAB_MLS` (MFA) | Active tenant + Lab | Yes | Creates immutable `version_number + 1` with `correctionReasonCode`, preserves v1 untouched | `FR-038` |
| `GET` | `/api/v1/student/results` | `STU` | Active tenant | No | Released results ONLY with plain-English presumptive-vs-definitive copy & support info | `FR-039` |
| `GET` | `/api/v1/institution/students/{studentId}/clinical-view` | `UNI_CLN` (MFA) | Active tenant | No | **Requires `X-Access-Purpose` header** (`FR-050`); logs immutable `RESULT_VIEWED` audit row; short TTL | `FR-050` |

### 4.9 M09 — Finance, Webhooks & Ledger
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` / `POST` | `/api/v1/ops/finance/fee-schedules` | `OPS_FIN` (MFA) | Active tenant | `POST` Yes | List/create effective-dated versioned kobo fee schedule (rejects outcome conditions!) | `FR-040` |
| `POST` | `/api/v1/student/invoices` | `STU` | Active tenant | **Yes** | Server-side calculation pinned to active `feeScheduleId` (ignores client amounts!) | `FR-041` |
| `POST` | `/api/v1/student/payments/initiate` | `STU` | Active tenant | **Yes** | Creates hosted PSP session (zero card PAN/CVV fields allowed!); returns redirect URL | `FR-041` |
| `GET` | `/api/v1/student/payments/{txnId}/status` | `STU` | Active tenant | No | Returns server-verified status (**never treats redirect return query as paid!**) | `FR-042` |
| `POST` | `/api/v1/webhooks/payments/{provider}` | **HMAC Signature** (`PUB` route, auth via crypto) | Resolved via `providerReference` | **Yes** | Verifies provider HMAC + replay window + `provider_event_id`; posts atomic balanced ledger journal (`200 OK` on dup) | `FR-042`, `NFR-011` |
| `GET` | `/api/v1/ops/finance/ledger/journals` | `OPS_FIN`, `QA` (MFA) | Active tenant | No | Cursor-paginated balanced journals & entry breakdown | `FR-043` |
| `POST` | `/api/v1/ops/finance/refunds` | `OPS_FIN` (Maker) | Active tenant | **Yes** | Creates partial/full refund request linked to original payment txn | `FR-044` |
| `POST` | `/api/v1/ops/finance/refunds/{id}/decision` | `OPS_FIN` (Checker != Maker) | Active tenant | **Yes** | Approve/reject refund; approved triggers PSP refund + immutable reversal journal | `FR-044` |
| `POST` | `/api/v1/ops/finance/reconciliation/runs` | `OPS_FIN` (MFA) | Active tenant | Yes | Uploads/ingests PSP & bank statements → executes 3-way match | `FR-044`, `DAT-009` |
| `GET` / `PATCH` | `/api/v1/ops/finance/reconciliation/exceptions` | `OPS_FIN` (Maker/Checker) | Active tenant | `PATCH` Yes | List & resolve variances under dual control | `FR-044` |
| `POST` | `/api/v1/ops/finance/settlement-batches/{id}/approve` | `OPS_FIN` (Checker != Maker) | Active tenant | **Yes** | Approves zero-variance payout batch release | `FR-044` |

### 4.10 M10 — Communications
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/notifications` | Authenticated | Active tenant | No | Cursor-paginated in-app privacy-safe alerts | `FR-045` |
| `PATCH` | `/api/v1/notifications/{id}/read` | Authenticated | Active tenant | No | Mark notification read | `FR-045` |
| `PUT` | `/api/v1/notifications/preferences` | Authenticated | Active tenant | No | Toggle optional channels (security/legal alerts remain locked ON) | `FR-046` |
| `GET` / `POST` | `/api/v1/ops/comms/dlq` | `OPS_ADM`, `OPS_SUP` (MFA) | Active tenant | `POST` Yes | Inspect failed/DND notifications & trigger safe bounded retry | `FR-046` |
| `POST` | `/api/v1/institution/announcements` | `UNI_ADM`, `OPS_ADM` | Active tenant | Yes | Operational venue/holiday notice (preview count only; no result filters!) | `FR-047` |

### 4.11 M11 — Dashboards, Analytics & Async Exports
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `GET` | `/api/v1/institution/analytics/cohorts` | `UNI_*` (MFA) | Active tenant | No | Aggregate metrics with server-side **small-group suppression** (`< k` masked + complementary check) & `lastUpdatedAtUtc` | `FR-049` |
| `POST` | `/api/v1/exports` | `UNI_*`, `OPS_FIN`, `QA` (MFA) | Active tenant | **Yes** | Enqueues async CSV/PDF export job; validates RBAC & suppression floor at request time | `FR-051` |
| `GET` | `/api/v1/exports/{jobId}` | Requester / `QA` | Active tenant | No | Job status (`queued` / `running` / `ready` / `failed`) | `FR-051` |
| `GET` | `/api/v1/exports/{jobId}/download` | Requester (re-authorised!) | Active tenant | No | **Re-checks current RBAC/tenant/MFA** before issuing short-lived signed download URL (HTTP 403 if role revoked!) | `FR-051` |

### 4.12 M12 — Quality, Support, Break-Glass & Audit
| Method | Path | Auth / Role | Tenant Scope | Idemp? | DTO Summary | `FR` |
|---|---|---|---|---|---|---|
| `POST` / `GET` | `/api/v1/support/tickets` | Authenticated | Active tenant | `POST` Yes | Open/list SLA-tracked inquiries or confidential result disputes/appeals | `FR-053` |
| `PATCH` | `/api/v1/support/tickets/{id}` | Assigned Role | Active tenant | No | Update ticket status/resolution (clinical appeals stay blocked from general desk) | `FR-053` |
| `GET` / `POST` | `/api/v1/qa/incidents` | `QA`, `LAB_ADM`, `OPS_ADM` | Active tenant / Lab | `POST` Yes | Log/list Quality Incidents & CAPAs | `FR-054` |
| `PATCH` | `/api/v1/qa/incidents/{id}/close` | `QA` (Verifier != Owner) | Active tenant | Yes | Close CAPA with private evidence ref | `FR-054` |
| `GET` | `/api/v1/qa/audit-events` | `QA`, `SECURITY_LEAD` (MFA) | Active tenant | No | Bounded cursor-paginated tamper-evident audit search (redacted metadata) | `FR-052` |
| `POST` | `/api/v1/ops/break-glass/requests` | `OPS_SUP`, `QA` (MFA) | Active tenant | Yes | Request single-record emergency access with structured justification | `FR-055` |
| `POST` | `/api/v1/qa/break-glass/{id}/decision` | `QA`, `SECURITY_LEAD` (Checker != Requester) | Active tenant | Yes | Approve short expiring TTL grant or deny; triggers alert & post-review task | `FR-055` |

---

## 5. Webhook Receiver Contract Summary

Dedicated public webhook endpoint for payment adapters (future SMS delivery receipts follow same pattern on `/api/v1/webhooks/comms/{provider}`):

- **Endpoint:** `POST /api/v1/webhooks/payments/{provider}` (`paystack`, `monnify`, `flutterwave`, `remita`)
- **Required Verification Sequence:**
  1. Read **raw exact request body bytes** (before JSON re-serialisation).
  2. Verify provider cryptographic signature header (e.g., `x-paystack-signature` HMAC-SHA512, constant-time comparison). Fail → persist redacted `webhook_events` (`signature_valid = false`), emit security alert, return `401`.
  3. Validate replay timestamp tolerance (where provider supplies signed timestamp header).
  4. Atomically claim `(provider_code, provider_event_id)` in `webhook_events` (`ON CONFLICT DO NOTHING`). Duplicate → return `200 OK` immediately (zero double posting!).
  5. Enqueue / execute idempotent payment verification + balanced ledger transaction + outbox notification event.
  6. Respond `200 OK` quickly (sub-2s target) so PSP does not retry storm.

---

## 6. Explicitly Prohibited API Endpoints (`WNT-001` – `WNT-006`)

No endpoint in `/api/v1` may ever:
- Trigger automatic expulsion, admission denial, clearance revocation, or disciplinary status on a student record.
- Accept client-calculated prices, splits, or raw payment card fields (`pan`, `cvv`, `pin`, `expiry`).
- Expose `GET /api/v1/payments/callback?status=success` as a state-mutating settlement endpoint.
- Expose live unapproved government/NDLEA/FME/NHIA portal calls.
- Return raw clinical result analytes to `UNI_ADMIN`, `OPS_SUPPORT`, `OPS_FINANCE`, SMS bodies, or analytics endpoints.

---

## 7. Cross-References

- Error envelope, anti-enumeration & domain error codes: [`API_ERROR_STANDARDS.md`](API_ERROR_STANDARDS.md)
- External adapter architecture & flags: [`INTEGRATION_STRATEGY.md`](INTEGRATION_STRATEGY.md)
- Payment webhook security & gateway matrix: [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md)
- Requirements traceability: [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md)
