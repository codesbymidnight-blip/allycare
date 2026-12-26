# AP Care — Multi-Tenant Healthcare Coordination Platform

> **Status:** Active Development — **100% Synthetic Data Only** (Live student data strictly **BLOCKED** pending Gate B)  
> **Parent Organisation:** Ally Partners  
> **Product (Working Name):** **AP Care** *(formerly `Ally Care` in `SRC-001`/`SRC-002`; never abbreviate to standalone `APC`)*  
> **Proposed Operating Entity:** AP Care Health Technologies Limited *(subject to CAC registration & trademark clearance — [`DEC-001`](docs/14-governance/DECISION_REGISTER.md) / [`NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md))*  
> **Current Milestone:** **All Pre-Gate B Phases 0–12 merged on `main` (`3c693ff`, Phase 12 CI Run [`51914516003`](https://github.com/codesbymidnight-blip/allycare/actions/runs/51914516003) `success`)** · Ready for external `WS-4` & staging validation  
> **Live Baseline:** **`164/164` tests PASS** (`98` unit/integration + `66` Playwright/`axe-core` E2E, `0` skipped) · **`44/44` `FORCE RLS`** · **`86` OpenAPI 3.1 paths** · **`30/30` static Next.js pages (`24` workspace routes)** · **`0` prod vulns** · **`0` fixable CRITICAL/HIGH Trivy CVEs**  
> **Central Tracker:** See [`IMPLEMENTATION_PLAN_AND_REPORT.md`](IMPLEMENTATION_PLAN_AND_REPORT.md), [`GATE_B_READINESS_DOSSIER.md`](GATE_B_READINESS_DOSSIER.md), and [`docs/14-governance/ws4-packages/README.md`](docs/14-governance/ws4-packages/README.md).

---

## 1. What Is AP Care?

**AP Care** *(an Ally Partners platform)* is a secure, scalable, multi-tenant digital **healthcare coordination platform** connecting Nigerian tertiary educational institutions, students, and independently operated, verified laboratories and healthcare partners.

- **Initial use case:** Institution-approved drug-screening coordination (conditional on institutional, legal, clinical, and regulatory approvals).
- **Future expansion:** General wellness, infectious disease screening, occupational screening, and pre-employment screening — delivered via configurable programme types rather than hardcoded assumptions.
- **What AP Care is NOT:** AP Care does **not** own or operate laboratories at launch, collect/process specimens, perform tests, interpret/authorise clinical results, diagnose substance-use disorder, trigger automated disciplinary actions, store raw card PAN/CVV data, or claim unverified NDLEA / Federal Ministry of Education endorsements or integrations.

### Five Role-Specific Workspaces
1. **Student Portal** (`/student/home`) — Programmes, eligibility, claim, consent/authorisation, booking, guidance, permitted released results, support (own records only).
2. **Laboratory Portal** (`/lab/dashboard`) — Assigned queues, scheduling, check-in & pseudonymised `SP-*` specimens, CoC, draft/authorise results (MLS dual-control + MFA), confirmatory referrals.
3. **University Dashboard** (`/institution/dashboard`) — Cohorts, roster CSV imports, programme oversight, aggregate-default analytics (`k`-suppression), purpose-declared `FR-050` clinical view.
4. **AP Care Operations Console** (`/ops/dashboard`) — Institution/lab onboarding, programme setup, queues, audit monitoring (**no blanket clinical-record access**; Break-Glass `FR-055` required).
5. **Quality & Audit Workspace** (`/qa/dashboard`) — Lab credential verification (SoD), audit trail explorer, QA/CAPA & compliance oversight.

### Modular Monolith & Pre-Gate B Status (`M01`–`M12`, Phases 0–12)
| Modules / Track | Status |
|---|---|
| `M01` Identity & Membership · `M02` Tenant & Institution · `M12` Audit Core | **Merged on `main`** (Phase 1b) |
| `M03` Programmes · `M04` Student Onboarding & Consent · `M05` Partner Labs · `M06` Scheduling | **Merged on `main`** (Phase 2) |
| `M07` Screening Orders & CoC · `M08` Results, Dual-Control MLS & Releases | **Merged on `main`** (Phase 3) |
| `M09` Finance & Double-Entry Ledger (`BIGINT` kobo, sandbox PSP, Maker/Checker refunds) | **Merged on `main`** (Phase 4) |
| `M10` Comms/DLQ · `M11` Dashboards, `k`-Suppression & Async Exports · `M12` Support/CAPA/Break-Glass | **Merged on `main`** (Phase 5) |
| Phase 6 Hardening & Gate A Exit (`TC-SEC`/`TC-ACC`, `10k` seed, `k6` suite, DR drill `7.73 s`, KMS envelope) | **Merged on `main`** (Phase 6) |
| Phase 7 Staging Packaging & Gate B Guard (`api`/`worker`/`web` Dockerfiles, `gate-b-preflight.mjs`, Dossier) | **Merged on `main`** (Phase 7) |
| **Phase 8 (Opt A / Track A):** Shared UI Library & **24 Canonical Workspace Routes** (`30/30` static pages) | **Merged on `main`** (`1640666`) |
| **Phase 9 (Opt A / Track B):** Controlled Workflow Integration (typed CSRF/cookie API client) | **Merged on `main`** (`934273e`) |
| **Phase 10 (Opt A / Track C):** Playwright E2E + `axe-core` WCAG 2.2 AA (`66/66` PASS) & Manual AT Workbook | **Merged on `main`** (`5453d3b`) |
| **Phase 11 (Opt C):** Cloud Synthetic Staging Pack (Caddy TLS/HSTS, Terraform blueprint, 8 alerts, Trivy-hardened images) | **Merged on `main`** (`1613d1a`) |
| **Phase 12 (Opt B):** External `WS-4` Founder Prep Pack (`6` counsel/clinical/MSA/RFP/vendor briefs + validator) | **Merged on `main`** (`3c693ff`) |
| **Gate B:** Controlled Live Pilot Launch (real student data) | **`BLOCKED`** — awaiting external `WS-4` sign-offs |

---

## 2. Requirements & Prerequisites

| Requirement | Version / Details | Why Needed |
|---|---|---|
| **Node.js** | **`>= 22.0.0`** (22 LTS recommended) | Runtime, ESM support, and built-in `--env-file=.env` |
| **pnpm** | **`10.34.10`** *(declared in root `package.json` `packageManager`)* | Monorepo workspace & lockfile manager (`pnpm@10.x`) |
| **Docker Desktop** | Docker Engine (Linux containers) + Compose v2 | Runs isolated PostgreSQL 16, Redis 7, MinIO, Mailpit (+ optional ClamAV) |
| **Git** | Any modern version | Source control |
| **Disk / RAM** | ~2 GB free disk, 4 GB+ RAM available to Docker | Node modules, Next.js build, PG16/Redis/MinIO containers |
| **OS Note (Windows)** | PowerShell 5.1+ · Host port `55432` free | Default `POSTGRES_HOST_PORT=55432` avoids colliding with any local PostgreSQL on `5432` |

Check your installed versions first:

```bash
node -v
pnpm -v
docker --version
docker compose version
git --version
```

> **If `pnpm` is missing or wrong version:**
> ```bash
> npm install -g pnpm@10.34.10
> ```

---

## 3. Step-by-Step Local Setup (Copy & Paste)

### Step 1 — Clone the Repository & Install Dependencies

```bash
git clone https://github.com/codesbymidnight-blip/allycare.git
cd allycare
pnpm install --frozen-lockfile
```

*(Note: `main` contains **all merged Phases 0–12**. Run `pnpm test:e2e` after building for all 66 Playwright + `axe-core` checks.)*

---

### Step 2 — Create Your Local `.env` File

All defaults in `.env.example` are **100% synthetic loopback-bound values**. All unapproved external/government integration flags stay `false`.

**Windows PowerShell:**
```powershell
Copy-Item .env.example .env
```

**macOS / Linux (Bash / Zsh):**
```bash
cp .env.example .env
```

> **Security rule:** Never commit `.env`, never use live payment/SMS keys in local dev, and never insert real student PII or clinical records.

---

### Step 3 — Start Local Infrastructure (Docker Compose)

Make sure **Docker Desktop** is running (Linux engine active), then start PostgreSQL 16, Redis 7, MinIO (local S3), and Mailpit (local email sink):

```bash
docker compose up -d postgres redis minio mailpit
```

*(Optional — also start ClamAV malware scanner container:)*
```bash
docker compose --profile security up -d
```

Confirm containers are healthy (`postgres` and `redis` should show `healthy`):

```bash
docker compose ps
```

---

### Step 4 — Build All Packages & Apps

**macOS / Linux (Bash / Zsh):**
```bash
pnpm build
```

**Windows PowerShell** *(clears stale `.next` first to avoid OneDrive `EINVAL readlink` errors if rebuilding in-place):*
```powershell
Remove-Item -Recurse -Force apps\web\.next -ErrorAction SilentlyContinue
pnpm build
```

---

### Step 5 — Run Database Migrations & Seed Synthetic Fixtures

Migrations run strictly as the DDL role `ally_migrator` (`0001` through `0007`, enabling **`FORCE ROW LEVEL SECURITY` on all 44 operational tables**). The seed script populates 2 synthetic tenants, 19 synthetic users, and 3 synthetic partner labs using transaction-scoped `SET LOCAL` (note: `db:seed:synthetic` aborts intentionally under `NODE_ENV=production`).

**Windows PowerShell:**
```powershell
$env:NODE_ENV="development"
$env:DATABASE_MIGRATOR_URL="postgresql://ally_migrator:synthetic_migrator_pw_change_me@127.0.0.1:55432/ap_care_dev"
pnpm db:migrate
pnpm db:seed:synthetic
```

**macOS / Linux (Bash / Zsh):**
```bash
export NODE_ENV=development
export DATABASE_MIGRATOR_URL="postgresql://ally_migrator:synthetic_migrator_pw_change_me@127.0.0.1:55432/ap_care_dev"
pnpm db:migrate
pnpm db:seed:synthetic
```

Expected output:
- `Applied 7 migration(s): 0001_phase1_foundations.sql, ..., 0007_phase5_comms_exports_qa.sql`
- `Seeded synthetic fixtures cleanly (2 tenants, 19 synthetic users, 3 synthetic partner labs; TEN-SYN-A & TEN-SYN-B).`

*(Both commands are idempotent — re-running them prints `0 new migrations applied` and keeps fixtures intact.)*

---

### Step 6 — Start the API Server & Web App (2 Terminals)

**Terminal 1 — Start NestJS + Fastify API (`http://localhost:3001`):**

*(Uses Node 22's built-in `--env-file=.env` so all role URLs, `SESSION_SECRET`, and flags load cleanly!)*

```bash
node --env-file=.env ./apps/api/dist/main.js
```

**Terminal 2 — Start Next.js 15 Web App (`http://localhost:3000`):**

```bash
pnpm --filter @ap-care/web dev
```

*(Note: Because the API reads `ap_care_csrf` / `ap_care_session` cookies on `http://localhost:3001` and the Web app runs on `http://localhost:3000`, confirm `WEB_ORIGIN=http://localhost:3000` and `NEXT_PUBLIC_API_BASE_URL=http://localhost:3001` in `.env`.)*

---

### Step 7 — Verify Everything Is Running

Open in your browser or run:

**macOS / Linux:**
```bash
curl http://localhost:3001/health/live
curl http://localhost:3001/health/ready
```

**Windows PowerShell:**
```powershell
Invoke-RestMethod http://localhost:3001/health/live
Invoke-RestMethod http://localhost:3001/health/ready
```

Expected `/health/ready` checks: live PostgreSQL connectivity (`SELECT 1`).

| Service / UI | Local URL |
|---|---|
| **Web App (Landing & Role Shells)** | http://localhost:3000 |
| **Sign-In (POST + CSRF)** | http://localhost:3000/auth/sign-in |
| **MFA Verification (TOTP)** | http://localhost:3000/auth/mfa |
| **API Base (`/api/v1`)** | http://localhost:3001/api/v1 |
| **OpenAPI JSON Contract (dev only)** | http://localhost:3001/api/docs-json |
| **API Liveness / Readiness** | http://localhost:3001/health/live · http://localhost:3001/health/ready |
| **PostgreSQL 16 (Docker)** | `127.0.0.1:55432` (db: `ap_care_dev`) |
| **Redis 7** | `127.0.0.1:6379` |
| **MinIO S3 API / Console** | http://localhost:9000 · http://localhost:9001 (`minio_dev_key` / `minio_dev_secret_change_me`) |
| **Mailpit Email Sink UI** | http://localhost:8025 (SMTP: `127.0.0.1:1025`) |
| **ClamAV (optional `--profile security`)** | `127.0.0.1:3310` |

---

## 4. Seeded Synthetic Test Accounts (`100% Fake .invalid Fixtures`)

- **Shared synthetic password:** `SyntheticPassphrase!2026`
- **Shared synthetic TOTP secret (for MFA-enabled accounts):** `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP` *(Base32 — works in any authenticator app or RFC 6238 generator; explicitly rejected when `APP_ENV=production`)*

| Email | Role | Tenant | Partner Lab | MFA |
|---|---|---|---|---|
| `syn.student.a@example.invalid` | `STUDENT` | `TEN-SYN-A` | — | No |
| `syn.student.b@example.invalid` | `STUDENT` | `TEN-SYN-B` | — | No |
| `syn.admin.a@example.invalid` | `UNI_PROG_ADMIN` | `TEN-SYN-A` | — | Yes |
| `syn.admin.b@example.invalid` | `UNI_PROG_ADMIN` | `TEN-SYN-B` | — | Yes |
| `syn.uni.clinical@example.invalid` | `UNI_CLINICAL_AUTH_VIEWER` | `TEN-SYN-A` | — | Yes |
| `syn.ops.admin@example.invalid` | `OPS_SUPER_ADMIN` | Global | — | Yes |
| `syn.ops.onboard@example.invalid` | `OPS_ONBOARDING` | Global *(+ `TEN-SYN-A`)* | — | Yes |
| `syn.qa.auditor@example.invalid` | `QA_AUDITOR` | Global | — | Yes |
| `syn.lab.reception@example.invalid` | `LAB_RECEPTION` | `TEN-SYN-A` | `LAB-SYN-PRI` | No |
| `syn.lab.mls1@example.invalid` | `LAB_SCIENTIST_MLS` | `TEN-SYN-A` | `LAB-SYN-PRI` | Yes |
| `syn.lab.mls2@example.invalid` | `LAB_SCIENTIST_MLS` | `TEN-SYN-A` | `LAB-SYN-PRI` | Yes |
| `syn.lab.director@example.invalid` | `LAB_DIRECTOR_AUTH` | `TEN-SYN-A` | `LAB-SYN-PRI` | Yes |
| `syn.lab.conf.mls@example.invalid` | `LAB_SCIENTIST_MLS` | `TEN-SYN-A` | `LAB-SYN-CONF` | Yes |
| `syn.lab.other@example.invalid` | `LAB_DIRECTOR_AUTH` | `TEN-SYN-A` | `LAB-SYN-CONF` | Yes |

*(Synthetic partner labs seeded: `LAB-SYN-PRI` [verified primary], `LAB-SYN-CONF` [verified GC-MS confirmatory], `LAB-SYN-EXP` [expired credential fixture for negative testing].)*

---

## 5. Running Tests, RLS Checks & Quality Gates

### A. Fast Unit & Contract Tests (No DB Required)
```bash
pnpm test
pnpm lint
pnpm typecheck
pnpm openapi:check
pnpm audit --prod --audit-level=high
```

*(Note: Without `REQUIRE_DB_TESTS=true`, live DB integration suites skip gracefully. CI always sets `REQUIRE_DB_TESTS=true` so zero skips are permitted.)*

### B. Full Live PostgreSQL 16 Test Suite (Zero Skips — Matches CI)

Ensure Docker PostgreSQL 16 & Redis are running and migrated/seeded (Steps 3–5), then run:

**Windows PowerShell:**
```powershell
$env:APP_ENV="test"
$env:NODE_ENV="test"
$env:REQUIRE_DB_TESTS="true"
$env:DATABASE_SUPERUSER_URL="postgresql://postgres:synthetic_root_pw_change_me@127.0.0.1:55432/ap_care_dev"
$env:DATABASE_MIGRATOR_URL="postgresql://ally_migrator:synthetic_migrator_pw_change_me@127.0.0.1:55432/ap_care_dev"
$env:DATABASE_URL="postgresql://ally_app_rw:synthetic_app_pw_change_me@127.0.0.1:55432/ap_care_dev"
$env:DATABASE_AUTH_URL="postgresql://ally_auth_svc:synthetic_auth_pw_change_me@127.0.0.1:55432/ap_care_dev"
$env:DATABASE_WORKER_URL="postgresql://ally_worker:synthetic_worker_pw_change_me@127.0.0.1:55432/ap_care_dev"
$env:SESSION_SECRET="synthetic_local_test_secret_do_not_use_in_production_0123456789"
pnpm test
```

**macOS / Linux (Bash / Zsh):**
```bash
APP_ENV=test NODE_ENV=test REQUIRE_DB_TESTS=true \
DATABASE_SUPERUSER_URL="postgresql://postgres:synthetic_root_pw_change_me@127.0.0.1:55432/ap_care_dev" \
DATABASE_MIGRATOR_URL="postgresql://ally_migrator:synthetic_migrator_pw_change_me@127.0.0.1:55432/ap_care_dev" \
DATABASE_URL="postgresql://ally_app_rw:synthetic_app_pw_change_me@127.0.0.1:55432/ap_care_dev" \
DATABASE_AUTH_URL="postgresql://ally_auth_svc:synthetic_auth_pw_change_me@127.0.0.1:55432/ap_care_dev" \
DATABASE_WORKER_URL="postgresql://ally_worker:synthetic_worker_pw_change_me@127.0.0.1:55432/ap_care_dev" \
SESSION_SECRET="synthetic_local_test_secret_do_not_use_in_production_0123456789" \
pnpm test
```

### C. Verify All 44 Operational Tables Enforce `FORCE RLS`
```bash
docker exec ap-care-postgres psql -U postgres -d ap_care_dev -c "SELECT count(*) FILTER (WHERE relrowsecurity AND relforcerowsecurity) AS force_rls_tables, count(*) AS total_non_mig_tables FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' AND c.relname<>'schema_migrations';"
```
Expected: **`44 | 44`**.

### D. Regenerate OpenAPI Contract After Changing Routes/DTOs
```bash
pnpm openapi:generate
pnpm openapi:check
```

### E. Clean Stop / Reset Local Docker Data
```bash
# Stop containers, keep data:
docker compose down

# Stop containers AND wipe synthetic DB/MinIO volumes for a clean slate:
docker compose down -v
```

---

## 6. Troubleshooting

| Issue | Likely Cause | Fix |
|---|---|---|
| **Port `5432` already in use** | Host PostgreSQL installed locally | Keep default `POSTGRES_HOST_PORT=55432` in `.env` (or choose another free port and update all DB URLs in `.env`). Do **not** stop your host DB. |
| **`DATABASE_MIGRATOR_URL is required`** | Shell didn't export `.env` before running `pnpm db:migrate` | Set `$env:DATABASE_MIGRATOR_URL` (PowerShell) or `export DATABASE_MIGRATOR_URL=...` (Bash) as shown in Step 5. |
| **`EINVAL: invalid argument, readlink` on `apps/web/.next`** | OneDrive syncing over an existing `.next` directory on Windows | Run `Remove-Item -Recurse -Force apps\web\.next -ErrorAction SilentlyContinue` before `pnpm build`, or clone the repo outside OneDrive. |
| **`ERR_PNPM_BAD_PM_VERSION` / multiple pnpm versions** | Wrong global `pnpm` version | Use `pnpm@10.34.10` (`npm install -g pnpm@10.34.10`). |
| **`/health/ready` fails or API crashes on start** | Containers not healthy or `.env` not loaded | Verify `docker compose ps` shows `healthy`, and launch API with `node --env-file=.env ./apps/api/dist/main.js`. |
| **`REQUIRE_DB_TESTS=true` fails with missing URL** | Missing one of the 5 test DB env vars | Copy all 5 URLs + `SESSION_SECRET` from Section 5.B. |
| **Test login returns `429`** | Exceeded `20/min` Redis-backed rate limit on repeated rapid runs | Wait 60 seconds or flush local test Redis keys (`docker exec ap-care-redis redis-cli FLUSHDB`). |

---

## 7. Repository Structure

```text
ally-care/
├── apps/
│   ├── api/                         # NestJS 11 + Fastify 5 modular monolith (M01–M12)
│   │   ├── openapi.json             # Canonical OpenAPI 3.1 contract (86 paths)
│   │   └── src/modules/             # m01..m12 (domain / application / infrastructure / api)
│   └── web/                         # Next.js 15 + React 19 + Tailwind v4 (24 workspace routes, 30 static pages)
├── packages/
│   ├── shared/                      # Canonical roles, error codes, tokens, synthetic guards, UUIDv7
│   └── db/                          # Drizzle ORM schemas, SQL migrations (0001..0007), seed & RLS tests
├── infra/                           # Dockerfiles (api/worker/web), init-roles.sql, gate-b-preflight.mjs, staging-smoke.mjs
├── tests/load/                      # k6 TC-PERF-01..07 synthetic scale benchmark suite
├── source-materials/                # Preserved SRC-001 (.docx), SRC-002 (.zip) & brand assets
├── docs/                            # 16 specification suites (product, UX, design, arch, security, QA)
├── .agents/                         # Persistent constraint rules & 12 reusable Agent Skills
├── IMPLEMENTATION_PLAN_AND_REPORT.md # Central hub: status board, blockers & roadmap
├── GATE_B_READINESS_DOSSIER.md      # External WS-4 Gate B checklist & sign-off dossier
├── PHASE_*.md                       # Phase 1–8 delivery, verification & security reports
├── AGENTS.md / GEMINI.md            # Coding-agent instructions
├── docker-compose.yml               # Local PG16 (55432), Redis 7, MinIO, Mailpit, optional ClamAV
└── .env.example                     # Synthetic local environment template
```

---

## 8. Quick-Start Reading Order

| Role | Start Here |
|---|---|
| **Founder / Executive Sponsor** | [`IMPLEMENTATION_PLAN_AND_REPORT.md`](IMPLEMENTATION_PLAN_AND_REPORT.md) → [`OPEN_DECISIONS.md`](docs/14-governance/OPEN_DECISIONS.md) → [`NAME_AND_TRADEMARK_RISK.md`](docs/01-market-research/NAME_AND_TRADEMARK_RISK.md) → [`RELEASE_CHECKLIST.md`](docs/10-quality-assurance/RELEASE_CHECKLIST.md) |
| **Software Engineers** | [`AGENTS.md`](AGENTS.md) → [`SYSTEM_ARCHITECTURE.md`](docs/07-system-architecture/SYSTEM_ARCHITECTURE.md) → [`DATABASE_DESIGN.md`](docs/08-data-and-integrations/DATABASE_DESIGN.md) → [`API_SPECIFICATION.md`](docs/08-data-and-integrations/API_SPECIFICATION.md) → [`PHASE_3_CLINICAL_SECURITY_MATRIX.md`](PHASE_3_CLINICAL_SECURITY_MATRIX.md) |
| **Product / UX / Design** | [`PRODUCT_REQUIREMENTS.md`](docs/03-product/PRODUCT_REQUIREMENTS.md) → [`DESIGN_SYSTEM.md`](docs/05-brand-and-design/DESIGN_SYSTEM.md) → [`SCREEN_INVENTORY.md`](docs/05-brand-and-design/SCREEN_INVENTORY.md) |
| **Legal / Privacy / Clinical** | [`REGULATORY_RESEARCH.md`](docs/09-security-and-compliance/REGULATORY_RESEARCH.md) → [`DATA_PRIVACY_FRAMEWORK.md`](docs/09-security-and-compliance/DATA_PRIVACY_FRAMEWORK.md) → [`CLINICAL_GOVERNANCE_REQUIREMENTS.md`](docs/09-security-and-compliance/CLINICAL_GOVERNANCE_REQUIREMENTS.md) |
| **Complete Documentation Index** | [`docs/00-foundation/DOCUMENTATION_INDEX.md`](docs/00-foundation/DOCUMENTATION_INDEX.md) |

---

## 9. Critical Governance & Safety Notices

- **Naming & Trademark Clearance (`DEC-001` — `PROPOSED`):** **`AP Care`** is the working name adopted after comparative research superseded legacy `Ally Care` (active Nigerian conflict with BAS Group's `ALLYCare`). Do **not** abbreviate to standalone **`APC`**, and do not file final trademarks, domains, or print collateral until Nigerian IP counsel clears CAC & Trademarks Registry checks.
- **No Live Student Data Before Gate B:** Qualified Nigerian legal/NDPA 2023/DPIA review, clinical/laboratory SOP sign-off, MLSCN partner verification, independent penetration testing, load/DR drills, and pilot institution written approval must precede any live data processing ([`RELEASE_CHECKLIST.md`](docs/10-quality-assurance/RELEASE_CHECKLIST.md) Part B).
- **Non-Negotiable Rules (`WNT-001`–`WNT-006`):** Zero automated expulsion/disciplinary actions; zero outcome-linked fees or hardcoded AE-FUNAI `₦30,000`/`30/70` splits; zero unapproved NDLEA/FME endorsement or integration claims; zero raw PAN/CVV card storage; 100% synthetic data in dev/staging/CI.
- **Disclaimer:** Documentation and code here are engineering specifications — **not** legal advice, regulatory approval, clinical protocol, or penetration-test certification.
