# Ally Care — Release Readiness & Go/No-Go Checklist

| Field | Value |
|---|---|
| **Document ID** | `QA-009` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Founder, Tech Lead & QA Lead |
| **Source References** | `SRC-001` (Sections 1–3, 12, 14, 16–18), `SRC-002` |
| **Dependencies** | [`../00-foundation/PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`../01-market-research/NAME_AND_TRADEMARK_RISK.md`](../01-market-research/NAME_AND_TRADEMARK_RISK.md), [`QA_STRATEGY.md`](QA_STRATEGY.md), [`SECURITY_TEST_CASES.md`](SECURITY_TEST_CASES.md), [`ACCESSIBILITY_TESTING.md`](ACCESSIBILITY_TESTING.md), [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) |

> **Two-Gate Rule:** Ally Care separates **(A) Staging / Synthetic Release** (no live student data allowed!) from **(B) Production Pilot Readiness Gate** (strict prerequisite before processing **a single real student's** health or screening record). **NO checkbox may be bypassed silently.** If any Gate B item is unchecked, status is **`NO-GO`** for live processing.

---

## Part A — Staging / Synthetic Release Checklist (Gate A)

*Applies to every release promoted to QA/Staging or internal stakeholder demos using **100% synthetic data**.*

### A.1 Synthetic Data & Boundary Hygiene
- [ ] Environment explicitly displays `SYNTHETIC DEMO DATA` banner (`#FDE68A` bg / `#272968` text) across all 5 workspaces (`NFR-022`, `TC-DOM-15`).
- [ ] **Zero** live/real student PII, health records, or production database dumps exist in Staging, logs, screenshots, or demos (`WNT-006`).
- [ ] Exported CSV/PDF files embed `SYNTHETIC` watermark & UTC timestamp.
- [ ] All external provider keys point strictly to **sandbox/mock** accounts (PSP test keys, mock SMS sink; zero real emails/SMS sent to real phone numbers).
- [ ] Feature flags for unapproved external/government/NDLEA/SIS integrations default strictly to **`false`** (`NFR-019`, `WNT-004`).
- [ ] Zero UI copy claims government endorsement, laboratory ownership, specimen collection by Ally Care, or diagnostic authority.

### A.2 Automated CI, Functional & Invariant Verification
- [ ] CI pipeline green on release Git SHA (`lint`, `typecheck`, architecture module-boundary check, secrets scan `gitleaks`, SAST `Semgrep`, container/dep scan).
- [ ] **100% pass rate** on all Always-On Invariants (`REGRESSION_TESTING.md` §3): multi-tenant isolation, RBAC/MFA, balanced double-entry ledger, 9-stage state machine, webhook idempotency, PHI-redaction log scan.
- [ ] Full `TC-DOM-01`–`25` and `TC-FIN-01`–`12` executed clean on Staging.
- [ ] Full `TC-SEC-01`–`22` automated negative suite clean (`0` unexpected `200`/`201` on denied routes; `EICAR` malware quarantined).
- [ ] OpenAPI 3.1 contract validation & drift check clean (`0` undocumented fields / accidental PHI exposure).
- [ ] Expand/contract schema migration verified on seeded `vN` dataset; RLS enabled (`FORCE ROW LEVEL SECURITY`) on all new tenant tables; append-only triggers intact.
- [ ] **0 open `P0`** defects and **0 open `P1`** defects across current milestone scope.

### A.3 UX, Accessibility & Nigerian Mobile Checks
- [ ] `axe-core` automated scan passes with `0` critical/serious violations across all updated screens (`TC-ACC-01`).
- [ ] Contrast check confirms zero `#54C1C9` / `#7A6FB8` body text or links on `#FFFFFF` / `#F4F7FB` (`TC-ACC-02`).
- [ ] Manual keyboard-only check confirms Student booking (`SCR-STU-01`–`06`) & Lab release (`SCR-LAB-02`–`06`) have no traps and visible focus (`TC-ACC-03`, `04`).
- [ ] 360px mobile viewport & throttled 3G check passes cleanly on core Student Portal flows (`NFR-015`).
- [ ] `AC-PRESUMP-CARD` wording verified: explicitly non-diagnostic, plain English, confirmatory testing required (`TC-ACC-10`).
- [ ] Zero hardcoded AE-FUNAI `₦30,000` or `30/70` splits found in code/seeds (`TC-FIN-10`).

### A.4 Staging Operational Basics
- [ ] `/health/live` and `/health/ready` green; logs structured & PHI-redacted (`NFR-016`).
- [ ] Staging smoke suite (`Tier 0`) passed post-deploy.
- [ ] Staging QA Evidence Bundle archived against release tag.

**Gate A Sign-Off:** Tech Lead `________` · QA Lead `________` · Product Lead `________` · Date (UTC): `________`

---

## Part B — Production Pilot Readiness Gate (Gate B — Live Data)

*Mandatory **Go / No-Go** gate before onboarding the first live tertiary institution or processing **any** real student record (`SRC-001` §§3, 14, 17–18). Every single non-engineering AND engineering gate below must show **`PASS` with attached evidence**.*

### B.1 Legal, Naming, Privacy & Regulatory Gates *(Non-Engineering — Hard Blockers)*
- [ ] **`DEC-001` Naming & Trademark Clearance:** CAC corporate name search, Nigerian Trademarks Registry search, and legal counsel clearance completed regarding `ALLYCare` / BAS Group conflict (`NAME_AND_TRADEMARK_RISK.md`) — final approved entity & brand name locked before public launch/contracts.
- [ ] **Company Registration & Governance Docs:** Operating entity incorporated; Terms of Service, Privacy Notice, Data Processing Agreement (DPA), and Institutional Controller/Processor allocation reviewed by qualified Nigerian legal counsel.
- [ ] **NDPA 2023 / NDPC GAID Review & DPIA:** Data Protection Impact Assessment (DPIA) formally completed & signed off (sensitive health data, lawful basis/consent wording, retention/deletion schedules, cross-border transfer assessment if hosting outside Nigeria, breach-notification workflow including NDPC timelines).
- [ ] **Data Protection Officer (DPO) / Privacy Contact:** Designated contact published and tested inside privacy notice & student support flows (`SCR-PUB-06`, `SCR-STU-09`).
- [ ] **Zero Unapproved Government Claims:** Final marketing, landing page (`SCR-PUB-01`), emails, and contracts scrubbed to confirm **zero** claims of NDLEA, Federal Ministry of Education, NUC, NBTE, or NCCE endorsement, mandate, or portal integration (`WNT-004`).
- [ ] **Pilot Institution Written Approval:** Signed MSA/pilot agreement & formal institutional approval covering programme rules, policy-permitted result recipients, suppression floor (`k`), fee schedule (outcome-neutral, no hardcoded historic terms), approved student notice version, and explicit confirmation of **no automated expulsion/disciplinary action** (`SRC-001` Rule 8).

### B.2 Clinical & Laboratory Governance Gates *(Non-Engineering — Hard Blockers)*
- [ ] **Clinical / Laboratory SOP Sign-Off:** Qualified medical/clinical/laboratory governance adviser approves screening SOPs, specimen collection/rejection/recollection rules, chain-of-custody records, preliminary vs. confirmatory wording, result-release sequence, and student dispute/appeal process (`SRC-001` §18).
- [ ] **MLSCN Partner Verification:** Every launch primary screening lab **and** confirmatory referral lab (GC-MS / LC-MS/MS capability) passes independent corporate, facility, and MLS practitioner licence verification (`PROVIDER_VERIFICATION.md`), with unexpired evidence files stored in private encrypted storage.
- [ ] **Signed Independent Lab Partner Agreements:** Contracts explicitly anchor specimen collection, testing, clinical validation, correction, and release responsibility to the independent laboratories (`SRC-001` Rule 5).
- [ ] **Outcome-Neutral Commercial Verification:** Fee schedules signed off verifying exact `10,000 bps` splits and **zero** payment/bonus dependency on positive/negative outcomes (`SRC-001` Rule 11).

### B.3 Security, Penetration Test & Privacy Hardening
- [ ] **Independent Penetration Test Completed:** Third-party/independent security assessment executed against staging (IDOR, cross-tenant, auth/MFA, Break-Glass, webhook replay, OWASP Top 10, cloud/KMS config); **`0` open `P0/Critical` or `P1/High` findings** with re-test proof attached.
- [ ] **Production Security Baseline Verified:** TLS 1.2+/1.3 + HSTS forced, strict CSP/security headers, KMS encryption at rest on DB + object storage + backups, private bucket ACLs (zero public lab docs/exports), secrets strictly in vault/secret manager with rotation procedure documented (`NFR-002`).
- [ ] **MFA Enforced 100%:** Verified active for all privileged roles (Lab MLS, Uni student-level clinical role, Ops, Finance, QA/Audit).
- [ ] **Zero Production Secrets / Debug Flags:** `NODE_ENV=production`, `SYNTHETIC` seeders blocked from running against prod, verbose stack traces disabled, unapproved integration flags locked to `false`.
- [ ] **Zero Raw Cardholder Data Confirmation:** Live PSP uses hosted/tokenised checkout only; verified zero PAN/CVV/PIN ingress or storage (`WNT-005`).

### B.4 Performance, Load Test & Accessibility Evidence
- [ ] **Load Test Report Attached:** Reproducible execution of all 7 provisional scenarios (`TC-PERF-01`–`07`) completed on production-like staging topology with published [`PERFORMANCE_AND_LOAD_TEST_STRATEGY.md`](PERFORMANCE_AND_LOAD_TEST_STRATEGY.md) report:
  - `TC-PERF-05`: `0` appointment overbookings under contention.
  - `TC-PERF-06`: `0` duplicate credits/settlements under duplicate/out-of-order replay (`0 kobo` variance).
  - `TC-PERF-07`: `0` cross-tenant disclosures under load.
- [ ] **Manual Accessibility Sign-Off:** `TC-ACC-01`–`10` verified including **NVDA desktop + TalkBack on mid-range Android**, `320px/400%` reflow, `44–48px` touch targets, SC 3.3.8 paste-friendly auth, and `#1D6F77` contrast audit (`DEC-008`).

### B.5 Infrastructure Resilience, Monitoring, Backup/Restore & Rollback
- [ ] **Automated Encrypted Backups Verified:** DB point-in-time recovery (or scheduled encrypted snapshots) + object storage versioning/replication active; target **RPO & RTO approved in writing**.
- [ ] **Live Restore Drill Passed:** Full backup restored cleanly into an isolated ephemeral environment confirming: (a) row counts match, (b) `SUM(debits) == SUM(credits)` (`0 kobo` variance), (c) audit log chain intact, (d) encrypted files decrypt properly, (e) elapsed restore time <= target RTO (`NFR-013`).
- [ ] **Monitoring, Alerting & Dashboards Live:** Real-time alerts configured & **test-fired** to on-call channel for: `5xx` spike, `/health/ready` failure, DB pool exhaustion, Redis outage, DLQ / webhook verification failures, queue lag breach, unexpected Break-Glass grant, repeated `403` cross-tenant/auth spike, and backup job failure. (All log sinks verified PHI-redacted!)
- [ ] **On-Call Roster & Operational Runbooks Rehearsed:** Named on-call escalation path (`INCIDENT_MANAGEMENT.md`), PSP outage procedure, lab credential expiry override/escalation, breach-reporting clock procedure (NDPC/counsel), and student urgent-support triage SLA active for pilot window.
- [ ] **Verified Rollback Plan & Kill Switches:** Tested artifact rollback procedure (`< 15 min` back to prior release image) compatible with expand/contract DB schema; emergency kill switches tested to pause new bookings/programme intake or suspend a tenant safely without deleting clinical/audit records.
- [ ] **Live PSP Sandbox→Production Cutover Dry Run:** Verified live PSP webhook URL, HTTPS cert, production HMAC secret in vault, dual-key rotation ready, and single controlled NGN 100 internal test transaction *(if PSP permits; refunded & reconciled to `0` net balance)* confirming exact live settlement ledger flow before student launch.

### B.6 Brand & Asset Finalisation
- [ ] Clean vector logo masters (`.svg`) & transparent PNG exports produced to replace lossy JPEG-in-`.png` source mockups (`SRC-GAP-002` / `DEC-009`).
- [ ] Approved tagline & favicon verified across desktop/mobile home-screen icons (`DEC-010`).

---

## Part C — Final Go / No-Go Decision Record (`Gate B`)

| Decision Field | Entry |
|---|---|
| **Release / Pilot Version Tag** | `v________________` (Commit SHA: `____________`) |
| **Pilot Institution & Cohort Scope** | `______________________________` (Max cohort size: `____`) |
| **Verified Launch Partner Labs** | Primary: `__________________` · Confirmatory: `__________________` |
| **Final Determination** | `[ ] GO — Approved for Controlled Live Pilot` &nbsp;&nbsp; `[ ] NO-GO — Blocked (see open items below)` |
| **Open Blocking Items / Conditions** | *(List ID, owner, deadline — must be empty for `GO`)* |

| Required Sign-Off Role | Name | Signature / Ref | Date (UTC) |
|---|---|---|---|
| **Founder / Executive Sponsor** | | | |
| **Tech Lead / Engineering Lead** | | | |
| **QA & Accessibility Lead** | | | |
| **Finance / Ledger Governance Owner** | | | |
| **Qualified Legal / NDPA Adviser** | | | |
| **Clinical / Lab Governance Adviser** | | | |
| **Pilot Institution Authorised Lead** | | | |
