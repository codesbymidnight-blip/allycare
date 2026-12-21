# Ally Care — System Architecture Overview

| Field | Value |
|---|---|
| **Document ID** | `ARC-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Technical Architecture Lead |
| **Source References** | `SRC-001` (Sections 1, 3–7, 10–14, 16), `SRC-002` |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/WORKFLOW_SPECIFICATIONS.md`](../04-user-experience/WORKFLOW_SPECIFICATIONS.md), [`../06-technology-strategy/MOBILE_APPLICATION_DECISION.md`](../06-technology-strategy/MOBILE_APPLICATION_DECISION.md) |

> **Architecture Posture (`VERIFIED` from `SRC-001` §1 & §5):** Ally Care is designed as a **clean, modular monolith** with stateless horizontal API instances, separate durable background worker processes, PostgreSQL 16 as system of record with Row-Level Security (RLS) defence-in-depth, Redis + BullMQ queues, private S3-compatible object storage, and adapter-isolated external integrations. Concrete vendor selections are `PROPOSED` in [`TECH_STACK_RECOMMENDATION.md`](TECH_STACK_RECOMMENDATION.md) (`DEC-013`).

---

## 1. Architectural Principles & Non-Negotiable Constraints

1. **Modular Monolith First (`ADR-001`, `NFR-018`):** All 12 domain modules live in one well-structured repository and deployable API unit with strict compile-time module boundaries. **No microservices** until measured team/scaling bottlenecks demand extraction.
2. **Server-Side Authority (`NFR-020`):** Tenancy, RBAC/ABAC, pricing, small-group suppression (`k`), dual-control approvals, and Stage 1–9 workflow state transitions are enforced **exclusively server-side**. UI hiding is never a security control.
3. **Defence-in-Depth Multi-Tenancy (`ADR-006`, `NFR-001`):** Institution-as-tenant isolation spans Edge → API → Application Service → DB composite keys → PostgreSQL RLS → Cache Keys → Queue Payloads → Storage Prefixes → Exports.
4. **Clinical & Financial Integrity (`SRC-001` §§3, 9):**
   - Partner labs retain clinical, validation, and release responsibility.
   - Preliminary positives are `presumptive` and route to confirmatory testing (`GC-MS` / `LC-MS/MS`).
   - **Zero** automated expulsion, admission denial, clearance blocking, or disciplinary webhooks exist.
   - **Zero** outcome-linked fees or splits; **immutable double-entry ledger** in integer kobo (`ADR-008`).
   - Authorised results and audit records are **append-only** (amendments create version `v+1`).
5. **Adapter-Isolated, Feature-Flagged Integrations (`ADR-009`, `NFR-019`):** Zero hardcoded government/NDLEA/FME integrations and zero single-PSP lock-in.

### 1.1 Explicit Premature-Complexity Prohibitions (`ADR-012`)

The following technologies are **PROHIBITED for MVP and early pilot** unless formally approved after meeting measured trigger thresholds:

- **No Kubernetes / container orchestration meshes** (Istio, Envoy sidecars, multi-cluster GitOps) — use managed container platform / PaaS with stateless horizontal replicas.
- **No Microservices** — avoid distributed transactions, network hops, and split-database consistency bugs for a bootstrapped team.
- **No Apache Kafka / Pulsar** — Redis + BullMQ paired with a PostgreSQL Transactional Outbox easily sustains pilot and growth workloads (`500` concurrent / `100–200 req/s` provisional profile).
- **No Dedicated Data Warehouse / Lakehouse** (Snowflake, BigQuery, Redshift, Airflow) — PostgreSQL summary tables/materialised read models cover institutional aggregate reporting cleanly at `10,000+` students per cohort.

---

## 2. C4 Diagrams

### 2.1 Level 1 — System Context Diagram

```mermaid
flowchart TD
    STU["Student<br/>(Mobile-First Web / PWA)"]
    LAB["Partner Lab Staff & MLS<br/>(Independent Accredited Lab)"]
    UNI["University Admins &<br/>Authorised Clinical Lead"]
    OPS["Ally Care Operations,<br/>Finance & Support"]
    QA["Quality, Compliance &<br/>Audit Reviewers"]

    AC["Ally Care Platform<br/>(Coordination Only — NOT a Lab<br/>or Diagnostic Authority)"]

    PSP["Licensed Nigerian PSP<br/>(Hosted Checkout + Signed Webhooks)<br/>[Adapter-Isolated]"]
    MSG["Email & SMS Gateways<br/>(Privacy-Safe Alerts Only)<br/>[Adapter-Isolated]"]
    REF["Future SIS / LIS / ID<br/>(Feature-Flagged OFF Until Approved)"]

    STU -->|"Verify, Consent, Pay, Book, View Result"| AC
    LAB -->|"Check-In, Specimen Custody, Result Entry, MLS Authorise"| AC
    UNI -->|"Manage Cohorts, Approve Programmes, Aggregate Reports"| AC
    OPS -->|"Onboard Tenants/Labs, Exceptions, Finance Ledger"| AC
    QA -->|"Credential Review, QC/CAPA, Read-Only Audit"| AC

    AC <-->|"HTTPS Hosted Checkout / Signed Webhook Verify"| PSP
    AC -->|"TLS API (Zero Clinical Values in Payloads)"| MSG
    AC -. "Disabled by Default (NFR-019)" .-> REF
```

