# Ally Care — Deployment Architecture, CI/CD & DR Operations

| Field | Value |
|---|---|
| **Document ID** | `ARC-013` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Platform & DevOps Lead |
| **Source References** | `SRC-001` (Sections 1, 5, 11–14, 16–18) |
| **Dependencies** | [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md), [`TECH_STACK_RECOMMENDATION.md`](TECH_STACK_RECOMMENDATION.md), [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md), [`OBSERVABILITY_ARCHITECTURE.md`](OBSERVABILITY_ARCHITECTURE.md) |

> **Bootstrapped Simplicity Rule (`ADR-012`):** Deploy **containerised stateless API + independently scaled Worker processes** behind a managed TLS/WAF load balancer with managed PostgreSQL 16, Redis 7, and private S3-compatible object storage. **No Kubernetes, no multi-cluster service meshes, no Kafka.** Zero `.yml`/Dockerfile artefacts are created in this pre-development docs phase.

---

## 1. Environment Topology (`local` → `staging` → `production`)

| Environment | Data Rule (`NFR-004`, `NFR-022`) | Purpose & Access | Integrations |
|---|---|---|---|
| **`local`** | **100% `SYNTHETIC` seed fixtures** | Engineer laptop via Docker Compose (`postgres:16`, `redis:7`, `minio`, `clamav`, `mailpit`) | In-memory / mock sandbox adapters only |
| **`staging` / `demo`** | **100% `SYNTHETIC` data** + persistent non-dismissible **`SYNTHETIC DEMO DATA`** banner | Production-like environment for QA, E2E, `k6` load testing, partner walkthroughs, security tests | PSP **test/sandbox keys only**; allowlisted test email/SMS sink; feature flags OFF for unapproved systems |
| **`production`** | **Live data ONLY after Gate B sign-off** (Legal/NDPA DPIA + Clinical SOP + MLSCN + Security Test + Restore Drill) | Served exclusively via HTTPS/WAF; zero developer shell access to raw student DB rows without break-glass audit | Approved live PSP/Email/SMS credentials via Secret Manager; strict least-privilege IAM |

**Strict Isolation Rule:** Zero shared databases, Redis instances, S3 buckets, signing secrets, or webhook URLs between `staging` and `production`. **Production dumps MUST NEVER be copied into `local`, `staging`, `demo`, or AI tools (`WNT-006`).**

---

## 2. Production Runtime Topology

```mermaid
flowchart TD
    USR["Users (Web / Mobile PWA)"]
    PSP["Licensed PSP Webhooks"]
    EDGE["Managed Edge / CDN / WAF<br/>(TLS 1.3 · HSTS · Rate Limit · DDoS)"]

    subgraph PRIV["Private Runtime Network / VPC"]
        WEB["Web Tier (Next.js SSR)<br/>2+ Stateless Replicas / Edge"]
        API["API Tier (NestJS Fastify)<br/>2+ Stateless Replicas (Autoscale CPU/Latency)"]
        OUT["Outbox Publisher (1 Replica)"]
        WRK["Worker Tier (BullMQ)<br/>1–2+ Replicas (Independent Scaling)"]
        AV["ClamAV Scanner Service<br/>(Internal Only)"]

        PG[("Managed PostgreSQL 16<br/>TLS + AES-256 + Automated Backups + PITR")]
        RD[("Managed Redis 7<br/>TLS + Auth + Persistence")]
        S3[("Private S3-Compatible Bucket<br/>AES-256 / KMS + Versioning + No Public ACL")]
    end

    SM["Secret Manager / KMS<br/>(Injected at Runtime — Zero Git Secrets)"]

    USR -->|"HTTPS"| EDGE
    PSP -->|"HTTPS HMAC"| EDGE
    EDGE --> WEB
    EDGE -->|"/api/v1/* & /webhooks/v1/*"| API
    WEB -->|"Internal/HTTPS REST"| API

    API --> PG
    API --> RD
    API --> S3
    OUT --> PG
    OUT --> RD
    WRK --> PG
    WRK --> RD
    WRK --> S3
    WRK --> AV

    SM -. "Runtime Env Secrets" .-> API
    SM -. "Runtime Env Secrets" .-> WRK
    SM -. "Runtime Env Secrets" .-> OUT
```

**Container Hardening Standards:**
- Multi-stage minimal images (only compiled JS + production deps — zero dev tools/compilers in final image).
- Run strictly as **non-root UID** with read-only root filesystem where supported.
- Graceful `SIGTERM` shutdown: stop accepting new HTTP traffic / BullMQ jobs, drain active requests (max `15–25s`), close DB/Redis pools cleanly.
- Container vulnerability scan runs in CI before pushing immutable SHA-tagged image to private registry.

---

## 3. CI/CD Pipeline & Mandatory Release Gates

