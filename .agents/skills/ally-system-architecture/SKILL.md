---
name: ally-system-architecture
description: "Designs and reviews Ally Care's modular monolith (ADR-001), PostgreSQL 16 + RLS multi-tenancy (ADR-002/006), Next.js/NestJS APIs (ADR-003), BullMQ outbox (ADR-005), adapter integrations (ADR-009), S3 storage (ADR-010), and ADRs."
---

# Ally Care — System Architecture Skill

## Purpose

Evolve Ally Care's technical architecture cleanly, pragmatically, and securely for a **bootstrapped Nigerian team** — keeping all 12 domain modules cohesive inside a **modular monolith**, enforcing strict server-side invariants and multi-tenant isolation, avoiding vendor lock-in, and blocking premature distributed complexity.

## When to Use (Trigger Conditions)

- Designing module boundaries (`M01`–`M12`), application-service facades, API contracts (`OpenAPI 3.1`), or database schemas/indexes.
- Adding or amending Architecture Decision Records (`ADR-xxx`).
- Evaluating new infrastructure, caching, background jobs, third-party integrations, storage, observability, or deployment topologies.
- Reviewing performance/concurrency designs (`500` concurrent-session provisional target, final-slot `FOR UPDATE` locking, dashboard read models).

## Required Reading (Doc References)

- [`SYSTEM_ARCHITECTURE.md`](../../../docs/07-system-architecture/SYSTEM_ARCHITECTURE.md) & [`ARCHITECTURE_DECISION_RECORDS.md`](../../../docs/07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) (`ADR-001`–`ADR-012`).
- [`TECH_STACK_RECOMMENDATION.md`](../../../docs/07-system-architecture/TECH_STACK_RECOMMENDATION.md) (`DEC-013`).
- [`MULTI_TENANCY_ARCHITECTURE.md`](../../../docs/07-system-architecture/MULTI_TENANCY_ARCHITECTURE.md) & [`BACKEND_ARCHITECTURE.md`](../../../docs/07-system-architecture/BACKEND_ARCHITECTURE.md).
- [`FRONTEND_ARCHITECTURE.md`](../../../docs/07-system-architecture/FRONTEND_ARCHITECTURE.md), [`API_ARCHITECTURE.md`](../../../docs/07-system-architecture/API_ARCHITECTURE.md), & [`BACKGROUND_PROCESSING.md`](../../../docs/07-system-architecture/BACKGROUND_PROCESSING.md).
- [`DATABASE_ARCHITECTURE.md`](../../../docs/07-system-architecture/DATABASE_ARCHITECTURE.md), [`FILE_STORAGE_ARCHITECTURE.md`](../../../docs/07-system-architecture/FILE_STORAGE_ARCHITECTURE.md), & [`OBSERVABILITY_ARCHITECTURE.md`](../../../docs/07-system-architecture/OBSERVABILITY_ARCHITECTURE.md).
- [`DEPLOYMENT_ARCHITECTURE.md`](../../../docs/07-system-architecture/DEPLOYMENT_ARCHITECTURE.md) & [`INTEGRATION_STRATEGY.md`](../../../docs/08-data-and-integrations/INTEGRATION_STRATEGY.md).
- [`API_SPECIFICATION.md`](../../../docs/08-data-and-integrations/API_SPECIFICATION.md), [`API_ERROR_STANDARDS.md`](../../../docs/08-data-and-integrations/API_ERROR_STANDARDS.md), [`DATABASE_DESIGN.md`](../../../docs/08-data-and-integrations/DATABASE_DESIGN.md), & [`DATA_DICTIONARY.md`](../../../docs/08-data-and-integrations/DATA_DICTIONARY.md).

## Step-by-Step Procedure

1. **Preserve the 12 exact domain modules inside one modular monolith (`ADR-001`):**
   - `M01` Identity & Membership · `M02` Tenant & Institution · `M03` Programme Management · `M04` Student Onboarding · `M05` Provider Network · `M06` Scheduling · `M07` Screening Coordination · `M08` Results · `M09` Finance · `M10` Communications · `M11` Dashboards & Reports · `M12` Quality, Support & Audit.
   - Define cross-module interactions strictly through typed public facades/events (zero cross-module table joins bypassing ownership, zero circular dependencies).
