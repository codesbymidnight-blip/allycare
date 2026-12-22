# AP Care — Phase 1b Remote CI Report

| Field | Value |
|---|---|
| **Document** | `PHASE_1B_REMOTE_CI_REPORT.md` |
| **Repository** | `https://github.com/codesbymidnight-blip/allycare.git` |
| **Branch** | `phase-1b-security-remediation` |
| **Workflow** | `AP Care CI` (`.github/workflows/ci.yml`) |
| **Prompt-Referenced Commit** | `f3bd8d07a5589bb64f640f4e50a5ce77d9be7766` *(did NOT pass CI alone — see Run `50940815554`)* |
| **Current Branch `HEAD`** | `4bceffa80a077f31c1832fccd8247fbc24be3f8b` *(ALL 3 jobs **`success`** — Run `50944668122`)* |
| **Original Phase 1 Checkpoint (`main`)** | `3fba277a50c7462d6fd175a9597547db5271ddec` *(untouched)* |
| **Audit Date** | `2026-12-22` (UTC) |

---

## 1. Summary of All 4 Remote GitHub Actions Runs (`phase-1b-security-remediation`)

| Run ID | Commit SHA | Status | Conclusion | `quality-and-security` | `secret-scan` (Gitleaks) | `sast` (Semgrep) | Failure Cause (If Any) |
|---:|---|---|---|---|---|---|---|
| [`50940815554`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50940815554) | `f3bd8d07a5589bb64f640f4e50a5ce77d9be7766` | `completed` | **`failure`** | `failure` (Job `157256155182`) | `success` (Job `157256154817`) | `success` (Job `157256155414`) | Step `#4 Setup pnpm 10`: `Multiple versions of pnpm specified` (`version: 10` conflicted with `packageManager: "pnpm@10.34.10"`). |
| [`50942469785`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50942469785) | `fb506fc3e487a07f94b38ebaf2ca798dbb9e7a2e` | `completed` | **`failure`** | `failure` (Job `157261715529`) | `success` (Job `157261716041`) | `success` (Job `157261716074`) | Step `#18 Dependency audit (high/critical)`: 4 high advisories (`drizzle-orm <0.45.2` `GHSA-gpj5-g38j-94v9`, `postcss <=8.5.11`/`<=8.5.17` `GHSA-6g55-p6wh-862q`/`GHSA-r28c-9q8g-f849`, `zod <4.6.6` `GHSA-mrhx-c7xc-m3w5`). Note steps `#01`–`#17` all passed. |
| [`50943602235`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50943602235) | `b1d3d579e83ff23bafa0301d326372093e65caf1` | `completed` | **`failure`** | `failure` (Job `157265529566`) | `success` (Job `157265529972`) | `success` (Job `157265529910`) | Step `#12 Execute live database RLS, escalation & immutability tests (zero skips)`: 3 regex assertion failures because `drizzle-orm@0.45.4` wraps PG `DatabaseError` inside `DrizzleQueryError.cause` (`err.message` is `"Failed query: ..."`). |
| [`50944668122`](https://github.com/codesbymidnight-blip/allycare/actions/runs/50944668122) | `4bceffa80a077f31c1832fccd8247fbc24be3f8b` | `completed` | **`success`** | **`success`** (Job `157269066799`) | **`success`** (Job `157269066278`) | **`success`** (Job `157269066658`) | **None — all 3 jobs and all 18 steps succeeded.** |

> **Important SHA Distinction:** Commit `f3bd8d07a5589bb64f640f4e50a5ce77d9be7766` (named in the audit prompt) **failed** CI at step `#4`. **Do NOT merge `f3bd8d0` alone.** Only branch `HEAD` **`4bceffa80a077f31c1832fccd8247fbc24be3f8b`** (which includes `f3bd8d0` + `fb506fc` + `b1d3d57` + `4bceffa`) has a 100% green remote CI verification.

---

## 2. Detailed Step-by-Step Verification — Passing Run `50944668122` (`4bceffa`)

- **Job `157269066278` — `Secret Scan (Gitleaks)`:** **`success`** (`2026-12-22T01:26:57Z` → `01:27:02Z`)
  - `#01 [success] Set up job`
  - `#02 [success] Run actions/checkout@v4`
  - `#03 [success] Run gitleaks/gitleaks-action@v2`
- **Job `157269066658` — `SAST (Semgrep)`:** **`success`** (`2026-12-22T01:26:56Z` → `01:27:20Z`)
  - `#01 [success] Set up job`
  - `#02 [success] Initialize containers`
  - `#03 [success] Run actions/checkout@v4`
  - `#04 [success] Run semgrep scan --config p/typescript --config p/owasp-top-ten --exclude source-materials --exclude docs apps packages`
- **Job `157269066799` — `Migrate, Seed, Live RLS, Tests, Lint, Typecheck, OpenAPI & Build`:** **`success`** (`2026-12-22T01:26:55Z` → `01:28:02Z`)
  - `#01 [success] Set up job`
  - `#02 [success] Initialize containers` (`postgres:16-alpine`, `redis:7-alpine`)
  - `#03 [success] Checkout repository`
  - `#04 [success] Setup pnpm (from package.json packageManager)`
  - `#05 [success] Setup Node.js 22 LTS`
  - `#06 [success] Install dependencies (frozen)`
  - `#07 [success] Wait for PostgreSQL 16 readiness`
  - `#08 [success] Bootstrap PostgreSQL least-privilege roles (4 roles, all NOBYPASSRLS)`
  - `#09 [success] Build @ap-care/shared and @ap-care/db for migration & seed CLIs`
  - `#10 [success] Apply SQL migrations (ally_migrator)`
  - `#11 [success] Seed synthetic fixtures under FORCE RLS`
  - `#12 [success] Execute live database RLS, escalation & immutability tests (zero skips)`
  - `#13 [success] Run all unit, security, redaction, contract & live API tests`
  - `#14 [success] Lint & modular-monolith boundary checks`
  - `#15 [success] TypeScript strict typecheck`
  - `#16 [success] Verify OpenAPI 3.1 contract drift`
  - `#17 [success] Production build (all packages & apps)`
  - `#18 [success] Dependency audit (high/critical)` *(0 high, 0 critical; 2 moderate remaining)*

---

## 3. Remediation Commits on `phase-1b-security-remediation` (All Verified Ancestors)

```text
4bceffa test(db): inspect DrizzleQueryError cause chain for drizzle-orm 0.45+ PG error assertions
b1d3d57 fix(security): upgrade drizzle-orm>=0.45.2, zod>=4.6.6, and override postcss>=8.5.18
fb506fc fix(ci): use package.json packageManager field as single pnpm version source
f3bd8d0 fix(phase-1b): complete security remediation, FORCE RLS on all 8 tables, 4 least-privilege DB roles, M01/M02/M12 persistence, and POST auth forms
```

All four commits sit cleanly on top of preserved `main` checkpoint `3fba277a50c7462d6fd175a9597547db5271ddec`. Zero history rewrites and zero force-pushes occurred.
