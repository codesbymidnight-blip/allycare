# Ally Care — Performance & Load Testing Strategy

| Field | Value |
|---|---|
| **Document ID** | `QA-008` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Tech Lead & Platform/QA Engineer |
| **Source References** | `SRC-001` (Sections 1, 10–12, 16) |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) (`NFR-006`–`NFR-012`), [`TEST_STRATEGY.md`](TEST_STRATEGY.md), [`RELEASE_CHECKLIST.md`](RELEASE_CHECKLIST.md) |

> [!WARNING]
> **PROVISIONAL ENGINEERING TEST TARGETS — NOT GUARANTEED CAPACITY OR APPROVED SLAs:**
> Every concurrency number, request rate, burst factor, and cohort size in this document originates from `SRC-001` Section 12 as a **provisional test profile** to be measured, tuned, and documented during pre-pilot hardening. They do **not** represent guaranteed production capacity, contractual uptime/latency SLAs, or benchmark claims. Final production targets must be revised based on measured staging telemetry, pilot institution cohort sizes, and infrastructure budgets.

---

## 1. Objectives

1. Validate how Ally Care's modular monolith, PostgreSQL connection pool, Redis queues/cache, and async workers behave under realistic Nigerian tertiary-institution traffic spikes (e.g., matriculation week openings and result-available notification clicks).
2. Prove **correctness under load** — not just raw speed: **zero appointment overbooking**, **zero duplicate payment credits/settlements**, and **zero cross-tenant data leakage** when caches, pools, and threads saturate.
3. Identify slow SQL queries, missing composite indexes, lock contention, N+1 ORM patterns, memory leaks, and unbounded downloads *before* real students use the platform.
4. Establish a reproducible baseline **Load Test Report** required for Production Pilot Gate B (`RELEASE_CHECKLIST.md`).

---

## 2. All 7 Provisional Performance Test Scenarios (`SRC-001` §12)

| Test ID | Scenario Name (`SRC-001` §12) | Profile & Workload Mix *(Provisional Engineering Targets)* | Key Correctness & Reliability Assertions | Preliminary Measurement Guidance (`PROPOSED` — Calibrate Post-Run) |
|---|---|---|---|---|
| **`TC-PERF-01`** | **500 simultaneous authenticated sessions** | Ramp from `0 → 500` concurrent authenticated virtual users (mixed roles: ~75% Student, 10% Lab, 10% University, 3% Ops, 2% QA) performing realistic think-time browsing (bootstrap, timeline, queue, aggregate overview) for `15 min` steady state. | Zero unexpected session drops / cross-user session swap; memory/RSS stays flat (no unbounded leak); Redis session store healthy; `SYNTHETIC` banner active. | Error rate `< 1%` (excluding intentional `403`/`429` probes); document exact p50/p95/p99 latency & RAM growth curve. |
| **`TC-PERF-02`** | **100 mixed API requests/sec for 15 minutes** | Open-arrival-rate constant load of **`100 RPS` sustained for `15 min`** (`90,000` requests): e.g., 40% read-model dashboards/timelines, 25% queue/slot availability reads, 15% student onboarding/consent/booking mutations, 10% lab intake/draft entries, 5% finance/status checks, 5% audit/QA queries. | Zero HTTP `5xx` spikes; DB connection pool stays within explicit configured limit with bounded queue wait; statement timeout prevents runaway queries; **no** silent degradation of clinical/ledger invariants. | Document p50/p95/p99 per endpoint group, throughput stability, error rate (`< 1%` provisional target), slow queries (`> 100 ms`), and `EXPLAIN ANALYZE` plans. |
| **`TC-PERF-03`** | **2× sustained load burst (200 RPS) for 60 seconds** | Start at `100 RPS` baseline (`2 min`) → step instantly to **`200 RPS` for `60 s`** (`12,000` burst requests) → return to `100 RPS` baseline (`5 min` recovery window). | API/DB instances **must not crash or OOM**; excess requests shed/queued gracefully via rate limits (`429` + `Retry-After`) and bounded worker queues/backpressure; **post-burst recovery** returns latency & pool depth to baseline without manual restarts. | Measure peak queue depth, `429` vs `5xx` split, recovery time to baseline p95 (`<= 2 min` target to measure), and zero lost outbox/webhook jobs. |
| **`TC-PERF-04`** | **10,000 synthetic student records (cohort scale)** | Seed **`10,000` synthetic students** (`TEN-SYN-A`: 8,000; `TEN-SYN-B`: 2,000 across realistic faculties, including `<5` student departments), corresponding orders, invoices, appointments, and audit rows. Measure dashboard aggregates, filtered searches, paginated tables, and async CSV/PDF exports. | Zero full-table sequential scans on core filtered queries (`EXPLAIN ANALYZE` confirms index scans); cursor pagination enforces strict max page size; **zero** unbounded synchronous exports; small-group suppression (`<k`) stays exact at scale; `last_updated_at` displayed on async aggregates. | Record dashboard query p95, filtered list p95, async export generation duration, worker memory footprint, and exact query plans for top 10 heaviest SQL queries. |
| **`TC-PERF-05`** | **Concurrent booking contention for final available slots** | Hammer **1 to 3 final remaining seats** on a target `slot_id` with **`50–100` concurrent authenticated student booking requests** fired simultaneously (`k6` shared arrival barrier / burst). Repeat across 5 slot rounds. | **HARD GATE:** **Exact `booked_count == capacity`** (e.g., 3 wins / 97 `HTTP 409 Conflict` responses). **ZERO overbooking.** DB check constraint `booked_count <= capacity` remains unbroken; losers receive clean structured refresh prompt (no `500` deadlocks crashing bookings). | Record lock-wait duration, deadlock retry count (`0` unhandled), exact win/conflict counts, and DB invariant SQL proof query output. |
| **`TC-PERF-06`** | **Duplicate & out-of-order payment webhook replay** | Replay signed PSP webhooks at sustained concurrency (`20–50 req/s` across 500 synthetic invoices): each invoice receives **3–5× duplicate `charge.success`**, plus injected **out-of-order** `charge.failed` after success and premature `refund.completed`. | **HARD GATE:** **Strictly 1 posted balanced ledger journal per verified payment reference (`SUM(debits) == SUM(credits)`).** **ZERO duplicate credits, debits, or settlements.** Worker throughput stays bounded; orphan events route cleanly to discrepancy queue. | Publish total webhooks sent, unique invoices paid, exact journal count delta, `0 kobo` variance proof, and processing lag curve. |
| **`TC-PERF-07`** | **Cross-tenant isolation under load** | Concurrent mixed-role load across `TEN-SYN-A` and `TEN-SYN-B` (100 RPS combined) while dedicated attacker VUs actively tamper with `X-Tenant-Id`, `?tenant_id=`, route entity IDs, cached dashboard keys, and async export requests on a shared DB pool and shared Redis cache. | **HARD GATE:** **ZERO unauthorised cross-tenant rows, cached blobs, or exported files returned** (`0 / N` leaks). Verify RLS session variables reset cleanly between pooled PostgreSQL transactions even under high contention & aborted queries. | Report total tamper probes attempted, HTTP `403`/`404` rejection count (`100%`), `0` canary cross-tenant tokens found across all responses/exports. |