*(Note: Zero NDLEA, Federal Ministry of Education, or government portal links exist in this architecture.)*

---

### 2.2 Level 2 — Container Diagram

```mermaid
flowchart TD
    USR["Browsers & Mobile Devices<br/>(5 Role Workspaces + Public Shell)"]

    EDGE["Edge Layer<br/>(TLS 1.3 + WAF + CDN + Rate Limiter)"]
    WEB["Web Frontend Container<br/>(Next.js App Router — SSR/Static + Selective PWA)<br/>Zero DB Access / Zero Secrets"]
    API["Modular Monolith API Container<br/>(Stateless REST /api/v1 + OpenAPI 3.1)<br/>Horizontally Scalable"]
    WRK["Background Worker Container(s)<br/>(BullMQ Consumers + Outbox Publisher + Cron)<br/>Independently Scaled"]

    DB[("PostgreSQL 16 (Primary)<br/>System of Record + RLS + Ledger +<br/>Audit Log + Transactional Outbox")]
    REDIS[("Redis 7<br/>BullMQ Queues + Scoped Cache +<br/>Rate Limit Counters")]
    OBJ[("Private S3-Compatible Object Storage<br/>Encrypted Lab Evidence & Async Exports<br/>(No Public ACLs)")]
    OBS["Observability Stack<br/>(Pino JSON Logs + OpenTelemetry +<br/>Metrics + Sentry Errors)"]

    PSP["External Payment PSP"]
    COM["External Email / SMS Providers"]

    USR -->|"HTTPS"| EDGE
    EDGE --> WEB
    EDGE -->|"/api/v1/*"| API
    WEB -->|"Typed REST Calls (Session Cookie)"| API

    API -->|"Pooled SQL + RLS Context"| DB
    API -->|"Cache + Enqueue + Rate Limit"| REDIS
    API -->|"Signed URL Mint (After AuthZ)"| OBJ
    API -->|"Telemetry (Redacted)"| OBS

    WRK -->|"Claim Outbox + Domain Updates"| DB
    WRK -->|"Consume Queues + Retries + DLQ"| REDIS
    WRK -->|"Malware Scan + Export Write"| OBJ
    WRK -->|"HTTPS Adapter Calls"| PSP
    WRK -->|"HTTPS Adapter Calls"| COM
    WRK -->|"Telemetry (Redacted)"| OBS

    PSP -->|"Signed HMAC Webhook"| EDGE
```

---

### 2.3 Level 3 — Modular Monolith Component Diagram (12 Domain Modules)

```mermaid
flowchart LR
    subgraph GW["API Transport Layer"]
        MW["Middleware Pipeline:<br/>Correlation ID · AuthN · MFA ·<br/>Active Context · RBAC/ABAC · Rate Limit ·<br/>Idempotency · Validation · Error Handler"]
    end

    subgraph CORE["Platform & Governance Core"]
        M01["M01 Identity &<br/>Membership"]
        M02["M02 Tenant &<br/>Institution"]
        M12["M12 Quality, Support<br/>& Audit"]
    end

    subgraph PROG["Programme & Onboarding"]
        M03["M03 Programme<br/>Management"]
        M04["M04 Student<br/>Onboarding"]
        M05["M05 Provider<br/>Network"]
    end

    subgraph CLIN["Coordination & Clinical Workflow"]
        M06["M06 Scheduling"]
        M07["M07 Screening<br/>Coordination"]
        M08["M08 Results<br/>(Immutable)"]
    end

    subgraph SUPP["Commercial, Comms & Insights"]
        M09["M09 Finance &<br/>Double-Entry Ledger"]
        M10["M10 Communications<br/>(Privacy-Safe)"]
        M11["M11 Dashboards &<br/>Reports (k-Suppressed)"]
    end

    subgraph INF["Infrastructure & Outbound Adapters"]
        OUT["Transactional Outbox<br/>& Event Dispatcher"]
        ADP["Typed Ports & Adapters<br/>(PSP · Email · SMS · S3 · Scanner)"]
    end

    MW --> CORE
    MW --> PROG
    MW --> CLIN
    MW --> SUPP

    PROG --> CORE
    CLIN --> PROG
    CLIN --> CORE
    M09 --> PROG
    M09 --> CORE
    M11 --> CLIN
    M11 --> M09
    M10 --> OUT
    M08 --> OUT
    M09 --> OUT
    M07 --> OUT
    OUT --> ADP
```

