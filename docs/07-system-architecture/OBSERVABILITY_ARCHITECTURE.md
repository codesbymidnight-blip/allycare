# Ally Care — Observability Architecture & Audit Separation

| Field | Value |
|---|---|
| **Document ID** | `ARC-012` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Platform, Security & Reliability Lead |
| **Source References** | `SRC-001` (Sections 10–14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`BACKGROUND_PROCESSING.md`](BACKGROUND_PROCESSING.md), [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md) |

> **Fundamental Distinction:** **Operational Telemetry (Logs / Traces / Metrics)** ≠ **Immutable Audit Trail (`audit_logs`)**. Debug logs are rotatable, redacted, and engineered for troubleshooting; the Audit Trail (`M12`, `FR-052`) is append-only, tamper-evident, business-meaningful, and retained for governance/forensic accountability.

---

## 1. The Four Observability Pillars + Separate Audit Store

```mermaid
flowchart LR
    APP["Web / API / Workers<br/>(Correlation ID Propagated)"]

    LOGS["1. Structured JSON Logs<br/>(Pino — STRICT Redaction)<br/>Rotatable Operational Store"]
    TRACES["2. Distributed Traces<br/>(OpenTelemetry SDK)<br/>API -> DB -> Outbox -> Worker"]
    METRICS["3. Runtime & Domain Metrics<br/>(Latency p50/p95/p99, DB Pool,<br/>Queue Lag, Cache Hit, Webhooks)"]
    ERR["4. Error Monitoring<br/>(Sentry w/ PII Scrubbing)<br/>Alert & Release Triage"]
    AUD["5. Immutable Audit Trail<br/>(PostgreSQL audit_logs — Append-Only)<br/>Visible in SCR-QA-06 & Scoped SCR-UNI-08"]

    APP --> LOGS
    APP --> TRACES
    APP --> METRICS
    APP --> ERR
    APP -->|"Separate Explicit Domain Write"| AUD
```

---

## 2. Structured JSON Redacted Logging (`Pino` — `NFR-004`, `NFR-016`)

**Standard Format:** Single-line JSON emitted to `stdout` (collected by platform log sink). Every log line includes:
`timestamp` (UTC ISO-8601), `level` (`info`/`warn`/`error`/`fatal`), `service` (`api`/`worker`/`outbox`), `env`, `correlation_id`, `trace_id`, `tenant_id` (UUID only, nullable), `actor_id` (UUID only, nullable), `route_template` (e.g., `/api/v1/lab/specimens/:id` — **never raw query string!**), `http_status`, `duration_ms`, `event_code`, `msg`.

### Strict Zero-Leak Redaction Rule (Automated Denylist + CI Test)
The following fields MUST be **redacted (`[REDACTED]`) or never logged at all**:
- **Clinical & Health Data:** Screening outcomes (`presumptive_positive`, `negative`, etc.), analyte names, lab bench notes, confirmatory results, rejection medical free-text, support appeal narratives.
- **Personally Identifiable Information (PII):** Full names, emails, phone numbers (`+234...`), matriculation numbers, NIN, dates of birth, home addresses.
- **Secrets & Auth Material:** Passwords, `Authorization` headers, cookies (`__Host-*`), CSRF tokens, invite/reset tokens, TOTP secrets/codes, recovery codes, PSP webhook secrets, S3 presigned download URLs/signatures, API keys.
- **Financial Sensitive Data:** Bank account details, raw webhook body cards/tokens.

**Verification:** Automated unit/integration log-capture tests in CI feed synthetic emails, tokens, and `presumptive_positive` payloads through auth, webhook, and result endpoints and **assert zero occurrences appear in captured stdout JSON** (`NFR-016`).

---

## 3. OpenTelemetry Distributed Tracing (`NFR-005`)

- Generate or honour validated `X-Correlation-Id` and W3C `traceparent` header at Edge/API ingress.
- Propagate trace & correlation context automatically through:
  - Fastify HTTP request handlers
  - PostgreSQL Drizzle/PG query spans *(query template only — **bind parameter values stripped** so PII never enters trace backends!)*
  - Redis & BullMQ producer (`outbox_events.correlation_id`) → consumer worker spans
  - Outbound HTTP adapter calls (PSP, Email, SMS, ClamAV)
- **Sampling (`PROPOSED`):** `100%` of errors & slow traces (> 1s) + `10–25%` normal requests in production (keeping vendor telemetry bills low for a bootstrapped budget).

---

## 4. Key Metrics & Provisional Alert Thresholds (`PROPOSED`)

Final alert thresholds will be calibrated post-`k6` load testing (`NFR-006`–`NFR-008`) and pilot traffic:

| Category | Metric | Warning Alert (`PROPOSED`) | Critical / Page Alert (`PROPOSED`) |
|---|---|---|---|
| **API Latency** | HTTP `p50` / `p95` / `p99` (per route group) | `p95 > 500 ms` (5m) | `p95 > 1,500 ms` or `p99 > 3,000 ms` (5m) |
| **API Errors** | `5xx` error rate | `> 1%` (5m) | `> 3%` (5m) |
| **Auth / Security** | Spike in `401`/`403` / login lockouts / invalid HMAC webhooks | `> 20/min` sustained | Any break-glass activation (`FR-055`) or cross-tenant attempt spike |
| **Database Pool** | Active pool utilisation / wait time | `> 75%` busy or wait `> 250 ms` | `> 90%` busy or `pool timeout` errors |
| **Database Health** | Replication/WAL lag, disk usage, slow queries (`> 1s`) | Disk `> 75%` | Disk `> 88%` or DB readiness failing |
| **Background Queues** | Queue lag (`oldest job age`) & DLQ count | `notifications` lag `> 5m` | **`payment-webhooks` DLQ `>= 1`** or lag `> 2m`; **`file-scan` DLQ `>= 1`** |
| **Outbox Publisher** | Pending unpublished `outbox_events` age | `> 60s` | `> 5m` |
| **Cache Efficiency** | Redis memory / hit rate / evictions | Memory `> 75%` | Evictions spiking or Redis unreachable |
| **External Adapters** | PSP / SMS / Email timeout / `5xx` rate | Circuit half-open / `> 10%` fail | Circuit open `> 5m` on PSP or SMS |
| **Uploads / Security** | Malware detection (`quarantined_blocked`) | — | Immediate QA/Ops security alert per event |
| **Dashboard Freshness** | `analytics-refresh` last successful run age | `> 15 min` (shows stale UI pill) | `> 60 min` |

---

## 5. Sentry Error Monitoring (PII-Scrubbed)

- Separate Sentry projects (or environments) for `web` and `api`/`worker`.
- Release SHA source maps uploaded in CI for readable stack traces (source maps not exposed publicly!).
- Mandatory `beforeSend` scrubber strips request bodies, cookies, headers, query strings, emails, and user names — sends **only** opaque `user.id`, `tenant_id`, `role_code`, `workspace`, and `correlation_id` tag.
- Session Replay (if ever considered) is **strictly DISABLED** on all clinical, consent, payment, and auth screens (`NFR-004`).

---

## 6. Append-Only Tamper-Evident Audit Trail (`FR-052`, `NFR-005`)

Stored inside PostgreSQL (`audit_logs` owned by `M12`), strictly separated from stdout debug logs:

| Logged Event Family | Examples |
|---|---|
| **Identity & Access** | Login success/fail, MFA enroll/reset, recovery code use, context switch, logout/revoke-all, invite claim, suspension |
| **Role & Tenancy Governance** | Tenant create/config/suspend, role grant/revoke, dual-control delegation, suppression floor edit |
| **Clinical & Consent Events** | Notice/consent capture, specimen check-in, custody handoff, rejection, draft result entry, MLS authorisation, **correction/amendment**, referral creation, policy-scoped release |
| **Sensitive Reads & Exports** | `SCR-UNI-06` student-level lookup (with **declared purpose!**), break-glass request/approve/access/expire (`FR-055`), async export create + download-link mint (`FR-051`) |
| **Financial & Ledger** | Fee-schedule publish, invoice/waiver, verified webhook posting, refund request/approve/execute, reconciliation variance resolve |
| **Operations & Quality** | Provider credential verify/expire/block, DLQ replay/discard, incident/CAPA status changes |

**Tamper-Evidence Controls:**
- `ally_app_rw` DB role has **`INSERT` and `SELECT` only** (`UPDATE` and `DELETE` revoked + trigger-blocked!).
- Optional periodic **SHA-256 hash chaining** (`prev_hash` → `row_hash` per tenant/day batch) recorded during `audit-archival` integrity job so any out-of-band DBA tampering becomes detectable (`PROPOSED` Phase 2/3 hardening).
- **Zero Raw Result Values in Audit Payload:** Records `result_version_id`, `action`, `actor_id`, `credential_id`, `reason_code` — never duplicating raw analyte text inside the audit search table.

---

## 7. Health Probes & Freshness Metadata

- **`GET /health/live`** — Process event-loop check (used by container restart policy).
- **`GET /health/ready`** — DB (`SELECT 1`) + Redis `PING` check (used by load balancer to drain unhealthy instances during rolling deploys).
- **Dashboard Freshness (`FR-048`):** Summary read models persist `last_updated_at` and expose `is_stale` automatically if `analytics-refresh` lags—users are **never** shown stale dashboards disguised as live counts.
