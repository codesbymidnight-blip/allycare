# AP Care — Gate B Readiness Dossier, External `WS-4` Action Pack & Rollback Runbook

| Field | Value |
|---|---|
| **Document ID** | `GOV-GB-001` |
| **Last Updated** | `2026-12-26` |
| **Engineering Status (Phases 0–11 / Gate A)** | **`READY`** (`98/98` unit/integration + `66/66` Playwright/`axe-core` E2E = **`164/164` PASS**, **`44/44 FORCE RLS`**, **`0` prod vulns**, **`0` fixable CRITICAL/HIGH Trivy CVEs**, **`86` OpenAPI paths**, cloud staging pack ready) |
| **Live Pilot Status (Gate B — Real Student Data)** | **`NO-GO — BLOCKED`** *(Hard-enforced by `infra/scripts/gate-b-preflight.mjs --mode=require-gate-b` exit code `2`)* |
| **Mandatory Rule** | **Zero real student health or screening records** may enter any AP Care environment until every item in §§1–4 below is closed with signed evidence and §5 shows unanimous Go/No-Go approval. |

---

## 1. External `WS-4` Action Pack *(Exact Decisions & Counsel Questions)*

> **Ready-to-Dispatch Engagement Packages (Phase 12 — Option B):** See [`docs/14-governance/ws4-packages/README.md`](docs/14-governance/ws4-packages/README.md) for copy-ready briefs:
> [01 CAC/TM](docs/14-governance/ws4-packages/01_CAC_AND_TRADEMARK_COUNSEL_BRIEF.md) · [02 NDPA/DPIA](docs/14-governance/ws4-packages/02_NDPA_2023_DPCO_AND_DPIA_PACKAGE.md) · [03 Clinical/MLSCN](docs/14-governance/ws4-packages/03_CLINICAL_AND_MLSCN_GOVERNANCE_PACK.md) · [04 Pilot MSA](docs/14-governance/ws4-packages/04_PILOT_INSTITUTION_MSA_TERM_SHEET.md) · [05 Pen-Test RFP](docs/14-governance/ws4-packages/05_EXTERNAL_PENTEST_RFP.md) · [06 Vendor Scorecards](docs/14-governance/ws4-packages/06_PSP_AND_DND_VENDOR_SCORECARD.md).

| Decision ID | Owner / Specialist | Exact Question / Action Required to Clear | Status |
|---|---|---|---|
| **`DEC-001`** | Nigerian IP / Corporate Counsel | Run live **CAC name reservation** for `AP Care Health Technologies Limited` and **Trademarks Registry search** (Nice Classes `35, 36, 42, 44`) clearing against BAS Group's `ALLYCare` / `ALLY Healthcare Limited`. Confirm domains (`apcare.ng`, `apcare.com.ng`, `apcare.com`). *(Never abbreviate to standalone `APC`.)* | **`BLOCKED`** |
| **`DEC-016`** | Founder + Pilot Institution | Select **one** pilot tertiary institution and execute a **non-punitive, support-first pilot MSA** specifying cohort scope, confirmatory pathway, outcome-independent fee schedule, policy-permitted recipients, and explicit ban on automated expulsion/admission denial/disciplinary action. | **`BLOCKED`** |
| **`DEC-017`** | Nigerian DPCO / Privacy Counsel | Provide written **NDPA 2023 cross-border residency opinion** comparing Nigerian Tier-3 local cloud vs. AWS `af-south-1` / `eu-west-1` with SCCs + Transfer Impact Assessment (TIA) before provisioning production cloud infrastructure & managed PITR backups. | **`BLOCKED`** |
| **`DEC-018`** | Nigerian DPCO / Privacy Counsel | Validate tripartite **Controller / Processor** allocation (Institution = Controller; Partner Lab = Independent Controller for clinical records; AP Care = Processor + Security/Audit Controller) and execute signed DPAs. | **`BLOCKED`** |
| **`DEC-019`** | Nigerian DPCO / Privacy Counsel | Redline student privacy notice copy, validate lawful basis (avoiding coerced checkbox consent), define **under-18 minor/guardian SOP**, publish **DPO contact** inside `SCR-PUB-06` / `SCR-STU-09`, and sign the **NDPA §28 DPIA**. | **`BLOCKED`** |
| **`DEC-021`** | Independent Clinical / MLSCN Adviser | Approve screening SOPs, analyte panel, specimen rejection/recollection criteria, chain-of-custody records, preliminary vs. confirmatory (`GC-MS` / `LC-MS/MS`) wording, optional MRO review, dual-control thresholds, and appeals SOP. Verify every launch primary + confirmatory lab holds unexpired **MLSCN** accreditation and signed independent responsibility agreements. | **`BLOCKED`** |
| **`DEC-022`** | Counsel + Clinical + Finance | Approve written **data retention durations** & legal-hold rules against Nigerian medical and FIRS tax minimums. *(Never hardcode destructive deletion of clinical, custody, ledger, or audit rows.)* | **`BLOCKED`** |
| **`DEC-014`** | Founder + Finance | Finalise primary & backup Nigerian **PSP** (`Paystack` / `Monnify` / `Flutterwave` / `Remita` — verify if pilot institution mandates TSA/Remita) and complete live KYC. Run single controlled NGN 100 internal test transaction + refund to `0` net balance prior to student launch. | **`PROPOSED`** |
| **`DEC-023`** | Ops / Engineering | Select 1 **DND-verified Nigerian SMS vendor** (`Termii` / `Africa's Talking` / `Infobip`) + 1 transactional email vendor (`Resend` / `Postmark` / `SES` / `ZeptoMail`) with NDPA DPA and sender-ID registration lead time. | **`PROPOSED`** |