*(Detailed module ownership, allowed import graph, and zero-circular-dependency rules are defined in [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md).)*

---

### 2.4 Level 4 — Deployment Topology Overview

```mermaid
flowchart LR
    DEV["Local Dev<br/>(Synthetic Seeds Only)"] -->|"PR + CI Gates"| STG["Staging / Demo Env<br/>(Prod-Like + SYNTHETIC Banner)"]
    STG -->|"Approved Release +<br/>Migration Expand-Contract"| PROD["Production Env<br/>(Managed Cloud — Residency DEC-017)"]

    subgraph P["Production Runtime Boundary"]
        LB["TLS 1.3 + WAF + Load Balancer"]
        A1["API Replica 1..N (Stateless)"]
        W1["Worker Replica 1..N (BullMQ)"]
        PG[("Managed PostgreSQL 16<br/>Automated Encrypted Backups + PITR")]
        RD[("Managed Redis 7<br/>TLS + Auth")]
        S3[("Private Object Bucket<br/>AES-256 / KMS + Versioning")]
    end

    PROD --- P
    LB --> A1
    A1 --> PG
    A1 --> RD
    A1 --> S3
    W1 --> PG
    W1 --> RD
    W1 --> S3
```

*(Full CI/CD, zero-downtime migration strategy, DR drills, and residency options are detailed in [`DEPLOYMENT_ARCHITECTURE.md`](DEPLOYMENT_ARCHITECTURE.md).)*

---

## 3. Ten Clean-Architecture Layers (`SRC-001` §5)

Every request and background task traverses these cleanly separated layers:

| # | Layer | Responsibility | Key Rules & Linked Doc |
|---:|---|---|---|
| **1** | **Edge** | TLS 1.3 termination, HSTS, WAF rules, DDoS/rate limiting, CDN static caching, security headers. | Reject plain HTTP; strip untrusted proxy headers ([`DEPLOYMENT_ARCHITECTURE.md`](DEPLOYMENT_ARCHITECTURE.md)). |
| **2** | **Web Clients** | 5 role-specific workspaces + public shell (Next.js App Router + Selective PWA). | Presentation & accessibility only; zero direct DB access, zero hidden business rules ([`FRONTEND_ARCHITECTURE.md`](FRONTEND_ARCHITECTURE.md)). |
| **3** | **API Layer** | Versioned REST (`/api/v1`), OpenAPI 3.1 contract validation, auth/MFA/RBAC guards, idempotency, rate limits, error envelope. | Zero raw SQL or multi-step domain orchestration in controllers ([`API_ARCHITECTURE.md`](API_ARCHITECTURE.md)). |
| **4** | **Application Layer** | Use-case orchestration, DB transaction boundaries, tenant context binding, audit + outbox writes, cross-module coordination. | Commands emit domain events into Outbox atomically inside same transaction ([`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md)). |
| **5** | **Domain Layer** | Pure business logic: Stage 1–9 state machines, kobo fee-split math, double-entry balance checks, `k`-suppression rules, eligibility evaluator. | Framework-independent; 100% unit-testable with zero browser/DB/network (`NFR-020`). |
| **6** | **Data Layer** | PostgreSQL 16 repositories, composite tenant FKs, RLS session binding, row locking (`FOR UPDATE`), summary read models, immutable triggers. | Repositories enforce `tenant_id`; raw queries strictly parameterised ([`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md)). |
| **7** | **Cache & Queues** | Redis 7 for BullMQ durable queues, scoped read-model cache, MFA/rate-limit counters. | Every cache key carries `tenant:role:scope:filterHash`; never store raw unencrypted clinical results indefinitely. |
| **8** | **Workers** | Stateless async processors: outbox publisher, PSP webhook/recon, notifications, malware scan, exports, dashboard refresh, expiry checks. | Bounded concurrency, exponential backoff + jitter, DLQ + replay runbook ([`BACKGROUND_PROCESSING.md`](BACKGROUND_PROCESSING.md)). |
| **9** | **Files** | Private encrypted S3-compatible object storage for lab credentials, QC/EQA evidence, and async exports. | Zero public ACLs; MIME check + malware scan quarantine; expiring signed URLs minted *only* post-AuthZ ([`FILE_STORAGE_ARCHITECTURE.md`](FILE_STORAGE_ARCHITECTURE.md)). |
| **10** | **Observability** | Redacted structured JSON logs, OpenTelemetry traces, Prometheus/cloud metrics, Sentry errors, health/readiness probes. | Strict zero PII/clinical/token rule in logs; distinct from immutable audit trail ([`OBSERVABILITY_ARCHITECTURE.md`](OBSERVABILITY_ARCHITECTURE.md)). |

