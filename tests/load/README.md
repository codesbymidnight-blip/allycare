# AP Care — Reproducible `k6` Load Test Suite (`QA-008`)

> **Safety Guard (`QA-008` §3):** Every script asserts `X-Ally-Env: synthetic-load` on its first response and aborts immediately if pointed at Production. Run strictly against isolated synthetic staging or local Docker with **100% synthetic data** (`pnpm db:seed:load`).

| Script | Scenario | Provisional Profile |
|---|---|---|
| `tc-perf-01-sessions.js` | Simultaneous authenticated sessions | `0 -> 500` VUs, `15m` steady state |
| `tc-perf-02-mixed-rps.js` | Sustained mixed API load | `100 RPS` × `15m` |
| `tc-perf-03-burst.js` | `2×` sustained load burst + recovery | `100 RPS` → `200 RPS` (`60s`) → `100 RPS` |
| `tc-perf-04-cohort-scale.js` | `10,000` synthetic student cohort scale | Aggregate reads & export triggers |
| `tc-perf-05-booking-contention.js` | Final-slot booking race | `50–100` concurrent booking requests (`0` overbookings) |
| `tc-perf-06-webhook-replay.js` | Duplicate & out-of-order signed webhooks | `0` duplicate credits / `0 kobo` variance |
| `tc-perf-07-cross-tenant-load.js` | Cross-tenant isolation under load | `0` leaks with tampered `X-Tenant-Id` |

Example:
```bash
BASE_URL=http://127.0.0.1:3001 k6 run tests/load/tc-perf-01-sessions.js
```
*(In local smoke verification, pass `-e VUS=20 -e DURATION=15s` or run `node infra/scripts/phase6-scale-benchmark.mjs`.)*
