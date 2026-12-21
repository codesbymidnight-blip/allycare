# Ally Care — Background Processing, Queues & Resilience

| Field | Value |
|---|---|
| **Document ID** | `ARC-010` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Backend & Platform Engineering Lead |
| **Source References** | `SRC-001` (Sections 5, 9–12, 14, 16) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`ARCHITECTURE_DECISION_RECORDS.md`](ARCHITECTURE_DECISION_RECORDS.md), [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md) |

> **Design Principle (`ADR-005`, `NFR-012`):** Slow, flaky, or externally dependent work **never** executes synchronously inside an HTTP API request holding a user browser or PostgreSQL connection open. All durable async jobs flow through **PostgreSQL Transactional Outbox → Redis 7 + BullMQ Workers**.

---

## 1. Outbox-to-Queue Pipeline

```mermaid
flowchart LR
    TX["API / Worker DB Transaction<br/>(Domain Write + INSERT outbox_events)"]
    PUB["Outbox Publisher<br/>(FOR UPDATE SKIP LOCKED)"]
    Q["Redis 7 + BullMQ Queues<br/>(Deterministic jobId = event_id)"]
    W["Stateless Worker Pool<br/>(Bounded Concurrency + Timeout)"]
    DLQ["Dead-Letter Queue (DLQ)<br/>(Alert + Ops View SCR-OPS-09)"]
    EXT["External Adapters<br/>(PSP · Email · SMS · ClamAV · S3)"]

    TX --> PUB --> Q --> W --> EXT
    W -- "Retries Exhausted<br/>(or Non-Retryable Error)" --> DLQ
    DLQ -. "Root Cause Fixed -> Manual Audited Replay" .-> Q
```

**Why Not Direct `queue.add()` From API?** Direct enqueue risks dual-write loss (DB commits payment confirmation while Redis briefly restarts, leaving the student without a receipt or booking unlock). The Outbox guarantees **at-least-once** dispatch—even across crashes or Redis failovers.

---

## 2. Queue Topology & Operational Profiles (`PROPOSED`)

| Queue Name | Trigger / Job Types | Priority | Concurrency / Worker | Timeout | Max Attempts | Backoff Strategy |
|---|---|---:|---:|---:|---:|---|
| **`payment-webhooks`** | Async processing of verified PSP webhook events, S2S fallback payment status checks | **High (1)** | `8` | `15s` | `6` | Exponential (`5s` base) + jitter |
| **`notifications`** | Privacy-safe Email & SMS alerts (`FR-045`): invites, OTP notice, receipts, appointment pass, result-available notice | **High (2)** | `10` | `10s` | `5` | Exponential (`10s` base) + jitter |
| **`file-scan`** | Quarantine MIME/magic-byte check + ClamAV malware scan + promotion to clean S3 prefix (`ADR-010`) | **Normal (3)** | `3` | `60s` | `3` | Exponential (`15s` base) + jitter |
| **`analytics-refresh`** | Incremental refresh of University/Ops/QA summary read models & `last_updated_at` markers (`ADR-011`) | **Normal (4)** | `2` | `45s` | `3` | Exponential (`30s` base) |
| **`exports`** | Large async CSV/PDF institutional/finance/audit exports with re-checked AuthZ & suppression (`FR-051`) | **Low (5)** | `2` | `120s` | `2` | Fixed `30s` (non-idempotent cleanup guarded) |
| **`reconciliation`** | Scheduled PSP settlement fetch, line matching, variance exception flagging (`FR-044`), stale-pending sweeps | **Scheduled** | `1` | `180s` | `3` | Exponential (`60s` base) |
| **`audit-archival`** | Outbox row cleanup (published > retention), expired session/idempotency pruning, **scheduled audit integrity check / cold export** (never deletes live `audit_logs`!) | **Scheduled** | `1` | `300s` | `2` | Fixed `300s` |

*(Scheduled cron triggers also handle: Lab/Practitioner credential expiry alerts at `60/30/7` days per `FR-021`, appointment reminders, no-show window sweeps, and expired Break-Glass TTL auto-close checks per `FR-055`.)*

---

## 3. Bounded Concurrency, Backpressure & Circuit Breakers (`NFR-008`, `NFR-012`)

