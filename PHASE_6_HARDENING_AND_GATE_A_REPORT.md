# AP Care — Phase 6 Hardening & Gate A Exit Report

| Field | Value |
|---|---|
| **Branch** | `phase-6-hardening-gate-a` (branched off `main` @ `a279239`) |
| **Parent `main` Merge** | `b653759` (`phase-5-workspaces-comms-exports` @ `5ce427b`, CI Run `50996768656` **`success`**) |
| **Preserved Phase 1 Checkpoint** | `3fba277a50c7462d6fd175a9597547db5271ddec` |
| **Gate A Status (Synthetic Staging)** | **`READY — AUTOMATED GATES GREEN (AWAITING FOUNDER MERGE APPROVAL)`** |
| **Gate B Status (Live Student Data)** | **`BLOCKED — HARD STOP`** *(external legal/CAC/NDPA/DPIA/clinical/MLSCN/pilot-MSA + external pen-test + manual NVDA/TalkBack + staging 15m load run)* |
| **Security & Dependency Posture** | **`0` known vulnerabilities (`pnpm audit --prod`)** · **`44/44 FORCE RLS`** · **`91/91` tests PASS (`0` skipped)** · **`86` OpenAPI paths** |

---

## 1. Hardening Closures Completed in Phase 6

1. **`R-02` CLOSED — AES-256-GCM Envelope Encryption for TOTP Secrets:**
   - Added [kms-envelope.service.ts](apps/api/src/shared/security/kms-envelope.service.ts) (`enc:v1:<keyId>:<ivB64>:<tagB64>:<cipherB64>` with `keyId` bound as GCM AAD, zero-downtime rotation via `MFA_ENCRYPTION_KEY_PREV`, tampered-tag rejection, and strict refusal of `synthetic:`/raw secrets when `APP_ENV === "production"`).
   - Wired into `DatabaseModule` and `AuthService.extractTotpSecret`, removing the unused `env` field from `AuthService`. Added `MFA_ENCRYPTION_KEY` to `UNSAFE_PROD_MARKERS` checks in `env.ts`.
2. **`DEP-MOD` CLOSED — Zero Production Vulnerabilities:**
   - Added `pnpm.overrides` in root `package.json`: `"semver": ">=7.8.6"` (`GHSA-rfgr-cjwv-66j6`) and `"cron-parser": ">=5.10.1"` (`GHSA-r9w7-75q6-r884`), refreshed `pnpm-lock.yaml`, and verified `pnpm audit --prod` reports **`No known vulnerabilities found`** (`0` critical, `0` high, `0` moderate, `0` low).
3. **Security Headers & `X-Ally-Env: synthetic-load` Safety Guard (`TC-SEC-22`, `QA-008` §3):**
   - Configured `@fastify/helmet` in `apps/api/src/main.ts` (`frameAncestors: ["'none'"]`, `noSniff: true`, `referrerPolicy: "no-referrer"`) and emitted `x-ally-env: synthetic-load` strictly when `APP_ENV !== "production"`.
   - Configured Next.js `headers()` in `apps/web/next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Content-Security-Policy`).
4. **Upload Malware/EICAR, MIME Magic-Byte & SSRF Guards (`TC-SEC-09`, `TC-SEC-17`):**
   - Added [upload-scanner.service.ts](apps/api/src/shared/security/upload-scanner.service.ts) (`scanUploadBuffer` quarantining `EICAR_TEST_SIGNATURE` & spoofed `MZ`/`ELF` executables, enforcing `%PDF-` magic bytes and size cap `413`; `assertSafeExternalHttpsUrl` blocking `http:`, `file:`, loopback, `169.254.*` metadata, RFC 1918, and `.internal` hosts).
5. **Cross-Platform OpenAPI Drift Guard:**
   - Updated `apps/api/src/openapi/generate.ts` `--check` mode to normalize CRLF → LF so Windows and Linux CI produce identical drift checks.
