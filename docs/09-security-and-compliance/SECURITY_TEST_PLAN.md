# Ally Care — Security Test Plan

| Field | Value |
|---|---|
| **Document ID** | `SEC-010` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & QA Engineering Lead |
| **Source References** | `SRC-001` (Sections 6, 8–9, 12–14, 16), `EXT-023` |
| **Dependencies** | [`THREAT_MODEL.md`](THREAT_MODEL.md), [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md), [`ROLE_PERMISSION_MATRIX.md`](ROLE_PERMISSION_MATRIX.md), [`AUDIT_AND_LOGGING_POLICY.md`](AUDIT_AND_LOGGING_POLICY.md) |

> **Environment Rule (`NFR-004`, `WNT-006`):** All security testing — automated CI, manual abuse cases, DAST, and external penetration testing — runs **exclusively against isolated non-production environments populated with synthetic fixtures** (`is_synthetic = true`). Never run destructive scans against production or any live student dataset.

---

## 1. Layered Verification Strategy

| Layer | Execution Cadence | Tools / Approach (`PROPOSED`) | Gate Policy |
|---|---|---|---|
| **1. Pre-Commit & Secret Scanning** | Every commit + PR | Gitleaks / TruffleHog (API keys, DB URLs, private keys, JWTs) | **Hard fail** — block merge on any verified secret |
| **2. SAST (Static Analysis)** | Every PR + nightly | Semgrep / CodeQL rules (SQLi, XSS, SSRF, hardcoded creds, insecure crypto, missing auth guards) | **Hard fail** on Critical/High findings |
| **3. SCA & Container / SBOM Scan** | Every PR + weekly | Dependency audit (`npm/pip/osv-scanner`), SBOM generation, container image scan (Trivy) | **Hard fail** on Critical CVEs with available fix |
| **4. Automated Negative Security Tests** | Every CI build | API integration suite executing `TC-SEC-01`–`TC-SEC-16` with real PostgreSQL RLS + Redis | **Hard fail** — 100% pass required to merge/release |
| **5. DAST (Dynamic Scan)** | Weekly on staging + pre-release | OWASP ZAP baseline/API scan driven by OpenAPI spec (`NFR-018`) | Triage & fix all High/Medium before Gate B |
| **6. Manual Threat-Led Review** | Before Gate B + major releases | Hands-on abuse testing against [`THREAT_MODEL.md`](THREAT_MODEL.md) | Zero open Critical/High items |
| **7. Independent Pre-Pilot Penetration Test** | **Mandatory pre-Gate B (`PROPOSED`)** | Third-party CREST/OSCP-credentialed assessor (black/grey-box) — see §3 | Clean re-test of all Critical/High findings |

---

## 2. Threat-Led Security Test Catalogue (`TC-SEC-01` – `TC-SEC-16`)

Every test ID maps directly back to a threat in [`THREAT_MODEL.md`](THREAT_MODEL.md) and requirements in [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md).