---

## 2. Pre-Gate B Manual & External Verification Worksheets

### 2.1 Independent External Penetration Test (`DEC-024`)
- **Required Scope:** Cross-tenant IDOR, RLS pool reset, RBAC/ABAC bypass, MFA/TOTP replay, Break-Glass abuse, confidential appeal isolation, export download revocation, webhook replay/HMAC forgery, EICAR/MIME upload bypass, OWASP Top 10, and cloud/KMS config.
- **Exit Criterion:** **`0` open Critical / `P0` or High / `P1` findings** with attached re-test verification.
- **Env Reference:** `GATE_B_PENTEST_REPORT_REF=<report-id>`

### 2.2 Manual Assistive-Technology Sign-Off (`TC-ACC-03`, `04`, `05`)
- [ ] **Desktop NVDA** (Windows + Chrome/Firefox): sign-in/MFA, consent checkboxes/errors, lab MLS release gate, university suppressed aggregate view, audit explorer.
- [ ] **Mobile Android TalkBack** (mid-range Android, `360px` viewport, 3G throttle: `400 ms` RTT / `1.6 Mbps`): sign-in, consent, hosted checkout handoff, slot booking, calm Lavender/Plum `PresumptivePositiveCard`.

### 2.3 Full `15-Minute` Staging-Topology `k6` Execution (`tests/load/`)
Run against production-like staging topology (asserting `X-Ally-Env: synthetic-load`):
- [ ] `tc-perf-01-sessions.js` (`500` concurrent VUs × `15m`)
- [ ] `tc-perf-02-mixed-rps.js` (`100 RPS` × `15m`)
- [ ] `tc-perf-03-burst.js` (`200 RPS` × `60s` burst + recovery)
- [ ] `tc-perf-04-cohort-scale.js` (`10,000` synthetic students via `pnpm db:seed:load`)
- [ ] `tc-perf-05-booking-contention.js` (`0` overbookings)
- [ ] `tc-perf-06-webhook-replay.js` (`0` duplicate credits / `0 kobo` variance)
- [ ] `tc-perf-07-cross-tenant-load.js` (`0` cross-tenant leaks)

---

## 3. Emergency Rollback (`< 15 min`) & Safe Kill-Switch Runbook (`RELEASE_CHECKLIST.md` §B.5)

1. **Application Image Rollback (Expand/Contract Compatible):**
   - Pin & redeploy the previous verified immutable container image digest for `api`, `worker`, and `web`.
   - Confirm `/health/live`, `/health/ready`, and `node infra/scripts/staging-smoke.mjs` exit `0`.
   - Because all migrations follow expand-and-contract (`0001`–`0007`), **never** run destructive `DROP` rollbacks on clinical, custody, ledger, or audit tables.
2. **Safe Tenant Kill Switch (Non-Destructive):**
   - If an institution experiences an incident, transition `tenants.status = 'suspended'` via authorised `OPS_SUPER_ADMIN` workflow. Existing records stay intact & audited while `AuthService` immediately blocks new logins (`ERR_TENANT_SUSPENDED`).
3. **Programme Intake Pause:**
   - Pause new registrations/bookings without affecting in-flight specimen processing or already-released results.
4. **Incident & Breach Notification Clock:**
   - Follow [`docs/09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md`](docs/09-security-and-compliance/INCIDENT_RESPONSE_PLAN.md) and notify qualified privacy counsel / DPO immediately for NDPC timeline assessment.

---

## 4. Executable Pre-Flight Command

```powershell
# Staging audit (passes when Gate A invariants pass; prints Gate B NO-GO clearly)
node infra/scripts/gate-b-preflight.mjs --mode=staging-audit

# Hard production cutover gate (exits 2 unless ALL 4 external sign-off env refs are set!)
node infra/scripts/gate-b-preflight.mjs --mode=require-gate-b
```

---

## 5. Final 7-Role Gate B Go / No-Go Sign-Off

| Required Sign-Off Role | Name | Signature / Ref | Date (UTC) |
|---|---|---|---|
| **Founder / Executive Sponsor** | | | |
| **Tech Lead / Engineering Lead** | | | |
| **QA & Accessibility Lead** | | | |
| **Finance / Ledger Governance Owner** | | | |
| **Qualified Legal / NDPA Adviser** | | | |
| **Clinical / Lab Governance Adviser** | | | |
| **Pilot Institution Authorised Lead** | | | |