- **Worker Pool Cap:** Sum of concurrent DB-touching jobs across worker replicas stays strictly within the PostgreSQL pool budget defined in [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md) §2.
- **Queue Isolation:** Slow `exports` or `file-scan` bursts run on separate queues/workers so a bulk 10,000-row CSV export **never starves** `payment-webhooks` or `notifications`.
- **Rate Limiting on Outbound Providers:** BullMQ limiter caps outbound Email/SMS API calls to provider TPS quotas (avoiding `429` bans during orientation blasts).
- **Circuit Breaker:** If an external SMS/Email/PSP adapter returns sustained `5xx` or timeouts (e.g., ≥ 5 consecutive failures in 30s), the adapter opens briefly (`half-open` probe after `30–60s`) so retries don't pile up cascading load.
- **Queue Lag Shedding:** When `notifications` or `exports` queue depth crosses alert thresholds, non-critical bulk announcements (`FR-047`) pause first while transactional security/payment alerts continue.

---

## 4. Idempotent Job Consumers (Mandatory Contract)

Because at-least-once delivery means any job *may* execute twice (worker crash post-commit, Redis stall, manual replay), **every consumer MUST be idempotent**:

| Job Class | Idempotency Mechanism |
|---|---|
| `payment-webhooks` | `UNIQUE(provider_code, provider_event_id)` + ledger `UNIQUE(idempotency_key)` (`NFR-011`) |
| `notifications` | Record `notification_jobs.status` (`sent` / `provider_msg_id`) inside DB; skip send if already dispatched (unless explicit ops resend) |
| `file-scan` | Check current file record `scan_status == 'quarantined'` atomically before scanning; no-op if already `clean` or `infected` |
| `analytics-refresh` | Upsert summary table rows deterministically by `(tenant_id, programme_id, bucket_key)` |
| `exports` | Deterministic artifact key per `export_job_id`; skip regeneration if already `completed` |
| `reconciliation` | Match by `(provider_code, provider_txn_ref)` upsert; preserve unresolved variances without duplicating tickets |

**Job Payload Hygiene (`NFR-004`):** Redis holds transient job metadata. **Never place raw clinical result values, analyte names, plaintext passwords, OTP codes, payment credentials, or full PII lists inside Redis/BullMQ job payloads!** Store opaque `{ tenant_id, entity_id, correlation_id }` and load scoped data inside the worker transaction using `SET LOCAL` RLS context.

---

## 5. Failure Classification, DLQ & Replay Runbook (`FR-046`)

### Retryable vs. Non-Retryable Failures
- **Retryable (Backoff + Jitter):** Network timeouts, DNS blips, HTTP `429`, HTTP `502`/`503`/`504`, transient DB lock timeout (`40P01` deadlock / `55P03`).
- **Non-Retryable (Immediate Fail → DLQ):** Invalid template variable, malformed payload schema, permanently bounced/invalid recipient, `infected` file detection, permanently revoked API credential, unexpected invariant violation.

### Dead-Letter Queue (DLQ) & Operator Replay Protocol (`SCR-OPS-09`)
1. Jobs exhausting max attempts (or hitting non-retryable errors) move to the queue's DLQ/failed set with **redacted** error summary, attempt count, `correlation_id`, `tenant_id`, and timestamp.
2. High-priority alert fires if **`payment-webhooks` DLQ > 0**, **`file-scan` DLQ > 0**, or **`notifications` DLQ > threshold**.
3. **Ops Engineer Replay Steps:**
   - Inspect redacted error + `correlation_id` in `SCR-OPS-09` (never expose raw student clinical values).
   - Fix root cause (e.g., restore SMS gateway key, resolve PSP outage, verify provider status).
   - Trigger **audited single-job or batch replay** (`POST /api/v1/ops/queues/:queue/jobs/:id/replay`) — records actor, timestamp, and reason code in `audit_logs`.
   - Monitor job completion and verify side effect (e.g., payment verified or notification status `delivered`).
4. **Discard Policy:** Permanently discarding a DLQ job requires Ops lead role + documented reason + audit entry (never silently flush `payment-webhooks`!).
