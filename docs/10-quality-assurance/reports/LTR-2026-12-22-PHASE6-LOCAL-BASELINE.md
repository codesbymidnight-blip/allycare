# AP Care — Load Test Execution Report (Local 10,000-Student Synthetic Baseline)

| Field | Value |
|---|---|
| **Report ID** | `LTR-2026-12-22-PHASE6-LOCAL-BASELINE` |
| **Executed At (UTC)** | `2026-12-22T08:09:22.904Z` |
| **Environment & Topology** | **Local Docker PostgreSQL 16 (`127.0.0.1:55432`, `max=16` pool) + Redis 7 (`127.0.0.1:6379`)** |
| **Synthetic Dataset** | **`10,000` synthetic students** (`TEN-SYN-A`: `8,000`; `TEN-SYN-B`: `2,000`, seeded in **`1,472 ms`** via `pnpm db:seed:load`) |
| **Notice** | **Measured local Docker engineering baseline on synthetic data — NOT guaranteed production capacity, approved SLA, or substitute for the 15-minute production-like staging `k6` execution.** |

---

## 1. Hard Invariant Gates

| Gate | Probe Executed | Result | Verdict |
|---|---|---|---|
| **Booking Contention (`TC-PERF-05`)** | 15-way final-slot race (`phase2-workflows.integration.test.ts`, live PG16) | Exact `3` `201` winners, `12` `409 ERR_SLOT_FULL`, `booked_count === 3`, `0` overbookings | **`PASS`** |
| **Webhook Replay (`TC-PERF-06`)** | 5-way parallel duplicate signed webhook replay (`phase4-finance.integration.test.ts`, live PG16) | `1` posted balanced journal, `0` duplicate credits, **`0 kobo` variance** | **`PASS`** |
| **Cross-Tenant Isolation @ Load (`TC-PERF-07`)** | **50 concurrent mixed-tenant pooled RLS aggregate queries** (`10,000` rows, `ally_app_rw`) | **`0 / 50` cross-tenant leaks** (`p50=200.48 ms`, `p95=243.62 ms`, `p99=248.74 ms`) | **`PASS`** |
| **Ledger Balance Invariant** | `SUM(DEBIT - CREDIT)` on `ledger_entries` | **`0 kobo` variance** | **`PASS`** |

---

## 2. `EXPLAIN (ANALYZE, BUFFERS)` Plans Under `FORCE ROW LEVEL SECURITY` (`ally_app_rw`)

| Query Label | Planning (ms) | Execution (ms) | Root Plan Node |
|---|---:|---:|---|
| Cohort Eligibility Aggregate (`TEN-SYN-A`, `8,000` rows) | `7.651` | **`9.343`** | `Aggregate` |
| Indexed Institutional Ref Lookup (`TEN-SYN-A`, `LOAD-A-04500`) | `1.429` | **`0.730`** | `Result` |
| Audit Events Latest Page (`QA_AUDITOR`, `LIMIT 25`) | `1.468` | **`0.168`** | `Limit` |

---

## 3. Reproducible `k6` Scripts Ready for Staging Topology (`tests/load/`)
The full 7-scenario `k6` suite is committed under [`tests/load/`](../../../tests/load/README.md) with mandatory `X-Ally-Env: synthetic-load` abort guard:
- `tc-perf-01-sessions.js` (`500` VUs × `15m`)
- `tc-perf-02-mixed-rps.js` (`100 RPS` × `15m`)
- `tc-perf-03-burst.js` (`200 RPS` × `60s` burst + recovery)
- `tc-perf-04-cohort-scale.js` (`10,000`-student cohort scale)
- `tc-perf-05-booking-contention.js` (final-seat booking contention)
- `tc-perf-06-webhook-replay.js` (duplicate & out-of-order signed webhook replay)
- `tc-perf-07-cross-tenant-load.js` (cross-tenant isolation under load)

*Pre-Gate B Action:* Execute `tc-perf-01`–`07` against production-like staging topology and archive the staging report alongside this local baseline.