```mermaid
flowchart LR
    PR["Pull Request"] --> G1["1. Lint + Format +<br/>Module-Boundary Check<br/>(No circular imports / M09!->M08)"]
    G1 --> G2["2. Typecheck + OpenAPI<br/>Diff & Client Sync Check"]
    G2 --> G3["3. Unit + Domain Tests<br/>(State machines, kobo splits,<br/>k-suppression, redaction)"]
    G3 --> G4["4. Integration & Security Tests<br/>(Testcontainers PG+Redis: RLS,<br/>IDOR, booking race, webhook replay)"]
    G4 --> G5["5. SAST + Dependency Audit +<br/>Secrets Scan (Gitleaks / Semgrep)"]
    G5 --> G6["6. Container Build + Image Scan<br/>+ Staging Deploy (Auto)"]
    G6 --> G7["7. Playwright E2E + axe-core A11y<br/>+ Smoke Probes on Staging"]
    G7 --> GATE{"Manual Production<br/>Approval Gate<br/>(Change Review)"}
    GATE --> M["8. Expand-Contract<br/>Migration Job<br/>(ally_migrator role)"]
    M --> D["9. Rolling Deploy API/Web/Workers<br/>+ Readiness Verification"]
```

**Hard Merge/Deploy Blocks:** Any failure in secrets scanning, `critical`/`high` SAST or dependency CVEs (without signed temporary exception), cross-tenant RLS tests, payment replay tests, or OpenAPI breaking drift **automatically blocks merge/deployment**.

---

## 4. Zero-Downtime Database Migrations (Expand-and-Contract)

Never run destructive blocking schema changes (`DROP COLUMN`, `ALTER TYPE` lock, table rewrite) while live API replicas still expect the old shape:

1. **Expand (Release N):** Add new nullable columns, new tables, or `CREATE INDEX CONCURRENTLY` (backward compatible with currently running Release N-1 API/Workers!). Use short `lock_timeout` inside migration script so it aborts safely rather than freezing traffic.
2. **Dual-Read / Dual-Write or Backfill (Release N):** Deploy application code handling both shapes; backfill historical rows in throttled batches outside peak hours.
3. **Contract (Release N+1):** Once all replicas run code referencing only the new shape and rollback safety window passes, drop obsolete columns/constraints in a subsequent migration.
4. **Separate Migration Step:** Migrations run once as a dedicated pre-deploy job using `ally_migrator` — **never** automatically on API container startup across multiple racing replicas!

---

## 5. Secrets Management & Rotation

- **Zero Secrets in Source Control:** No `.env` production files, private keys, DB passwords, TOTP encryption keys, or PSP secrets committed to Git (`Gitleaks` enforced locally & in CI).
- **Runtime Injection:** Secrets stored in managed cloud **Secret Manager / KMS** (e.g., AWS Secrets Manager, Doppler, Infisical, or encrypted PaaS env vault) injected at container start.
- **Rotation Readiness:** Separate encryption keys for session signing, TOTP MFA secrets at rest, and PSP webhook HMAC secrets; support dual-key overlap window during rotation so sessions/webhooks don't drop abruptly.
- **Least-Privilege Access:** Only designated release owners/security lead can read or rotate production secrets; every secret read/update is logged.

---

## 6. Backup, Disaster Recovery & Runbook Pointers (`NFR-013`)

- **Database:** Automated daily encrypted full backups + continuous WAL/PITR (`RPO ≤ 5 min`, `RTO ≤ 4 hr` `PROPOSED` baseline — details in [`DATABASE_ARCHITECTURE.md`](DATABASE_ARCHITECTURE.md) §8).
- **Object Storage:** Versioning enabled + encrypted cross-bucket/off-site backup replication for credential & QC/EQA evidence.
- **Redis:** Treated primarily as volatile cache/queue coordinator; **PostgreSQL Outbox** enables safe recovery of pending events if Redis ever resets—still enable Redis AOF/persistence on managed tier to avoid transient BullMQ churn.
- **Operational Runbooks (Linked / Planned):**
  - Incident Management: [`../11-operations/INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md)
  - DLQ Inspection & Replay: [`BACKGROUND_PROCESSING.md`](BACKGROUND_PROCESSING.md) §5
  - Quarterly Restore Drill Verification Procedure: *To be authored in `docs/10-quality-assurance/` / `docs/11-operations/` before Gate B pilot sign-off.*

---

## 7. Data Residency & Cloud Region Decision Placeholder (`DEC-017`)

> [!IMPORTANT]
> **OPEN DECISION — `DEC-017` (BLOCKING FOR LIVE PRODUCTION DEPLOYMENT):**
> The **production cloud provider and geographic region** have **NOT** yet been approved. Prior to provisioning live production infrastructure, Founder + **qualified Nigerian legal / NDPA 2023 counsel** must confirm:
> 1. Whether target tertiary institutions permit **regional cloud hosting outside Nigeria** (e.g., AWS `af-south-1` Cape Town or `eu-west-1` Ireland) under documented NDPA 2023 cross-border transfer mechanisms (adequacy/DPA/SCCs/explicit institutional & data-subject notices), **OR**
> 2. Whether contracts mandate **in-country Nigerian data-centre hosting** (requiring verification of local provider managed-PG PITR, KMS, uptime SLA, and security certifications).
>
> Staging/demo environments using **strictly synthetic data** may run on low-cost managed EU/global PaaS tiers immediately once Phase 2 starts.