2. **Verify 5-layer multi-tenancy (`ADR-006`):**
   - Confirm every institution-owned table includes `NOT NULL tenant_id`, composite FK `(tenant_id, parent_id)`, and `FORCE ROW LEVEL SECURITY` (`NOBYPASSRLS` app role, transaction-local `SET LOCAL`, fail-closed when unset).
   - Scope Redis keys, BullMQ payloads, S3 object prefixes, and async exports (with **live authZ re-check at download time**).
3. **Design for transactional integrity & resilience:**
   - Booking slot reservation uses atomic `SELECT ... FOR UPDATE` / capacity guard inside PostgreSQL (`NFR-010`).
   - Reliable async side effects use the **transactional outbox** pattern feeding **Redis 7 + BullMQ** workers with retries, exponential backoff, DLQ, and idempotent handlers (`ADR-005`).
   - External vendors (Paystack/Monnify/Flutterwave/Remita, SMS, Email, ClamAV) sit behind swappable TypeScript ports/adapters with feature flags (`ADR-009`).
4. **Keep read performance pragmatic (`ADR-011`):** Use summary/read-model tables + tenant/role/filter-scoped caching with visible freshness timestamps (`last_updated_at`) — never hit raw OLTP tables for repeated heavy cohort aggregations.
5. **Respect selective PWA & mobile-first web (`ADR-004`):** Cache static shell assets only — **zero** offline IndexedDB clinical-record caching or localStorage tokens.
6. **Document architectural changes via ADRs:** Record Context, Decision, Alternatives Considered, Positive/Negative Consequences, and Status (`PROPOSED` → `APPROVED` after lead/founder sign-off). Supersede with a new ADR (`ADR-013+`) — never silently rewrite `APPROVED` ADRs.
7. **Check residency & deployment neutrality (`DEC-017`):** Flag cross-border cloud region choices for NDPA 2023 counsel approval; avoid cloud-proprietary lock-in (prefer standard PG16, Redis, S3 API, OpenAPI 3.1, OpenTelemetry).

## Hard Guardrails / Prohibitions

- **Do NOT** introduce Kubernetes, microservices, Kafka, RabbitMQ, GraphQL, or a dedicated data warehouse without measured triggers and a founder-approved ADR (`ADR-012`).
- **Do NOT** allow direct browser-to-DB queries or trust client-supplied `tenant_id`.
- **Do NOT** hardcode a single PSP, SMS, or email vendor SDK directly inside domain modules.
- **Do NOT** generate executable `.sql` migrations, `.ts` code, `Dockerfile`, or `package.json` during pre-development (mark conceptual snippets `Documentation Only`).
- **Do NOT** fabricate cloud vendor pricing estimates — flag live verification at provisioning time.

## Expected Outputs

- Architecture specification / ADR draft (`ADR-xxx`) aligned to `ADR-001`–`ADR-012`.
- Supported Mermaid diagrams (`flowchart TD/LR`, `sequenceDiagram`, `erDiagram`, `classDiagram`, `stateDiagram-v2`) with quoted labels containing parentheses/brackets.
- API/data contract delta citing affected modules (`M01`–`M12`), RLS policies, indexes, outbox events, failure modes, and observability hooks (`correlation_id`, redacted Pino logs).

## Quality Checks / Exit Criteria

- Single modular monolith preserved; zero circular module dependencies.
- Multi-tenancy verified across all 5 layers (including pooled DB connection `SET LOCAL` hygiene).
- Outbox/idempotency/concurrency race protections explicitly addressed.
- Adapter boundaries, failure/retry behaviour, and zero vendor lock-in confirmed.
- All trade-offs and `DEC-013`/`DEC-017` legal/approval dependencies called out explicitly.
