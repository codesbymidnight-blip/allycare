# Ally Care — Architecture Decision Records (`ADR-001` – `ADR-012`)

| Field | Value |
|---|---|
| **Document ID** | `ARC-002` |
| **Status** | `PROPOSED` (Pending Founder & Technical Lead Sign-Off) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Sections 1, 5–14, 16, 18) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Governance Rule:** Every ADR below starts in status **`PROPOSED`**. Moving an ADR to `APPROVED` requires Technical Lead and Founder sign-off before Phase 2 repository scaffolding begins. Superseding an `APPROVED` ADR creates a new numbered ADR (`ADR-013+`) referencing the replaced record—never silent overwrites.

---

## ADR Summary Index

| ID | Decision Title | Status | Key Linked `DEC` / `NFR` |
|---|---|---|---|
| `ADR-001` | Modular Monolith Over Microservices | `PROPOSED` | `NFR-018` |
| `ADR-002` | PostgreSQL 16 as System of Record + RLS Defence-in-Depth | `PROPOSED` | `NFR-001`, `NFR-010`, `NFR-013` |
| `ADR-003` | TypeScript End-to-End (`Next.js` + `NestJS` vs `Fastify`) | `PROPOSED` | `DEC-013`, `NFR-018` |
| `ADR-004` | Mobile-First Responsive Web + Selective PWA Over Native Apps | `PROPOSED` | `DEC-012`, `NFR-015` |
| `ADR-005` | Redis + BullMQ Durable Queues + Transactional Outbox | `PROPOSED` | `NFR-012`, `NFR-016` |
| `ADR-006` | Multi-Tenant Row-Scoped Isolation (`tenant_id` + Composite FKs + RLS) | `PROPOSED` | `NFR-001` |
| `ADR-007` | Server-Side RBAC + Contextual ABAC + Purpose-Gated Clinical Access | `PROPOSED` | `FR-004`, `FR-050`, `FR-055` |
| `ADR-008` | Immutable Double-Entry Financial Ledger (Kobo Integer Minor Units) | `PROPOSED` | `FR-043`, `NFR-011`, `NFR-017` |
| `ADR-009` | Adapter-Based, Feature-Flagged External Integrations | `PROPOSED` | `NFR-019` |
| `ADR-010` | Private Encrypted S3-Compatible Object Storage + Malware Scan + Signed URLs | `PROPOSED` | `FR-021`, `FR-051`, `NFR-002` |
| `ADR-011` | Dashboard Read Models / Summary Tables & Scoped Caching | `PROPOSED` | `FR-048`, `NFR-007`, `NFR-009` |
| `ADR-012` | Defer Kubernetes, Kafka, and Data Warehouse Until Measured Triggers Fire | `PROPOSED` | `NFR-018` |

---

## `ADR-001`: Modular Monolith Over Microservices

- **Status:** `PROPOSED`
- **Context:** Ally Care is built by a bootstrapped team serving an initial single-institution pilot while covering 12 tightly coupled clinical, scheduling, consent, finance, and audit domains (`SRC-001` §§1, 5, 7). Microservices introduce network latency, distributed transactions, split schemas, operational toil, and higher hosting costs.
- **Decision:** Implement all 12 domain modules inside **one modular monolith API codebase** with strict folder/module boundaries, explicit public application-service contracts, zero circular imports, and a separate stateless worker runtime executing background jobs from the same codebase.
- **Alternatives Considered:**
  - *Microservices per domain* — Rejected: premature operational burden; makes ACID transactions across booking + payment + audit + outbox fragile.
  - *Unstructured monolith (flat MVC)* — Rejected: quickly tangles clinical, finance, and tenant logic, increasing cross-tenant leak risk.
  - *Serverless-only functions (FaaS)* — Rejected: harder connection-pool governance for PostgreSQL RLS, cold-start latency spikes, and weaker stateful queue control.
- **Consequences:**
  - *Positive:* Single atomic ACID transactions; fast local dev & E2E testing; low hosting cost; clean future extraction seam if a module (e.g., notifications or reporting) genuinely outgrows the monolith.
  - *Negative:* Requires discipline (automated import-boundary lint rules in CI) to stop developers shortcutting across module internals; all modules share one scaling unit for HTTP requests.