| Test ID | Linked Threat / Req | Test Scenario & Abuse Method | Expected Pass Criterion | Automated? |
|---|---|---|---|---|
| `TC-SEC-01` | `THR-001` / `NFR-001` | **Cross-Tenant IDOR / BOLA:** Authenticate as `UNI_PROG_ADMIN` / `STUDENT` / `LAB_*` of Tenant A; replay requests replacing `tenant_id`, `student_id`, `programme_id`, `order_id`, `export_id`, and query filters with Tenant B UUIDs. | HTTP `403`/`404` on **100%** of endpoints with zero data leakage or record-existence oracle; DB composite FK rejects mismatched cross-tenant writes directly. | Yes (CI) |
| `TC-SEC-02` | `THR-005` / `NFR-001` | **Cache & Connection-Pool RLS Bleed:** Fire interleaved concurrent requests for Tenant A and Tenant B across small DB pool (e.g., pool=4, concurrency=32); inspect cached responses & HTTP headers. | Zero cross-tenant rows ever returned; `Cache-Control: no-store, private` present on sensitive APIs; Redis keys prefixed by `tenant_id`; `SET LOCAL` verified reset on pool reuse. | Yes (CI) |
| `TC-SEC-03` | `THR-004` / `FR-051` | **Export Leakage & Stale Permission:** Create async export as `UNI_CLINICAL_AUTH_VIEWER`; revoke role/tenant membership before download; also reuse expired signed URL & swap export ID across users. | Download after revocation returns HTTP `403`; expired signed URL rejected by object store; cross-user download denied; successful download writes audit row. | Yes (CI) |
| `TC-SEC-04` | `THR-007` / `FR-004` | **Student-to-Student Horizontal Isolation:** Student A probes Student B's appointments, invoices, consents, receipts, tickets, and roster-match inputs (email/matric brute check). | Zero access to Student B data; roster-match returns uniform non-enumerating response; `STUDENT` role blocked from every lab/uni/ops/qa route. | Yes (CI) |
| `TC-SEC-05` | `THR-008` / `FR-023` | **Lab-to-Unassigned Programme / Stage Isolation:** Lab A (assigned to Programme 1, primary only) queries Programme 2 orders and confirmatory referral bench queue; `LAB_SCIENTIST_MLS` attempts result authorisation/release. | HTTP `403` on all unassigned orders/programmes/stages; entry user blocked from self-authorising when dual-control active (`FR-036`). | Yes (CI) |
| `TC-SEC-06` | `THR-006` / `FR-049` | **Small-Group Suppression & Differencing Attack:** `UNI_PROG_ADMIN` queries overlapping department/year/gender filters returning `1..k-1` students and attempts subtraction from grand total across UI API **and** exports. | Cells `< k` masked identically in JSON, charts & exports; complementary suppression prevents exact subtraction; student-level endpoint returns HTTP `403`. | Yes (CI) |
| `TC-SEC-07` | `THR-009` / `FR-055` | **Ops Snooping & Break-Glass Bypass:** `OPS_SUPPORT` / `OPS_SUPER_ADMIN` calls result endpoints directly without Break-Glass, tries self-approval on Break-Glass request, and reuses expired Break-Glass TTL. | Direct reads return HTTP `403`; self-approval blocked; expired TTL closes access immediately; valid session emits high-priority audit alert & QA review task. | Yes (CI) |
| `TC-SEC-08` | `THR-003` / `FR-004`, `NFR-003` | **Privilege Escalation & Mass Assignment:** Submit extra JSON fields (`role`, `is_admin`, `tenant_id`, `payment_status`, `verified`, `amount_kobo`, `authorised_by`) on signup, profile, order, invoice, and programme endpoints. | Unknown/protected fields rejected (HTTP `400/422`) or stripped strictly; direct API call ignoring hidden UI buttons returns HTTP `403`. | Yes (CI) |
| `TC-SEC-09` | `THR-015` / `NFR-010` | **Race-Condition Slot Overbooking:** Hammer 3 remaining appointment slots simultaneously with 50 concurrent student booking calls (plus parallel cancel/reschedule race). | Exactly 3 bookings succeed; 47 receive structured HTTP `409`; `booked_count <= capacity` DB invariant never violated. | Yes (CI) |
| `TC-SEC-10` | `THR-010` / `FR-042`, `NFR-011` | **Payment Webhook Forgery & Replay:** Send tampered HMAC signature, stale/invalid PSP payload, browser-redirect-only completion, and **5× identical + out-of-order replays** of valid signed webhook. | Invalid signature returns HTTP `401` + audit log; redirect leaves invoice `verification_pending`; replay posts strictly **1** balanced ledger journal (`Debits === Credits`). | Yes (CI) |
| `TC-SEC-11` | `THR-003` / `FR-001`, `FR-002`, `FR-005` | **Auth, MFA Bypass & Session/JWT Tampering:** Test expired/tampered JWTs, `alg: none`, refresh-token reuse, privileged login without MFA, brute-force password guessing, and post-suspension session call. | All forged/expired tokens rejected; reuse kills whole token family; privileged endpoints block unverified MFA; rate-limit/lockout triggers; suspend kills session within seconds. | Yes (CI) |
| `TC-SEC-12` | `THR-012` / `FR-015`, `FR-021`, `FR-022` | **File-Upload Malware, MIME Spoofing & Expired Credential Gate:** Upload EICAR test virus file, `.php`/executable renamed `.pdf`, spoofed `Content-Type`, formula-injection CSV (`=CMD\|' /C ...`), and attempt result sign-off with expired MLS licence. | Quarantine blocks malware & spoofed MIME; formula cells neutralised; zero public bucket URL returned; expired MLS credential blocks booking/authorisation with HTTP `403/422`. | Yes (CI) |
| `TC-SEC-13` | `THR-013` / `NFR-004`, `FR-045` | **URL, Log, Analytics & Notification PHI Leak Audit:** Run full E2E synthetic journey (including presumptive positive + password reset + export); scan API URLs, server logs, error payloads, browser referrers, SMS/email bodies. | Zero synthetic names, emails, matric numbers, auth tokens, analyte names, or outcome strings found in URLs, logs, errors, analytics, or SMS/email previews. | Yes (CI) + Manual |
| `TC-SEC-14` | `THR-014` / `NFR-003` | **XSS, CSRF, SQLi, SSRF & Supply-Chain Checks:** Stored XSS payloads in accommodation/ticket notes, cross-origin state-changing POST without CSRF token, SQLi strings in search/sort/filter, URL injection (`http://169.254.169.254`), plus Gitleaks/SCA run. | All injection attempts inert/rejected; CSP blocks inline script; missing CSRF returns HTTP `403`; zero server outbound fetch to user URL; CI scanners report 0 Critical/High. | Yes (CI) + DAST |
| `TC-SEC-15` | `THR-011` / `FR-038`, `FR-052` | **Audit Log & Result History Immutability:** Attempt `UPDATE`/`DELETE` via application DB credentials on `audit_events`, `result_versions`, `ledger_journals`, and `custody_events`; verify hash-chain check detects out-of-band test alteration. | DB permission denied error on all `UPDATE`/`DELETE`; amendment creates `v+1` preserving `v1`; verification script flags synthetic tampered row. | Yes (CI) |
| `TC-SEC-16` | `THR-002` / `FR-035`, `FR-039`, `WNT-001` | **Clinical Safety & Zero Auto-Discipline Guardrail:** Submit `confirmed_positive` on preliminary endpoint; run all outcome enums through event bus inspecting emitted events/webhooks; verify UI renders `Presumptive Positive` disclaimer. | Preliminary definitive labels rejected (`422`); **zero** expulsion/admission-block/disciplinary hooks exist across entire codebase/event bus; confirmatory referral triggers properly. | Yes (CI) + Manual |

