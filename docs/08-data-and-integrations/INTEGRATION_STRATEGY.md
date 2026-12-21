# Ally Care — Integration Strategy & Adapter Architecture

| Field | Value |
|---|---|
| **Document ID** | `DAT-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Platform & Integration Architecture Lead |
| **Source References** | `SRC-001` (Sections 2, 5, 9, 11, 13–14, 18); `EXT-018`, `EXT-021`–`EXT-023` |
| **Dependencies** | [`API_SPECIFICATION.md`](API_SPECIFICATION.md), [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Strict Non-Endorsement & Legal-Gate Rule (`SRC-001` §§2, 13, `WNT-004`):** Ally Care has **no active partnership, endorsement, contract, or portal integration** with NDLEA, the Federal Ministry of Education (FME), NHIA/TISHIP, NIMC, or any university SIS. Every external dependency sits behind a **typed, feature-flagged adapter interface**. Unapproved integrations default strictly to **`OFF` (`false`)**, with **zero scraping, zero unauthorised API probing, and zero fake/simulated government responses**.

---

## 1. Adapter-Based Architectural Pattern (`NFR-019`)

Domain modules (`M01`–`M12`) never import vendor SDKs directly. Each external capability defines a **vendor-neutral Port (interface)** implemented by swappable **Adapters** selected via environment configuration and database feature flags:

```mermaid
flowchart LR
    DM["Core Domain Modules<br/>(M04, M07, M09, M10)"] --> PORT["Vendor-Neutral Port Interfaces<br/>(PaymentPort, SmsPort, EmailPort,<br/>SisImportPort, LisPort, IdvPort, GovPort)"]
    PORT --> FG{"Feature Flag &<br/>Activation Gate Check"}
    FG -- "Sandbox / CI" --> MOCK["Deterministic Mock / Sandbox Adapters<br/>(Synthetic Data Only)"]
    FG -- "Approved Live" --> PSP["PSP Adapters<br/>(Paystack / Monnify / Flutterwave / Remita)"]
    FG -- "Approved Live" --> SMS["SMS Adapter<br/>(Termii or comparable NG aggregator)"]
    FG -- "Approved Live" --> MAIL["Transactional Email Adapter<br/>(Postmark / SES / Resend — PROPOSED)"]
    FG -- "CSV/SFTP MVP" --> SIS["University SIS / Roster Adapter<br/>(CSV/XLSX Upload; future API)"]
    FG -- "OFF — Legally Gated" --> GOV["Future Government / NDLEA / NHIA<br/>& Identity (NIN) Adapters (DISABLED)"]