---

## `ADR-002`: PostgreSQL 16 as System of Record + RLS Defence-in-Depth

- **Status:** `PROPOSED`
- **Context:** Screening lifecycles, double-entry financial journals, final-slot booking contention (`NFR-010`), immutable result corrections (`FR-038`), and multi-tenant isolation (`NFR-001`) require strict ACID transactions, strong relational constraints, row-level locking, and native Row-Level Security (RLS).
- **Decision:** Use **PostgreSQL 16** (managed service in production) as the sole authoritative system of record, using strict foreign keys, `CHECK` constraints, `UNIQUE` idempotency constraints, append-only triggers/permissions on audit/results/ledger tables, and RLS policies as defence-in-depth behind application authorisation.
- **Alternatives Considered:**
  - *MongoDB / NoSQL document store* — Rejected: weaker multi-document ACID ergonomics for double-entry ledgers and relational composite tenant keys.
  - *MySQL 8* — Rejected: lacks native PostgreSQL-grade Row-Level Security policies and partial/expression indexing flexibility.
  - *Supabase managed BaaS client-side queries* — Rejected: Ally Care prohibits direct browser-to-DB access (`SRC-001` §5); all access routes strictly through our server API.
- **Consequences:**
  - *Positive:* Mature, widely understood in Nigeria; battle-tested reliability; transactional safety; seamless RLS + `FOR UPDATE` locking; point-in-time recovery (PITR).
  - *Negative:* Requires disciplined connection pooling, PgBouncer transaction-mode awareness for RLS session variables (`SET LOCAL`), and careful migration hygiene (expand-and-contract).

---

## `ADR-003`: TypeScript End-to-End (`Next.js` + `NestJS` vs Modular `Fastify`)

- **Status:** `PROPOSED`
- **Context:** A small bootstrapped team benefits strongly from a single language across web frontend, REST API, background workers, shared OpenAPI types, and validation schemas—minimising context switching and broadening hiring availability in Nigeria's JavaScript/TypeScript ecosystem.
- **Decision:** Standardise on **TypeScript (strict mode)** end-to-end: **Next.js (App Router)** for web workspaces + **NestJS (on Fastify HTTP adapter)** for the modular monolith API and workers.
  - *Trade-off noted (`NestJS` vs bare modular `Fastify`):* Bare `Fastify` has slightly leaner boilerplate and faster raw micro-benchmark throughput, whereas **`NestJS` adds opinionated module encapsulation, dependency injection, guards/interceptors, built-in OpenAPI decorators, and standardised structure** that actively enforces our 12-module boundaries (`ADR-001`) across future contributors. Using **NestJS with the Fastify adapter** captures structured DI governance plus Fastify's performance profile.
- **Alternatives Considered:**
  - *Bare Fastify* — Viable alternative if the founding engineer strongly prefers minimal abstractions; requires manually wiring module boundaries, DI, and lifecycle hooks.
  - *Python (`Django` / `FastAPI`) backend + TypeScript frontend* — Rejected: splits language, tooling, validation schemas, and hiring profile across two ecosystems for a small team.
  - *Go backend + TypeScript frontend* — Rejected: higher initial domain modelling time and smaller local hiring pool vs TypeScript for rich multi-tenant SaaS workflows.
- **Consequences:**
  - *Positive:* Shared validation/DTO contracts via OpenAPI 3.1; fast onboarding; rich mature ecosystem for security, testing, and BullMQ.
  - *Negative:* Runtime memory footprint higher than Go; NestJS decorators require consistent engineering conventions to avoid over-abstraction.

---

## `ADR-004`: Mobile-First Responsive Web + Selective PWA Over Native Apps

