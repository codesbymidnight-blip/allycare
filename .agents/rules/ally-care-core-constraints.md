# AP Care — Persistent Core Constraints Rule

> **Rule ID:** `RULE-ALLY-001` | **Status:** `ACTIVE — MANDATORY` | **Last Updated:** `2026-12-21`
> **Applies To:** Every agent, prompt, design artefact, document, review, and future code change in the AP Care workspace.
> **Companion Specs:** [`AGENTS.md`](../../AGENTS.md) · [`GEMINI.md`](../../GEMINI.md) · [`PROJECT_CHARTER.md`](../../docs/00-foundation/PROJECT_CHARTER.md)

---

## 1. Pre-Development & Live-Data Approval Gates

1. **NO application code before explicit approval:** Do not create `package.json`, `tsconfig.json`, `.ts`/`.tsx`/`.js`/`.py` source files, executable `.sql` migrations, Dockerfiles, or install dependencies until the founder explicitly authorises implementation (Gate A).
2. **NO live student data before full compliance sign-off (Gate B):** Qualified Nigerian legal/NDPA 2023 counsel, clinical/laboratory governance adviser, MLSCN lab verification, and security test evidence are mandatory prior to real student data processing.
3. **Synthetic data only:** Use obviously synthetic fixtures everywhere in dev, staging, demos, screenshots, tests, and AI prompts. Label UI demos with a persistent **`SYNTHETIC DEMO DATA`** badge.

---

## 2. Clinical & Ethical Safety Gates (`SRC-001` §3)

4. **Coordination platform ONLY:** AP Care never owns labs, collects/processes specimens, executes tests, or interprets/authorises clinical results.
5. **Presumptive ≠ Definitive:** Preliminary immunoassay reactivity MUST be labelled **`presumptive_positive`** requiring confirmatory **GC-MS / LC-MS/MS** testing via an accredited/verified partner lab (`FR-012`, `FR-033`). Reject clinical diagnosis or stigmatising terms (`positive` on preliminary, `failed_test`, `drug_user`, `addict`, `clean`).
6. **ZERO automated adverse actions:** Screening outcomes MUST NEVER trigger expulsion, admission denial, registration block, hostel eviction, scholarship revocation, or disciplinary referral (`FR-039`).
7. **Immutable result history:** Corrections/amendments append a linked version (`version + 1`) preserving original result, reason code, timestamp, and authorising credentialed professional (`FR-038`).
8. **AI safety boundary:** Never substitute AI-generated clinical, toxicology, medical, legal, privacy, or tax reasoning for qualified professional sign-off.

---

## 3. Multi-Tenancy, Security & Privacy Gates (`ADR-006`, `ADR-007`)

9. **Deny-by-default + Server-side enforcement:** Every tenancy check, permission, workflow transition, and business invariant MUST execute server-side.
10. **Never trust client `tenant_id`:** Derive active tenant solely from server-verified session membership; mismatches return `HTTP 403` + security audit event.
11. **PostgreSQL RLS defence-in-depth:** Tenant-scoped tables carry `NOT NULL tenant_id`, composite FKs, `FORCE ROW LEVEL SECURITY`, `NOBYPASSRLS` app role, and transaction-local `SET LOCAL` (fail closed when unset).
12. **Role boundaries:**
    - **Student Portal:** Own records only.
    - **Laboratory Portal:** Active `(provider_id, tenant_id, programme_id, service_scope)` assignment grants only.
    - **University Dashboard:** Aggregate reporting by default with small-group suppression (`k`); student-level access requires explicit authorised role, documented purpose, and audit log.
    - **AP Care Ops Console:** **Zero blanket clinical access** — break-glass requires reason, target `order_id`, distinct approver, short TTL, alert, and QA review (`FR-055`).
    - **Quality & Audit Workspace:** Read/oversight strictly within QA/compliance remit.
13. **Zero PHI leakage:** Never place PHI/PII/analytes/outcomes in URLs, logs, Sentry/telemetry, analytics, Redis keys without scope, or SMS/email/push notifications (`FR-045`).

---

## 4. Financial Integrity Gates (`ADR-008`, `DEC-004`)

14. **Outcome-neutral economics:** Zero fees, splits, commissions, bonuses, or KPIs tied to positive or negative screening outcomes.
15. **Integer kobo double-entry ledger:** `amount_kobo BIGINT > 0` with `DEBIT`/`CREDIT`; every posted journal satisfies `SUM(DEBIT) == SUM(CREDIT)` before commit; posted journals are immutable (reversals only).
16. **Ring-fenced pass-through cash:** Lab payables, institution allocations, tax reserves, and confirmatory reserves stay segregated from AP Care operating cash.
17. **Verified payments only:** Hosted PSP checkout (zero raw card fields); HMAC webhook verification + S2S re-verify + idempotency before granting fulfilment.
18. **No hardcoded historic pricing:** Never default AE-FUNAI `₦30,000` or `30/70` split. All fees are configurable per institution/programme.

---

## 5. Brand, Workspace & Truthfulness Gates (`SRC-002`, `DEC-001`, `DEC-008`)

19. **Preserve 5 exact workspaces & 12 exact modules** named in [`PROJECT_CHARTER.md`](../../docs/00-foundation/PROJECT_CHARTER.md) and [`AGENTS.md`](../../AGENTS.md).
20. **Preserve supplied palette untouched:** `#3B3E95`, `#54C1C9`, `#7A6FB8`, `#272968`, `#333333`, `#F4F7FB`. Do **not** use raw `#54C1C9` for text/links/badges on `#FFFFFF`/`#F4F7FB` (`2.13:1` / `1.98:1` fails WCAG 2.2 AA) — use `PROPOSED` `#1D6F77` (teal) and `#5E5399` (lavender) on light surfaces.
21. **Visual & claim honesty:** Zero fake NDLEA/Ministry/MLSCN/university seals, endorsements, portal-integration claims, or stock portraits presented as real staff/students. Never use `source-materials/brand-assets/initial_concepts/`.
22. **Naming gate (`DEC-001` = `PROPOSED`):** Use **`AP Care`** (`AP Care Health Technologies Limited`) as the working name (superseding legacy `Ally Care` due to `ALLYCare` / BAS Group conflict; `ap Care - App` & `Ally Partner Care` rejected). **Never abbreviate to standalone `APC`**, and never state the name is legally cleared before CAC/Trademarks Registry counsel sign-off.
23. **Epistemic discipline:** Always distinguish **VERIFIED FACT** vs. **`PROPOSED`** vs. **`OPEN DECISION`**. Mark unknown competitor metrics `"Not publicly disclosed"`. Never fabricate citations, URLs, vendor quotes, or approvals.