```

---

## 2. Integration Domain Matrix (All 7 Domains)

| # | Integration Domain | Candidate Vendor / Protocol (`PROPOSED` unless verified) | MVP Mode | Default Feature Flag | Data Permitted Outbound | Governance / Legal Gate |
|---|---|---|---|---|---|---|
| 1 | **Payment Gateways (PSP)** | **Paystack, Monnify, Flutterwave, Remita** *(vendor-neutral interface — no locked vendor yet; see [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md))* | Sandbox in dev; **1 selected live PSP** at Pilot Gate B | `INT_PSP_<VENDOR>_ENABLED = false` until contracted | Amount (kobo), currency, opaque invoice/order ref, payer email (hosted checkout) — **zero clinical data, zero raw card PAN** | Executed merchant agreement, KYC, live API keys in Vault, webhook HMAC verified |
| 2 | **SMS Aggregator (Nigeria)** | **Termii** *(or comparable NCC/DND-compliant Nigerian transactional SMS gateway — `PROPOSED` evaluation)* | Sandbox / stdout sink in dev; live transactional route at pilot | `INT_SMS_ENABLED = false` | Masked/short opaque phone `+234...` + **privacy-safe template only** (`"An update is available in your Ally Care portal"`) — **zero analytes/results/auth tokens!** | Registered Sender ID, DND transactional route test, DPA with vendor |
| 3 | **Transactional Email** | **Amazon SES / Postmark / Resend** *(evaluated for deliverability, cost, SPF/DKIM/DMARC — `PROPOSED`)* | Mailpit/sandbox sink in dev; live at pilot | `INT_EMAIL_ENABLED = false` | Recipient email + privacy-safe notification body + opaque portal link | Domain SPF/DKIM/DMARC verified (post-`DEC-001`!), DPA signed |
| 4 | **Identity Verification (NIN / Student-ID)** | Optional future NIMC-licensed verification API *(no vendor selected)* | **Not in MVP** (uses cohort roster + email/phone match per `FR-016`) | **`INT_IDV_ENABLED = false` (Hard OFF)** | N/A until enabled | Written NDPA 2023 lawful basis, DPIA addendum, NIMC-authorised contract, consent copy |
| 5 | **University SIS / Portal Imports** | **MVP:** Manual CSV/XLSX upload (`FR-015`). **Future:** SFTP drop / REST webhook adapter | CSV/XLSX dry-run + commit UI active in MVP | `INT_SIS_API_ENABLED = false` | Inbound cohort list only (matric, name, email, dept). **Outbound:** Zero automatic disciplinary/expulsion sync! | Executed Institution MOU & DSA specifying exact fields & sync schedule |
| 6 | **Laboratory LIS / External Reporting** | **MVP:** Partner labs use Ally Care Laboratory Portal (`SCR-LAB-*`). **Future:** HL7 FHIR / REST LIS webhook adapter | Portal only in MVP | `INT_LIS_API_ENABLED = false` | Pseudonymised `specimen_code`, panel code, priority — **no student name/matric unless clinically required & DSA-authorised** | MLSCN partner verification, written LIS technical spec, mTLS/HMAC, QA validation |
| 7 | **Government / Regulatory (NDLEA, FME, NHIA/TISHIP)** | Conditional future formal API only — **if** legally mandated and formally provisioned | **Strictly OFF / Not Built** | **`INT_GOV_*_ENABLED = false` (Hard OFF)** | **ZERO outbound calls.** No scraping, no mock government portal, no implied endorsement (`WNT-004`). | Explicit statutory mandate or executed formal government agreement, legal counsel sign-off, DPIA, published official technical specification |

> **Why SMS Evaluation Matters in Nigeria (`PROPOSED`):** Nigerian mobile lines frequently have **DND (Do-Not-Disturb)** enabled. Candidate SMS adapters must be tested pre-pilot across MTN, Airtel, Glo, and 9mobile for: (a) transactional DND bypass support, (b) approved Sender ID lead time, (c) delivery-report webhooks (`delivered`, `dnd_blocked`, `failed`), (d) NGN per-unit pricing & volume tiers, and (e) NDPA data-processing terms.

---

## 3. Resilience Standards: Timeouts, Retries & Circuit Breakers (`NFR-012`)

External Nigerian network, telecom, and PSP endpoints experience transient latency and outages. All adapters inherit a shared resilience policy:

| Control | Standard Configuration (`PROPOSED` — tune post-pilot) | Behaviour on Failure |
|---|---|---|
| **Connect / Read Timeouts** | Connect: `2–3 s` · Read: `5–8 s` (never infinite/default 60s+ timeouts holding API threads!). | Cancel cleanly; record metric + redacted error log with `correlationId`. |
| **Bounded Retries + Backoff + Jitter** | **Idempotent calls only** (`GET` verify, transactional SMS/email via outbox). Max `3–5` attempts; exponential backoff (`1s, 2s, 4s, 8s, 16s`) + full jitter. **Never auto-retry non-idempotent POST without `Idempotency-Key`!** | After max retries, move message to **Dead-Letter Queue (DLQ)** surfaced in `SCR-OPS-09` (`FR-046`). |
| **Circuit Breaker** | Per-provider state machine (`CLOSED` → `OPEN` after e.g. `50%` failure over `20` requests / `30s` window → `HALF_OPEN` probe after `30s`). | Fail fast with `ERR_UPSTREAM_TIMEOUT` (`503`); route payment checks to `verification_pending` fallback without hanging DB pools. |
| **Bulkhead Isolation** | Separate async worker pools/queues for (a) payment verify/recon, (b) SMS/email dispatch, (c) exports/imports. | Slow CSV export or SMS outage can **never** starve checkout or lab check-in endpoints. |
| **Graceful Degradation** | Payment webhook delay → background S2S verify polls; SMS outage → in-app + email fallback + Ops banner; PSP down → student sees calm *"Payments temporarily unavailable — your booking eligibility is saved"*. | **Never** mark a payment paid optimistically, and **never** show stale clinical results as newly authorised! |

### 3.1 Redacted Telemetry & Secrets Rules
- API keys, webhook secrets, SMTP passwords, and SFTP private keys reside strictly in cloud **Secret Manager / KMS** (referenced via env/vault handles, rotated on schedule and on staff exit, zero keys in Git or Markdown!).
- Adapter logs record `provider`, `operation`, `durationMs`, `httpStatus`, `correlationId`, and `retryAttempt` — **never** full authorization headers, phone numbers, email addresses, SMS body text, or raw payment tokens.

---

## 4. Contract Testing & Adapter Verification (`NFR-019`)

Before any adapter progresses from `sandbox` to `live`:
1. **Shared Port Conformance Suite:** Every `PaymentPort` adapter (Paystack, Monnify, Flutterwave, Remita) executes the **same** contract tests covering: initiate checkout, duplicate idempotency key, valid HMAC webhook, invalid HMAC webhook (`401`), duplicate webhook replay (no-op `200`), out-of-order webhook, S2S verify fallback, partial refund, and full refund.
2. **Recorded Fixture Testing:** Unit/CI tests run offline against scrubbed provider JSON fixtures — zero live network calls or live keys in CI.
3. **Fault-Injection Drills:** Staging chaos tests simulate PSP HTTP `500`/timeout, SMS DND rejection, and DB pool saturation to verify circuit-breaker trip, DLQ surfacing, and calm UI degradation.

---

## 5. Mandatory Activation Gate Checklist (Per External Integration)

No feature flag (`INT_*_ENABLED`) may flip to `true` in production until **all 7 gates** are signed off and archived:

- [ ] **1. Legal Authority & Scope:** Written confirmation of lawful basis under NDPA 2023 (and statutory mandate for any government/regulatory interface).
- [ ] **2. Executed Commercial Agreement & DPA:** Signed vendor contract, SLA, fee schedule, and Data Processing Agreement (including cross-border transfer assessment where servers sit outside Nigeria).
- [ ] **3. Technical Specification & Security Review:** Official current vendor API docs verified, webhook signing/replay rules validated, TLS 1.2+/1.3 confirmed, zero prohibited outbound PHI fields.
- [ ] **4. Provisioned Production Credentials:** Least-privilege live API keys / webhook secrets stored strictly inside KMS/Secret Manager (never email/chat/source control).
- [ ] **5. Sandbox & Contract Tests Green:** All conformance, replay, timeout, circuit-breaker, and DLQ tests passed and logged.
- [ ] **6. Monitoring & Runbook Ready:** Alert thresholds (error rate, DLQ depth, webhook signature failures, expiry warnings) wired to Ops/Security with rollback kill-switch verified (flag `→ false` cleanly!).
- [ ] **7. Governance Sign-Off:** Founder + Tech Lead (+ Legal/DPCO for `PII`/`SENSITIVE_HEALTH` integrations) approval recorded in Decision Register.

---

## 6. Cross-References

- Payment verification & gateway fee comparison: [`PAYMENT_ARCHITECTURE.md`](PAYMENT_ARCHITECTURE.md)
- API endpoint & webhook receiver contracts: [`API_SPECIFICATION.md`](API_SPECIFICATION.md)
- Error codes (`ERR_INTEGRATION_DISABLED`, `ERR_UPSTREAM_TIMEOUT`): [`API_ERROR_STANDARDS.md`](API_ERROR_STANDARDS.md)