- **Status:** `PROPOSED` (`DEC-012`)
- **Context:** Students interact episodically on mid-range/entry Android phones with limited storage and metered data; staff use desktop/tablet workbenches. Full rationale and weighted decision matrix appear in [`../06-technology-strategy/MOBILE_APPLICATION_DECISION.md`](../06-technology-strategy/MOBILE_APPLICATION_DECISION.md).
- **Decision:** Deliver **one mobile-first responsive web platform with selective PWA enhancements** (manifest, static shell caching only, zero clinical data in Service Worker cache, camera QR fallback, optional Web Push complemented by mandatory SMS/email).
- **Alternatives Considered:** React Native / Expo, Flutter, and separate native Kotlin + Swift apps — all rejected for MVP due to install friction, 2.2×–4.0× maintenance cost, and app-store policy risk.
- **Consequences:**
  - *Positive:* Lowest cost, zero install friction, instant security patching, API-ready for future companion apps.
  - *Negative:* No persistent offline clinical record access (intentionally forbidden for clinical safety); iOS Web Push requires Home Screen install.

---

## `ADR-005`: Redis + BullMQ Durable Queues + Transactional Outbox

- **Status:** `PROPOSED`
- **Context:** Notifications, PSP webhook follow-up, settlement reconciliation, malware scanning, large async exports, credential expiry reminders, and summary read-model refreshes must run reliably **outside** HTTP request threads without dropping events if Redis blips or API crashes mid-transaction.
- **Decision:** Implement the **Transactional Outbox pattern** in PostgreSQL (writing domain mutation + `outbox_events` row atomically in the same ACID transaction) paired with a lightweight Outbox Publisher pushing jobs into **Redis 7 + BullMQ** durable queues with bounded concurrency, exponential backoff + jitter, idempotent job consumers, and Dead-Letter Queues (DLQ).
- **Alternatives Considered:**
  - *Direct in-process `setTimeout` / fire-and-forget promises* — Rejected: silently drops critical notifications/refunds on restart.
  - *Direct enqueue to Redis inside HTTP handler without Outbox* — Rejected: dual-write race condition (DB commits while Redis fails, or vice versa).
  - *Apache Kafka / RabbitMQ* — Rejected: unnecessary operational complexity for MVP volume (`ADR-012`).
- **Consequences:**
  - *Positive:* At-least-once delivery guarantee; durable recovery across crashes; transparent retry/DLQ visibility inside `SCR-OPS-09`.
  - *Negative:* Consumers **must** be strictly idempotent; requires an additional Redis service and outbox cleanup retention job.

---

## `ADR-006`: Multi-Tenant Row-Scoped Isolation (`tenant_id` + Composite FKs + RLS)

- **Status:** `PROPOSED`
- **Context:** Ally Care hosts independent tertiary institutions on shared infrastructure. Cross-tenant exposure of health or identity data carries catastrophic reputational and NDPA 2023 liability (`NFR-001`).
- **Decision:** Use a **pooled schema** where every institution-owned table carries an immutable non-null **`tenant_id`**, foreign keys include **`(tenant_id, entity_id)` composite keys** to block cross-tenant joins at DB level, and **PostgreSQL RLS** enforces active tenant/provider scope set via `SET LOCAL` inside every transaction.
- **Alternatives Considered:**
  - *Database-per-tenant* — Rejected: excessive connection-pool fragmentation, expensive managed DB costs, painful migrations across dozens of campuses for a bootstrapped team.
  - *Schema-per-tenant* — Rejected: migration bloat, ORM friction, and poor observability at scale.
  - *Application `WHERE` clauses only (no RLS)* — Rejected: single forgotten clause leaks cross-tenant records.
- **Consequences:**
  - *Positive:* Single schema to migrate and monitor; lowest hosting cost; triple-layer defence (API AuthZ + composite FK + PostgreSQL RLS).
  - *Negative:* Cross-tenant Partner Lab assignment grants and Ops/QA global audit reads require carefully designed, separately tested RLS policies and dedicated security test suites (`TC-SEC`).

---

## `ADR-007`: Server-Side RBAC + Contextual ABAC + Purpose-Gated Clinical Access