---

## 3. Methodology & Tooling (`PROPOSED`)

- **Load Driver:** **`k6`** scripts version-controlled under `/tests/load/` (one modular script per `TC-PERF-xx`, parameterised by environment URL, VU/RPS flags, and duration).
- **CI vs. Dedicated Staging Execution:** Never run sustained load (`TC-PERF-01`–`04`) inside shared GitHub Actions runners or against **live PSP/SMS providers** or **production**. Execute strictly inside the isolated **Perf/Load Staging** environment with high-speed deterministic local PSP/SMS stubs so third-party rate limits never distort backend measurements.
- **Safety Guard:** Load scripts assert response header / env flag `X-Ally-Env: synthetic-load` before firing — immediately aborting if ever accidentally pointed at Production!
- **Pre-Warming:** Run a `2 min` warm-up (`10–20 RPS`) before capturing steady-state percentiles so JIT compilation, connection pools, and baseline caches stabilise.
- **Repeatable Runs:** Run `TC-PERF-05`, `06`, `07` after resetting DB snapshots cleanly; compare runs across commits to catch performance regressions (`> 20%` p95 drift warrants investigation).

---

## 4. Production-Like Staging Topology Requirements

To produce meaningful engineering data (not misleading laptop numbers):
- **Topology Parity:** Match the intended Pilot deployment architecture (e.g., stateless API container replica count, separate background worker process, managed PostgreSQL instance class, Redis instance class, reverse proxy/TLS termination) — **scaled proportionally or 1:1** to planned pilot sizing. Clearly record exact CPU/RAM/disk/region specs inside every report.
- **Database Settings Explicitly Documented:** `max_connections`, PgBouncer/app pool size (`min`/`max`), `statement_timeout`, `idle_in_transaction_session_timeout`, `lock_timeout`, and shared buffers.
- **Network Reality Note:** Also execute a smaller supplemental Playwright/DevTools **3G-throttled client latency check** (`400 ms RTT`, `1.6 Mbps down / 750 kbps up`, `4×` CPU slowdown) on core Student Portal flows (`SCR-STU-01`, `03`, `04`, `06`, `07`) to complement server-side `k6` metrics (`NFR-015`).

---

## 5. Synthetic Dataset Generation Rules

- Use the deterministic versioned seeder (`seed = fixed int`) so every run produces identical row counts, distributions, and `CANARY` tenant markers:
  - **10,000 synthetic students** (`8,000` in `TEN-SYN-A`, `2,000` in `TEN-SYN-B`).
  - Realistic hierarchy: multiple faculties, large departments (`500+` students), and intentionally small departments (`2–4` students) for suppression cost testing.
  - Historical spread across all 9 screening stages (~60% completed/released, ~25% in-flight scheduling/lab processing, ~15% onboarding/pending/exception).
  - Corresponding **balanced ledger journals** (~`25,000+` journal lines), `audit_log` rows (~`100,000+` rows to test realistic audit explorer pagination/index costs!), and multi-lab appointment slots.
  - Strictly fictional RFC 2606 `.invalid` emails (`syn.load.NNNN@example.invalid`) and dummy `+234800...` numbers.