6. **10,000-Student Synthetic Load Seeder, `k6` Suite & Live DR Restore Drill:**
   - Added `packages/db/src/seed/synthetic-load.seed.ts` (`pnpm db:seed:load`), `tests/load/` (`tc-perf-01`–`07` with `X-Ally-Env: synthetic-load` abort guard), `infra/scripts/phase6-scale-benchmark.mjs`, and `infra/scripts/dr-restore-drill.{ps1,sh}`.

---

## 2. Automated Verification Evidence Summary

| Gate | Command / Script | Result | Exact Evidence |
|---|---|---|---|
| Migrations (`0001`–`0007`) | `pnpm db:migrate` | **`PASS`** | Exit `0`, `7` migrations applied cleanly |
| Synthetic Seed | `pnpm db:seed:synthetic` | **`PASS`** | Exit `0`, `2` tenants, `19` users, `3` labs |
| Live DB RLS/SoD Suite | `pnpm --filter @ap-care/db test` | **`PASS`** | Exit `0`, **`12/12` passed**, **`44/44 FORCE RLS`** |
| Full Monorepo Test Suite | `pnpm test` (`REQUIRE_DB_TESTS=true`, `0` skipped) | **`PASS`** | Exit `0`, **`91/91` passed** (`shared` `5/5`, `web` `12/12`, `db` `12/12`, `api` `62/62` across `16/16` files) |
| ESLint & Module Boundaries | `pnpm lint` | **`PASS`** | Exit `0` (`0` errors, `0` warnings) |
| TypeScript Strict Typecheck | `pnpm typecheck` | **`PASS`** | Exit `0` (`4/4` projects) |
| OpenAPI 3.1 Drift Check | `pnpm openapi:check` | **`PASS`** | Exit `0` (`86` canonical paths, zero drift) |
| Clean Production Build | `pnpm build` (fresh `.next`) | **`PASS`** | Exit `0` (Next.js 15.5.31 incl. `34.1 kB` Middleware + API) |
| Production Dependency Audit | `pnpm audit --prod` | **`PASS`** | Exit `0`, **`No known vulnerabilities found`** (`0` total) |
| 10,000-Student Scale Benchmark | `pnpm db:seed:load` + `node infra/scripts/phase6-scale-benchmark.mjs` | **`PASS`** | Seeded `10,000` in `1,472 ms`; **`0/50` cross-tenant leaks**; **`0 kobo` variance**. See [`LTR-2026-12-22-PHASE6-LOCAL-BASELINE.md`](docs/10-quality-assurance/reports/LTR-2026-12-22-PHASE6-LOCAL-BASELINE.md). |
| Encrypted DR Restore Drill | `infra/scripts/dr-restore-drill.ps1` | **`PASS`** | `453,430` bytes AES-256-GCM encrypted/decrypted; exact match `2\|10000\|0\|0\|44` in **`7.73 s`**. See [`PHASE_6_DR_RESTORE_DRILL_REPORT.md`](PHASE_6_DR_RESTORE_DRILL_REPORT.md). |

---

## 3. Honest Distinction: Automated Local Checks vs. Pre-Gate B Manual / External Requirements

The following items were **NOT fabricated** and remain explicitly open before **Gate B (first real student record)**:
- **Manual Assistive-Tech Checks (`TC-ACC-03`, `04`, `05`):** Hands-on **NVDA** (desktop) and **TalkBack** (mid-range Android, 360px viewport, 3G throttle) walkthroughs required before Gate B sign-off.
- **Full 15-Minute Staging Load Execution (`QA-008` §4):** Local Docker `10,000`-student `EXPLAIN ANALYZE` + `50`-probe mixed-tenant benchmark passed; full `15m` `500`-VU / `100`-RPS / `200`-RPS burst `k6` runs must be executed on production-like staging hardware using the ready scripts under `tests/load/`.
- **Independent External Penetration Test (`DEC-024`):** Must be scheduled and passed (`0` open Critical/High) prior to live student onboarding.
- **External `WS-4` Legal / Clinical Blockers (`R-09`):** `DEC-001` (CAC/TM clearance), `DEC-016` (pilot MSA), `DEC-017` (cloud region/residency), `DEC-018` (NDPA DPAs), `DEC-019` (DPIA/consent/minor rules), `DEC-021` (clinical/MLSCN SOPs), `DEC-022` (retention policy).