- **Status:** `PROPOSED`
- **Context:** Simple role checks (e.g., `role == 'UNI_ADMIN'`) are insufficient for healthcare coordination. Clinical access depends on tenant, programme, assigned lab, practitioner credential expiry (`FR-022`), workflow state, dual-control separation (`FR-036`), and documented purpose (`FR-050`, `FR-055`).
- **Decision:** Enforce a **deny-by-default policy evaluation pipeline** combining RBAC (coarse workspace/action rights) with contextual ABAC attributes (active tenant, active lab assignment, credential validity, record ownership, workflow state, MFA status, declared access purpose, break-glass TTL).
- **Alternatives Considered:**
  - *Simple RBAC roles only* — Rejected: risks granting general admins or unassigned labs overly broad clinical access.
  - *External policy engine (OPA / SpiceDB) at launch* — Rejected: premature infrastructure hop for MVP rule count; central policy module inside `M01` can later export rules to OPA if complexity warrants.
- **Consequences:**
  - *Positive:* Satisfies strict non-negotiable separation of duties and purpose-gated audit rules; centrally unit-testable.
  - *Negative:* Every new endpoint must explicitly declare its policy guard; CI tests verify zero unguarded authenticated routes exist.

---

## `ADR-008`: Immutable Double-Entry Financial Ledger (Kobo Integer Minor Units)

- **Status:** `PROPOSED`
- **Context:** Payments involve multi-party splits (gross charge, taxes, gateway fee, partner lab payable, Ally Care coordination fee, institution allocation) plus partial/full refunds and PSP reconciliation (`FR-040`–`FR-044`). Floating-point math causes rounding drift; mutable balance columns erase audit evidence.
- **Decision:** Store **all monetary values strictly as `BIGINT` integer minor units (kobo)** (zero floats/decimals in app math; percentage splits stored in integer basis points `bps` summing to `10,000`). Record all financial movements as **immutable balanced double-entry journal postings (`SUM(debits) == SUM(credits)`)**; corrections/refunds create compensating reversal journals linked to the original journal ID.
- **Alternatives Considered:**
  - *Single mutable `payments` table with `status` and `balance` float* — Rejected: un-auditable, vulnerable to rounding drift and race conditions.
  - *External ERP/accounting SaaS as primary ledger* — Rejected: network latency and sync failure risks during real-time checkout/refund flows; accounting SaaS exports downstream later.
- **Consequences:**
  - *Positive:* Audit-ready zero-variance reconciliation; eliminates odd-kobo rounding bugs; enforces outcome-independent fee transparency (`SRC-001` §3).
  - *Negative:* Slightly steeper domain modelling upfront; finance UI aggregates require clean read views over journal lines.

---

## `ADR-009`: Adapter-Based, Feature-Flagged External Integrations

- **Status:** `PROPOSED`
- **Context:** Nigeria has multiple licensed PSPs (Paystack, Monnify, Flutterwave, Remita), multiple SMS/email gateways, and evolving future SIS/LIS possibilities—while government portals (NDLEA/FME) have **no approved integration** (`SRC-001` §§2, 13; `NFR-019`).
- **Decision:** Define **typed domain port interfaces** (`PaymentProviderPort`, `EmailAdapterPort`, `SmsAdapterPort`, `ObjectStoragePort`, `MalwareScannerPort`, plus stubbed interfaces with NO mock endpoints for unapproved future SIS/LIS). Provider selection is config/environment-driven and **gated behind explicit feature flags defaulting strictly to `false`** for unapproved integrations.
- **Alternatives Considered:**
  - *Direct PSP SDK imports inside domain services* — Rejected: vendor lock-in and painful contract switching if a university requires Remita or Monnify.
- **Consequences:**
  - *Positive:* Zero lock-in; fast deterministic automated tests using sandbox/in-memory adapters; impossible to accidentally activate unapproved external calls.
  - *Negative:* Minor interface boilerplate for each provider capability.

---

## `ADR-010`: Private Encrypted S3-Compatible Object Storage + Malware Scan + Signed URLs