---

## 6. Mandatory Metrics to Capture

Every load test run collects telemetry from **both** the load generator (`k6`) **and** server/DB observability:

| Layer | Mandatory Metrics |
|---|---|
| **Client / `k6` Summary** | Total requests, RPS achieved vs. target, **`p50`, `p95`, `p99`, max latency** (overall & per route group), HTTP status breakdown (`2xx`, `401`, `403`, `409`, `429`, `5xx`), timeout count, bytes transferred. |
| **API & Runtime** | CPU %, memory RSS/heap (GC pauses, leak slope), event-loop lag (Node.js), active HTTP connections, rate-limiter triggers, circuit-breaker state transitions. |
| **PostgreSQL Database** | Connection pool utilisation & **pool wait time**, active/idle-in-tx counts, slow query log (`> 100 ms`), lock waits/deadlocks, **`EXPLAIN (ANALYZE, BUFFERS)`** for top 5–10 queries, table/index bloat, buffer cache hit ratio. |
| **Redis & Workers** | Cache hit/miss ratio, Redis memory & evicted keys, async queue depth, **queue processing lag** (enqueue → complete), job retry counts, DLQ count. |
| **Recovery & Correctness** | Time for p95 latency & queue depth to return to baseline after `TC-PERF-03` burst; exact DB invariant SQL check outputs for `TC-PERF-05` (`booked <= cap`), `TC-PERF-06` (`SUM(debits) == SUM(credits)` & unique refs), and `TC-PERF-07` (`0` cross-tenant leaks). |

---

## 7. Standardised Load Test Report Template

Copy this structure into `docs/10-quality-assurance/reports/` (or release dossier) for every executed pre-release / Gate B load test run:

```markdown
# Ally Care — Load Test Execution Report

| Field | Value |
|---|---|
| **Report ID / Release Tag** | `LTR-YYYY-MM-DD-vX.Y.Z` (Git SHA: `<sha>`) |
| **Executed By / Date (UTC)** | `<Name>` / `YYYY-MM-DD HH:MMZ` |
| **Environment & Specs** | Perf Staging (`<N>` API replicas, `<vCPU/RAM>`; Worker `<specs>`; PG `<version/tier/pool>`; Redis `<tier>`) |
| **Synthetic Dataset Seed** | `<seed>` (`10,000` students, `<X>` audit rows, `<Y>` journal lines, `TEN-SYN-A/B`) |
| **Notice** | **Measured engineering test results on synthetic data — NOT guaranteed production capacity or approved SLA.** |

## 1. Executive Summary & Pass/Fail Verdict
- Overall Verdict: `PASS` / `PASS WITH FINDINGS` / `FAIL`
- Hard Invariant Gates:
  - Booking overbooking (`TC-PERF-05`): `0` overbookings (`PASS` / `FAIL`)
  - Duplicate ledger credit/settlement (`TC-PERF-06`): `0` duplicates, `0 kobo` variance (`PASS` / `FAIL`)
  - Cross-tenant leak under load (`TC-PERF-07`): `0` leaks out of `<N>` probes (`PASS` / `FAIL`)

## 2. Scenario Results Summary
| Test ID | Target Profile | Achieved RPS / VUs | p50 (ms) | p95 (ms) | p99 (ms) | 5xx % | 429 % | Peak CPU / RAM | Peak DB Pool Wait | Verdict |
|---|---|---|---:|---:|---:|---:|---:|---|---|---|
| `TC-PERF-01` | 500 sessions (15 min) | | | | | | | | | |
| `TC-PERF-02` | 100 RPS mixed (15 min) | | | | | | | | | |
| `TC-PERF-03` | 200 RPS burst (60 s) + recovery | | | | | | | | | |
| `TC-PERF-04` | 10,000 cohort scale + export | | | | | | | | | |
| `TC-PERF-05` | Final slot contention | | | | | | | | | |
| `TC-PERF-06` | Duplicate/OOO webhook replay | | | | | | | | | |
| `TC-PERF-07` | Cross-tenant isolation @ load | | | | | | | | | |

## 3. Slow Queries & `EXPLAIN ANALYZE` Findings
- Top 5 slowest queries (parameterised SQL, exec time, seq scan vs index scan, remediation ticket).

## 4. Queue Lag, Cache Hit Rate & Burst Recovery Curve
- Peak queue depth, max lag (s), DLQ count, cache hit %, recovery time post-`TC-PERF-03`.

## 5. Bottlenecks, Risks & Follow-Up Actions
- Ticketed remediation items (with priority `P0`–`P3`, owner, target release) and recommended pilot sizing adjustments.
```