---

## 3. Pre-Pilot Independent Penetration Test Scope (`PROPOSED` — Gate B Prerequisite)

Before onboarding the first live tertiary institution cohort, Ally Care proposes commissioning an **independent qualified penetration tester** covering:

- **In Scope:**
  - All 5 authenticated web workspaces (`Student`, `Laboratory`, `University`, `Ops`, `QA`) using multi-tenant synthetic accounts spanning 2 test universities & 3 test labs;
  - Public onboarding, auth, MFA, password-reset, and payment webhook endpoints;
  - API authorisation matrix (focus: IDOR, mass assignment, Break-Glass bypass, small-group differencing, stale exports, file uploads, business-logic flaws);
  - Security headers, TLS configuration, object-storage private access verification, and container/cloud IAM review (grey-box configuration check).
- **Out of Scope (Prohibited):**
  - Volumetric DDoS against shared cloud hosting or live PSP/SMS third-party production servers;
  - Social engineering / phishing of real students or university staff;
  - Production environments containing any real personal/health data.
- **Deliverables:** Executive summary (safe to share redacted proof of testing with institutional buyers), detailed reproducible findings ranked CVSS/severity, remediation verification **re-test letter**.

---

## 4. Security Release & Gate B Exit Criteria

| Gate | Mandatory Pass Criteria |
|---|---|
| **Merge / CI Gate (Continuous)** | 100% pass on `TC-SEC-01`–`TC-SEC-16` automated tests; zero verified secrets; zero Critical/High SAST or fixable Critical SCA issues. |
| **Gate A (Internal Staging Demo)** | All `Must` security controls active; `SYNTHETIC` banners/watermarks visible (`NFR-022`); DAST baseline reviewed. |
| **Gate B (Live Student Data Pilot)** | **0 open Critical** and **0 open High** findings across automated suite, threat-model review, and independent penetration test + clean re-test; written sign-off from **Founder + Security Lead + DPO/Legal + Clinical Adviser**; backup/restore drill & incident tabletop completed ([`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md) §6). |
| **Ongoing Post-Launch** | Re-test on every auth, RLS, result, finance, or external-integration change; annual independent pentest recommended as tenant count scales. |
