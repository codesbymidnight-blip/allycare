# Ally Care — Audit & Logging Policy

| Field | Value |
|---|---|
| **Document ID** | `SEC-007` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Engineering Lead |
| **Source References** | `SRC-001` (Sections 6, 8, 11–14, 16), `EXT-023` |
| **Dependencies** | [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md), [`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md), [`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md) |

---

## 1. Strict Separation: Operational Logs vs. Audit Events

Ally Care maintains **two architecturally separate telemetry planes** — never mixing diagnostic debug logs with legal/clinical accountability records.

| Dimension | Operational / Application Logs | Tamper-Evident Audit Events |
|---|---|---|
| **Primary Purpose** | Debugging, uptime, latency, error tracking, queue health | Legal/clinical accountability, NDPA evidence, forensic reconstruction |
| **Audience** | Engineering / SRE on-call | `QA_AUDITOR`, Security Lead, DPO / Legal (under authorisation) |
| **Storage** | Structured JSON log aggregator (hot searchable tier) | Dedicated append-only PostgreSQL table (`audit_events`) + WORM archive option |
| **Mutability** | Standard rotated log files | **Strictly immutable & append-only** (`INSERT` + `SELECT` only; zero `UPDATE`/`DELETE`) |
| **PII / PHI Allowed?** | **ZERO PII, ZERO PHI, ZERO tokens** (`NFR-004`, `NFR-016`) | Actor/resource IDs & reason codes only — **ZERO raw result values or secrets** |
| **Retention** | Short (`30–90 days` `PROPOSED`) — see [`DATA_RETENTION_POLICY.md`](DATA_RETENTION_POLICY.md) | Long-term (`PROPOSED` pending legal/clinical sign-off) |

---

## 2. Tamper-Evident Audit Event Schema (`FR-052`, `NFR-005`)

Every audit event uses UTC ISO-8601 timestamps and carries end-to-end `correlation_id` propagation across API calls, transactional outbox jobs, webhooks, and outbound adapters:

| Field | Description | Example (Synthetic) |
|---|---|---|
| `event_id` | Globally unique UUIDv7 / ULID | `01JFX...` |
| `occurred_at_utc` | Server-assigned UTC timestamp (never client clock) | `2026-12-21T14:05:12.418Z` |
| `actor_id` / `actor_type` | User UUID, `SYSTEM_WORKER`, or `PSP_WEBHOOK` | `usr_...` / `user` |
| `actor_role` | Active role at time of action | `LAB_DIRECTOR_AUTH` |
| `tenant_id` / `provider_id` | Scope context (nullable only for platform-global events) | `tnt_...` / `prv_...` |
| `action` | Canonical verb (`module.entity.action`) | `result.version.amended` |
| `resource_type` / `resource_id` | Target entity & opaque ID (no name/matric!) | `screening_result` / `res_...` |
| `prior_state` / `new_state` | State-machine transition or non-PHI diff summary | `released` → `superseded_amended` |
| `reason_code` / `reason_note` | Mandatory for overrides, amendments, refunds, Break-Glass | `clerical_entry_error` |
| `purpose_code` | Mandatory for `UNI_CLINICAL_AUTH_VIEWER` & Break-Glass | `welfare_followup` |
| `policy_version` | Active notice/programme/suppression policy version | `prg_v2` / `sup_k5` |
| `correlation_id` | Trace ID linking API → worker → webhook → notification | `cor_9f8a...` |
| `request_meta` | Client IP (hash/truncated if required by privacy review), User-Agent summary, route | `102.89.x.x` / `POST /api/...` |
| `prev_hash` / `event_hash` | **Optional Hash-Chain / WORM (`PROPOSED`):** SHA-256 chaining previous row hash + canonical payload to detect out-of-band DB tampering | `sha256:...` |

---

## 3. Mandatory Audited Events Catalogue

