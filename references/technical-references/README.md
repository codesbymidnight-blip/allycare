# Ally Care — Technical Standards & Reference Index

| Field | Value |
|---|---|
| **Document ID** | `REF-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Sections 5–16) |
| **Dependencies** | [`../../docs/07-system-architecture/SYSTEM_ARCHITECTURE.md`](../../docs/07-system-architecture/SYSTEM_ARCHITECTURE.md), [`../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md`](../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md) |

> **URL & Verification Integrity Rule:** Per documentation governance rules, external URLs are **not hardcoded from memory or fabricated** here. Always verify live official documentation directly via each organisation's canonical domain or search before citing specific versioned pages inside engineering PRs or legal filings.

---

## 1. Core Data, Database & Caching Standards

| Reference | Issuing Body / Project | Official Spec / Doc Topic to Consult | Where Applied in Ally Care |
|---|---|---|---|
| **PostgreSQL 16 Documentation — Row Security Policies (`RLS`)** | PostgreSQL Global Development Group | `Row Security Policies`, `SET LOCAL`, `FORCE ROW LEVEL SECURITY`, `NOBYPASSRLS`, `FOR UPDATE`, `CONSTRAINT TRIGGER`, `PITR / WAL Archiving` | [`DATABASE_ARCHITECTURE.md`](../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md), [`MULTI_TENANCY_ARCHITECTURE.md`](../../docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) (`ADR-002`, `ADR-006`) |
| **PgBouncer Documentation** | PgBouncer Project | Transaction pooling mode restrictions & compatibility with transaction-local `SET LOCAL` parameters | [`DATABASE_ARCHITECTURE.md`](../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md) §2 |
| **Redis / Valkey Security & Persistence** | Redis / Linux Foundation Valkey | TLS configuration, ACLs, AOF persistence, eviction policy (`noeviction` mandatory for BullMQ queues!) | [`BACKGROUND_PROCESSING.md`](../../docs/07-system-architecture/BACKGROUND_PROCESSING.md), [`MULTI_TENANCY_ARCHITECTURE.md`](../../docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) |
| **BullMQ Documentation** | Taskforcesh / BullMQ | Job idempotency (`jobId`), retries, exponential backoff with jitter, rate limiters, concurrency, stalled-job recovery, failed/DLQ handling | [`BACKGROUND_PROCESSING.md`](../../docs/07-system-architecture/BACKGROUND_PROCESSING.md) (`ADR-005`) |

---

## 2. Security, Privacy & Identity Standards

| Reference | Issuing Body / Project | Official Spec / Doc Topic to Consult | Where Applied in Ally Care |
|---|---|---|---|
| **OWASP ASVS (Application Security Verification Standard) v4.0.3 / v5** | OWASP Foundation | **Level 2** baseline for healthcare/financial apps: Authentication (V2), Session Management (V3), Access Control (V4), Validation/Sanitisation (V5), Cryptography (V6), Logging (V7), Files (V12) | [`AUTHENTICATION_AND_AUTHORIZATION.md`](../../docs/07-system-architecture/AUTHENTICATION_AND_AUTHORIZATION.md), [`FILE_STORAGE_ARCHITECTURE.md`](../../docs/07-system-architecture/FILE_STORAGE_ARCHITECTURE.md) |
| **OWASP API Security Top 10 (2023)** | OWASP Foundation | BOLA/IDOR (API1), Broken Auth (API2), Property-Level AuthZ / Mass Assignment (API3), Unrestricted Resource Consumption (API4), BFLA (API5), SSRF (API7) | [`API_ARCHITECTURE.md`](../../docs/07-system-architecture/API_ARCHITECTURE.md), [`MULTI_TENANCY_ARCHITECTURE.md`](../../docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) |
| **OWASP Password Storage & MFA Cheat Sheets** | OWASP Foundation | `Argon2id` cost tuning, session cookie flags (`__Host-`, `HttpOnly`, `Secure`, `SameSite`), CSRF defences, TOTP replay mitigation | [`AUTHENTICATION_AND_AUTHORIZATION.md`](../../docs/07-system-architecture/AUTHENTICATION_AND_AUTHORIZATION.md) |
| **RFC 6238 — TOTP** | IETF | Time-Based One-Time Password Algorithm | [`AUTHENTICATION_AND_AUTHORIZATION.md`](../../docs/07-system-architecture/AUTHENTICATION_AND_AUTHORIZATION.md) §3 (`FR-002`) |
| **RFC 9457 — Problem Details for HTTP APIs** | IETF | Standardised machine-readable HTTP error payload conventions | [`API_ARCHITECTURE.md`](../../docs/07-system-architecture/API_ARCHITECTURE.md) §5 |
| **W3C WebAuthn (Level 2 / Passkeys)** | W3C | Future optional phishing-resistant MFA for `LAB`, `UNI`, `OPS`, and `QA` privileged roles | [`MOBILE_APPLICATION_DECISION.md`](../../docs/06-technology-strategy/MOBILE_APPLICATION_DECISION.md), [`AUTHENTICATION_AND_AUTHORIZATION.md`](../../docs/07-system-architecture/AUTHENTICATION_AND_AUTHORIZATION.md) |
| **NDPA 2023 & NDPC GAID** | Nigeria Data Protection Commission (NDPC) | Statutory Nigerian data protection framework, DPIA, lawful basis, cross-border transfers, data-subject rights *(confirm current text via qualified Nigerian counsel — see [`RESEARCH_SOURCE_REGISTER.md`](../../docs/01-market-research/RESEARCH_SOURCE_REGISTER.md))* | [`DEPLOYMENT_ARCHITECTURE.md`](../../docs/07-system-architecture/DEPLOYMENT_ARCHITECTURE.md) (`DEC-017`), [`MULTI_TENANCY_ARCHITECTURE.md`](../../docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) |

---

## 3. API, Framework & Web Platform Standards

| Reference | Issuing Body / Project | Official Spec / Doc Topic to Consult | Where Applied in Ally Care |
|---|---|---|---|
| **OpenAPI Specification `3.1.0`** | OpenAPI Initiative | JSON Schema 2020-12 compatibility, contract-first schema generation, security schemes, error envelopes | [`API_ARCHITECTURE.md`](../../docs/07-system-architecture/API_ARCHITECTURE.md), [`FRONTEND_ARCHITECTURE.md`](../../docs/07-system-architecture/FRONTEND_ARCHITECTURE.md) |
| **Next.js App Router Documentation** | Vercel / Next.js | Server vs Client Components, Route Groups, Middleware/Proxy headers, CSP nonces, Web App Manifest, Service Worker integration | [`FRONTEND_ARCHITECTURE.md`](../../docs/07-system-architecture/FRONTEND_ARCHITECTURE.md), [`MOBILE_APPLICATION_DECISION.md`](../../docs/06-technology-strategy/MOBILE_APPLICATION_DECISION.md) |
| **NestJS + Fastify Adapter Documentation** | NestJS / Fastify | Module encapsulation, Dependency Injection, Fastify adapter setup, Guards/Interceptors/Pipes, raw-body webhook verification | [`BACKEND_ARCHITECTURE.md`](../../docs/07-system-architecture/BACKEND_ARCHITECTURE.md) (`ADR-003`) |
| **Drizzle ORM / Prisma ORM Docs** | Drizzle Team / Prisma | Parameterised queries, transactions, composite foreign keys, pairing ORM schemas cleanly with raw SQL RLS & trigger migrations | [`TECH_STACK_RECOMMENDATION.md`](../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md), [`DATABASE_ARCHITECTURE.md`](../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md) |
| **RFC 9562 — UUIDv7** | IETF | Time-ordered opaque UUID layout for index-friendly primary keys avoiding sequential enumeration | [`DATABASE_ARCHITECTURE.md`](../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md) §6 |
| **ISO 8601 (UTC) & IANA `Africa/Lagos`** | ISO / IANA Time Zone DB | Canonical UTC storage (`Z`) with explicit West Africa Time (`WAT`, `UTC+1`) user display | [`API_ARCHITECTURE.md`](../../docs/07-system-architecture/API_ARCHITECTURE.md), [`DATABASE_ARCHITECTURE.md`](../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md) (`NFR-021`) |

---

## 4. Accessibility, Observability & Testing References

| Reference | Issuing Body / Project | Official Spec / Doc Topic to Consult | Where Applied in Ally Care |
|---|---|---|---|
| **WCAG 2.2 Level AA** | W3C WAI | Contrast (`1.4.3`, `1.4.11`), Reflow (`1.4.10`), Target Size Minimum (`2.5.8`), Accessible Authentication (`3.3.8`), Focus Not Obscured (`2.4.11`) | [`FRONTEND_ARCHITECTURE.md`](../../docs/07-system-architecture/FRONTEND_ARCHITECTURE.md), [`../../docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md`](../../docs/05-brand-and-design/ACCESSIBILITY_GUIDELINES.md) (`NFR-014`) |
| **OpenTelemetry Specification** | CNCF OpenTelemetry | Node.js SDK auto-instrumentation, W3C `traceparent` propagation, attribute sanitisation (stripping SQL bind params/PII) | [`OBSERVABILITY_ARCHITECTURE.md`](../../docs/07-system-architecture/OBSERVABILITY_ARCHITECTURE.md) |
| **Pino Logger Redaction Docs** | Pino Project | Fast JSON logging, declarative path redaction (`redact.paths` + `censor`), stdout streaming | [`OBSERVABILITY_ARCHITECTURE.md`](../../docs/07-system-architecture/OBSERVABILITY_ARCHITECTURE.md) §2 |
| **Sentry Scrubbing & Privacy Docs** | Sentry | `beforeSend` event sanitisation, `sendDefaultPii: false`, disabling session replay on health/auth pages | [`OBSERVABILITY_ARCHITECTURE.md`](../../docs/07-system-architecture/OBSERVABILITY_ARCHITECTURE.md) §5 |
| **ClamAV Daemon Scanning Guide** | Cisco Talos / ClamAV | Containerised `clamd` stream scanning (`INSTREAM`) for quarantine upload verification | [`FILE_STORAGE_ARCHITECTURE.md`](../../docs/07-system-architecture/FILE_STORAGE_ARCHITECTURE.md) §2 |
| **k6 Load Testing & Playwright + axe-core** | Grafana Labs / Microsoft / Deque | Reproducible `500`-session / `100–200 req/s` load profiles, final-slot contention scripts, E2E + automated WCAG scans | [`TECH_STACK_RECOMMENDATION.md`](../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md), [`DEPLOYMENT_ARCHITECTURE.md`](../../docs/07-system-architecture/DEPLOYMENT_ARCHITECTURE.md) |
| **C4 Model for Software Architecture** | Simon Brown | Context, Container, Component, and Deployment abstraction levels | [`SYSTEM_ARCHITECTURE.md`](../../docs/07-system-architecture/SYSTEM_ARCHITECTURE.md) §2 |
| **Architectural Decision Records (ADR)** | Michael Nygard Convention | Lightweight `Status / Context / Decision / Alternatives / Consequences` records | [`ARCHITECTURE_DECISION_RECORDS.md`](../../docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) |

---

## 5. Nigerian Payment PSP Integration Docs (Verify Live Per Contract)

Before activating any payment adapter (`ADR-009`, `NFR-019`), obtain the **current official developer documentation, sandbox credentials, webhook HMAC spec, and settlement reconciliation API spec** directly from the contracted licensed PSP:
- **Paystack** — verify webhook `x-paystack-signature` (HMAC-SHA512), transaction verify endpoint, split/subaccount terms, refund API.
- **Monnify** — verify webhook signature header, reserved/virtual account & checkout flows, settlement reporting API.
- **Flutterwave** — verify webhook hash verification, server-side transaction verify endpoint, split payments, refund API.
- **Remita** — verify institutional/TSA invoicing requirements where mandated by public federal universities, RRR status verification, reconciliation reports.

*(Note: Verify Nigerian regulatory licensing and PCI-DSS status of any selected PSP directly prior to signing a production agreement.)*