---

## 4. Key Architectural Boundaries

### 4.1 Domain & Data Ownership Boundary
- Each of the 12 modules owns its tables and invariants. Module B **never** writes directly into Module A's tables or imports Module A's internal repositories; cross-module interaction happens through **public application service interfaces** or **transactional domain events**.

### 4.2 Security & Trust Boundaries
1. **Internet → Edge → API:** Everything outside Edge is untrusted. Client-supplied `tenant_id`, role claims, fee totals, payment statuses, and workflow states are **ignored or verified strictly server-side**.
2. **External Webhooks (PSP → API):** Separate webhook ingress endpoint verifying cryptographic HMAC signature, timestamp replay window, and event-ID uniqueness *before* trusting payload data.
3. **API / Worker → PostgreSQL:** Dedicated least-privilege runtime DB role (cannot `UPDATE`/`DELETE` audit rows, authorised results, or posted ledger journals; cannot alter DDL; RLS enforced without `BYPASSRLS`).
4. **Partner Lab Cross-Tenant Boundary:** Partner labs are separate entities from institution tenants and receive scoped assignment grants per `(institution, programme, service_scope)` ([`MULTI_TENANCY_ARCHITECTURE.md`](MULTI_TENANCY_ARCHITECTURE.md)).
5. **Internal Ops Boundary:** Ally Care internal staff hold **no blanket clinical-record access**. Exceptional inspection requires the Break-Glass workflow (`FR-055`).

### 4.3 Integration & Clinical Boundary
- External PSPs, email/SMS gateways, and future LIS/SIS connectors sit behind typed ports/adapters (`ADR-009`).
- Failure of an external provider **never** corrupts clinical state, skips consent, marks an unpaid invoice paid, or blocks safe manual fallback.

---

## 5. End-to-End Requirement Alignment

| Concern | `FR` / `NFR` Traceability | Primary Architecture Document |
|---|---|---|
| Auth, MFA, sessions, context switching | `FR-001`–`FR-005`, `NFR-002`–`NFR-003` | [`AUTHENTICATION_AND_AUTHORIZATION.md`](AUTHENTICATION_AND_AUTHORIZATION.md) |
| Multi-tenant isolation & RLS | `FR-006`–`FR-009`, `FR-023`, `NFR-001` | [`MULTI_TENANCY_ARCHITECTURE.md`](MULTI_TENANCY_ARCHITECTURE.md) |
| 12 domain modules & state machines | `FR-010`–`FR-039`, `NFR-018`, `NFR-020` | [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md) |
| Concurrency-safe booking & immutable DB | `FR-025`, `FR-038`, `FR-043`, `NFR-010`, `NFR-011` | [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md) |
| 5 workspaces, responsive UX, synthetic banner | `FR-048`, `NFR-014`, `NFR-015`, `NFR-022` | [`FRONTEND_ARCHITECTURE.md`](FRONTEND_ARCHITECTURE.md) |
| REST `/api/v1`, pagination, URL hygiene | `FR-048`, `NFR-004`, `NFR-018` | [`API_ARCHITECTURE.md`](API_ARCHITECTURE.md) |
| Async queues, outbox, retries, DLQ | `FR-042`, `FR-045`–`FR-046`, `FR-051`, `NFR-012` | [`BACKGROUND_PROCESSING.md`](BACKGROUND_PROCESSING.md) |
| Private encrypted files & signed URLs | `FR-015`, `FR-021`, `FR-051`, `NFR-002` | [`FILE_STORAGE_ARCHITECTURE.md`](FILE_STORAGE_ARCHITECTURE.md) |
| Logs, traces, metrics, audit separation | `FR-052`, `NFR-005`, `NFR-016` | [`OBSERVABILITY_ARCHITECTURE.md`](OBSERVABILITY_ARCHITECTURE.md) |
| Environments, CI/CD, migrations, backups | `NFR-002`, `NFR-006`–`NFR-009`, `NFR-013` | [`DEPLOYMENT_ARCHITECTURE.md`](DEPLOYMENT_ARCHITECTURE.md) |

---

## 6. Architecture Decision Index

All 12 foundational architecture decisions (`ADR-001`–`ADR-012`) are documented with context, alternatives, and consequences in [`ARCHITECTURE_DECISION_RECORDS.md`](ARCHITECTURE_DECISION_RECORDS.md).