| Domain | Mandatory Events (Must Emit Audit Row) |
|---|---|
| **Auth & Session (`M01`)** | Login success/failure, lockout triggered, logout, refresh-token reuse detected, MFA enrol/verify/reset, password reset request/complete, session revocation, context switch (`tenant`/`role`). |
| **Access Control & Membership (`M01`, `M02`)** | User invite, activation, suspension, role grant/revoke, dual-control assignment change, tenant create/activate/suspend/archive, **HTTP 403 access denials on sensitive clinical/export endpoints**. |
| **Programme & Onboarding (`M03`, `M04`)** | Programme draft publish/pause/close, roster bulk-import commit, eligibility override/exception resolution, **privacy notice/consent capture & withdrawal request**, notice version update. |
| **Provider Network (`M05`)** | Partner lab creation, credential upload/download, QA verification sign-off, expiry gate trigger, lab suspension/reactivation, institution-programme assignment change. |
| **Scheduling & Screening (`M06`, `M07`)** | Override reschedule past cutoff, attendance check-in/no-show, specimen barcode bind, collection/rejection/recollection, **every CoC handoff event**, confirmatory referral creation. |
| **Results & Clinical (`M08`)** | Draft result entry, **authorisation/sign-off** (both Maker & Checker if dual-control), confirmatory link, **post-auth correction/amendment**, result release trigger, **every single student-level result read (`STUDENT` / `UNI_CLINICAL_AUTH_VIEWER` / `QA_AUDITOR`)**. |
| **Break-Glass (`M12`)** | Break-Glass request created, approved/rejected, session opened, every record viewed inside TTL, session expired/closed, post-event QA review completed (`FR-055`). |
| **Finance (`M09`)** | Fee-schedule publish, invoice creation, waiver/exemption applied, PSP webhook received (signature valid/invalid!), payment verified, ledger journal posted/reversed, refund requested/approved/settled, payout batch release, bank-detail change. |
| **Exports & Config (`M11`, `M12`)** | Async export requested (filters + `k` floor), export built, **signed download URL issued**, download blocked (stale permission), suppression floor edit, notification template publish, feature-flag toggle. |
| **Quality & Incidents (`M12`)** | Support ticket escalation, student result dispute/appeal opened/resolved, CAPA created/verified/closed, `SEV-1`/`SEV-2` incident state changes. |

---

## 4. Strict Redaction & Zero-Leak List (`NFR-004`, `NFR-016`)

The following items **MUST NEVER** appear in **operational logs, error stack traces, audit `reason_note` fields, URL query strings/paths, browser analytics, APM spans, crash reports, or SMS/email/push notification previews**:

| Category | Prohibited Examples | Allowed Alternative |
|---|---|---|
| **Secrets & Credentials** | Passwords, password hashes, TOTP seeds, recovery codes, API keys, DB URIs, PSP HMAC secrets, JWTs, session cookies, signed URL query tokens | Redact to `[REDACTED]` before serialisation |
| **Payment Card Data** | PAN, CVV, expiry, PIN, full bank account numbers (except masked last 4 where ops recon needs it) | Hosted PSP token/reference ID (`ref_...`) |
| **Clinical / Screening Content** | Analyte names (`cannabis`, `opioids`, etc.), outcome values (`presumptive_positive`, `confirmed_positive`, `negative`), MRO clinical notes, specimen photos | Opaque `result_id` / neutral state (`update_available`) |
| **Sensitive Identifiers** | Full student name, matric number in URLs/logs, NIN/BVN, phone numbers, email addresses, date of birth, accessibility health notes | Internal opaque UUID (`stu_...`), masked display (`j***@uni.edu.ng`) only in UI |
| **Notification Previews** | Subject/body saying `"Drug test positive"`, `"Come for confirmatory GC-MS"` | Generic text: `"An update is available in your Ally Care portal."` (`FR-045`) |
| **URL Query Parameters** | `?token=...`, `?result=positive`, `?matric=...`, `?email=...` | `POST` bodies or opaque UUID path segments (`/orders/{uuid}`) |

**Automated Enforcement:** Structured logger applies a central recursive key-denylist + regex redactor (catching Bearer tokens, emails, Nigerian phone patterns, JWT shapes) **and** a CI test (`TC-SEC-13`) asserts zero leaked fixtures across emitted logs, URLs, and SMS templates.

---

## 5. Integrity, Monitoring & Alerting Rules (`PROPOSED`)

- **Real-Time Security Alerts (routed to Security/QA on-call with ZERO PHI in alert text):**
  1. Burst of failed logins / MFA failures / HTTP 403 cross-tenant probes;
  2. Refresh-token reuse detected;
  3. Any **Break-Glass** request or activation;
  4. Invalid PSP webhook signature spike;
  5. Result amendment post-release or expired-credential authorisation attempt;
  6. Database role privilege change, audit-stream write failure (alert immediately — **fail-safe critical!**), or hash-chain verification mismatch.
- **Periodic Audit Verification (`PROPOSED`):** Automated daily checksum/hash-chain verification job + periodic WORM export snapshot into isolated backup account inaccessible to application credentials.
- **Fail-Closed Principle for Audit Writes:** Critical state transitions (result authorisation, amendment, payment journal, Break-Glass view, export download) execute the audit insert **inside the same DB transaction** — if audit logging fails, the sensitive transaction rolls back cleanly.