- **Status:** `PROPOSED`
- **Context:** Partner lab licences, QC/EQA evidence, bulk roster imports, and async compliance exports must never sit in public buckets, on API local ephemeral disks, or behind permanent guessable URLs (`FR-021`, `FR-051`, `NFR-002`).
- **Decision:** Store all uploaded/generated files in **private, encrypted S3-compatible object storage** (zero public ACLs, opaque UUID keys scoped by tenant/provider prefix). Uploads land in a **quarantine prefix**, pass MIME/magic-byte + size validation + async malware scanning before promotion to active prefix. Downloads require a live **server-side AuthZ + audit check** before minting a **short-lived (e.g., 60–300s) expiring signed URL**.
- **Alternatives Considered:**
  - *Store binaries as PostgreSQL `BYTEA` blobs* — Rejected: inflates DB size, backup times, and pool saturation.
  - *Local server filesystem* — Rejected: breaks horizontal stateless API scaling (`NFR-018`) and risks data loss on container restart.
- **Consequences:**
  - *Positive:* Stateless servers; encrypted at rest; strong malware & exfiltration defence; works across AWS S3, Cloudflare R2, Backblaze B2, DigitalOcean Spaces, or regional S3-compatible hosts.
  - *Negative:* Adds async scan-status UX (`pending_scan` → `clean` / `quarantined`) for document uploads.

---

## `ADR-011`: Dashboard Read Models / Summary Tables & Scoped Caching

- **Status:** `PROPOSED`
- **Context:** Naive dashboards running 10–15 unindexed `COUNT(*)` / `GROUP BY` queries per card cripple PostgreSQL at `10,000+` student cohorts (`NFR-009`), while generic caching risks leaking one tenant's data into another's view (`NFR-001`).
- **Decision:** Expose **one role-specific dashboard bootstrap endpoint per workspace** backed by pre-indexed PostgreSQL summary tables / materialised read models refreshed incrementally via workers, paired with short-TTL **Redis caching keyed strictly by `tenant:role:scope:filterHash`**. Every aggregate payload includes `last_updated_at`, explicit `denominator`, and server-applied `k`-suppression markers (`FR-048`, `FR-049`).
- **Alternatives Considered:**
  - *Direct live aggregation queries per card* — Rejected: degrades rapidly under concurrent dashboard refreshes during campus peaks.
  - *Separate OLAP database (ClickHouse/BigQuery)* — Rejected: premature infrastructure overhead (`ADR-012`).
- **Consequences:**
  - *Positive:* Fast predictable dashboard p95 latency; explicit honest freshness metadata; safe multi-tenant cache isolation.
  - *Negative:* Summary metrics are near-real-time (bounded lag communicated clearly in UI), never falsely claimed instantaneous.

---

## `ADR-012`: Defer Kubernetes, Kafka, and Data Warehouse Until Measured Triggers Fire

- **Status:** `PROPOSED`
- **Context:** Bootstrapped startups frequently stall shipping value by operating enterprise infrastructure built for 1,000× their actual load (`SRC-001` §1).
- **Decision:** Explicitly **prohibit Kubernetes, service meshes, Kafka/Pulsar, Elasticsearch clusters, and cloud data warehouses** for MVP and early pilot. Deploy stateless API + worker containers on managed PaaS / container runtime with managed PostgreSQL + Redis + S3 storage.
- **Measured Re-Evaluation Triggers:**
  - *Container Orchestration (EKS/GKE/AKS):* > 8–10 independently scaled services or multi-region active-active contractual SLA.
  - *Event Streaming (Kafka):* Sustained > 5,000–10,000 domain events/sec or multiple independent analytics consumers needing long replay logs.
  - *Dedicated Data Warehouse:* Multi-year cross-institution historical datasets exceeding practical PostgreSQL read-replica/partitioned summary performance (e.g., > 50–100M screening/audit rows or heavy ad-hoc BI workloads).
- **Alternatives Considered:** Ad-hoc early adoption of enterprise cloud stacks — Rejected due to fixed ops cost, security misconfiguration risk, and slow delivery.
- **Consequences:**
  - *Positive:* Maximum focus on clinical correctness, security, and pilot speed; dramatically lower monthly cloud burn.
  - *Negative:* Must keep containers 12-factor / stateless and infrastructure documented so future migration remains clean if triggers fire.
