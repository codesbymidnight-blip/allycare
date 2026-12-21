# Ally Care — Threat Model

| Field | Value |
|---|---|
| **Document ID** | `SEC-002` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Architecture Lead |
| **Source References** | `SRC-001` (Sections 3–6, 8–14, 16), `EXT-023` |
| **Dependencies** | [`SECURITY_ARCHITECTURE.md`](SECURITY_ARCHITECTURE.md), [`ROLE_PERMISSION_MATRIX.md`](ROLE_PERMISSION_MATRIX.md), [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md) |

> **Methodology Note:** Threat analysis combines **STRIDE** (*Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege*) with **Healthcare & Multi-Tenant Abuse-Case Analysis** tailored to Nigerian tertiary drug-screening coordination. Ratings reflect **inherent pre-mitigation risk** (`Likelihood × Impact`); residual ratings assume all listed mitigations pass verification in [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md).

---

## 1. System Data-Flow & Trust Boundaries

```mermaid
flowchart LR
    subgraph TB0["Trust Boundary 0: Untrusted Internet"]
        STU["Student Browser / Mobile"]
        LAB["Partner Lab Staff Browser"]
        UNI["University User Browser"]
        OPS["Ops / QA Staff Browser"]
        PSP["Hosted PSP / SMS Gateway"]
    end

    subgraph TB1["Trust Boundary 1: Edge / DMZ"]
        EDGE["CDN / WAF / TLS 1.3"]
    end

    subgraph TB2["Trust Boundary 2: App & Auth Core"]
        API["Modular Monolith API (RBAC + ABAC)"]
        WRK["Async Workers (Export / Comms / Recon)"]
    end

    subgraph TB3["Trust Boundary 3: Persistent Stores"]
        PG["PostgreSQL (Multi-Tenant + RLS)"]
        RDS["Redis (Sessions / Cache / Queue)"]
        OBJ["Private Object Storage (AV Scanned)"]
        AUD["Append-Only Audit Store"]
    end

    STU -->|"HTTPS (Session Cookie)"| EDGE
    LAB -->|"HTTPS (Session + MFA)"| EDGE
    UNI -->|"HTTPS (Session + MFA*)"| EDGE
    OPS -->|"HTTPS (Session + MFA)"| EDGE
    PSP -->|"Signed Webhook (HMAC)"| EDGE

    EDGE -->|"Validated Request"| API
    API -->|"SET LOCAL tenant_id"| PG
    API -->|"Namespaced Keys"| RDS
    API -->|"Quarantine / Signed URL"| OBJ
    API -->|"Append Event"| AUD
    API -. "Outbox Job (No PHI)" .-> WRK
    WRK --> PG
    WRK --> OBJ
    WRK --> AUD
    WRK -->|"Outbound Allow-List"| PSP
```

*Trust Boundary Highlights:*
- **TB0 → TB1:** Spoofed callers, credential stuffing, forged webhooks, XSS/injection payloads, malicious file uploads.
- **TB1 → TB2:** Parameter tampering (IDOR, mass assignment), privilege escalation, tenant context spoofing, race conditions.
- **TB2 → TB3:** Connection-pool RLS bleed, shared cache collisions, worker stale-permission export reads, audit/result tampering.
- **Internal Human Boundary:** Curious Ally Care Ops staff, non-clinical University Deans attempting student re-identification, compromised privileged accounts, or rogue lab personnel.

---

## 2. Rating Scale

- **Likelihood (`L`):** `High` (routine/common attempt) · `Medium` (requires modest skill/access) · `Low` (complex chain or rare insider collusion).
- **Impact (`I`):** `Critical` (student harm/expulsion, cross-tenant health breach, statutory NDPA penalty, systemic fraud) · `High` (single-record clinical leak, financial loss, clinical integrity failure) · `Medium` (temporary outage, minor metadata leak).
- **Overall Risk Tier:** `CRITICAL` · `HIGH` · `MEDIUM`.

---

## 3. Ranked Threat Register (`THR-001` – `THR-016`)

| ID | Threat Scenario | STRIDE | L / I | Risk | Concrete Mitigation Controls | Linked Test / Req |
|---|---|---|---|---|---|---|
| `THR-001` | **Cross-Tenant IDOR / BOLA:** User from University A alters `tenant_id`, `student_id`, `programme_id`, or `order_id` to read or mutate University B records. | I, T, E | High / Critical | **CRITICAL** | Server derives tenant strictly from active session (`FR-003`); composite `(tenant_id, id)` FKs; PostgreSQL RLS (`SET LOCAL`); uniform 403/404; UUIDs/ULIDs. | `TC-SEC-01`, `NFR-001` |
| `THR-002` | **Presumptive-Positive Mislabelling / Auto-Discipline:** UI/API labels immunoassay positive as definitive diagnosis, or downstream hook blocks matriculation/expels student. | T, I (Clinical Harm) | Med / Critical | **CRITICAL** | Hard enum constraint rejecting definitive labels on preliminary stage (`FR-035`); mandatory confirmatory workflow (`FR-033`); zero disciplinary webhooks/triggers (`FR-039`, `WNT-001`). | `TC-SEC-16`, `TC-DOM-xx` |
| `THR-003` | **Account Takeover on Privileged Role:** Phishing/credential stuffing compromises `LAB_DIRECTOR_AUTH`, `OPS_SUPER_ADMIN`, `OPS_FINANCE`, or `UNI_CLINICAL_AUTH_VIEWER`. | S, E | Med / Critical | **CRITICAL** | Mandatory TOTP MFA (`FR-002`); Argon2id; login rate-limit + lockout; short privileged session TTL; step-up re-auth for high-risk ops; instant session kill on suspend (`FR-005`). | `TC-SEC-11`, `FR-002` |
| `THR-004` | **Export / Report Leakage (Stale Permission or Unfiltered File):** User initiates async export before role revocation, or shares signed download link externally. | I | Med / Critical | **CRITICAL** | Re-check RBAC + tenant + suppression floor at **both** job enqueue and file download (`FR-051`); signed URL TTL `<= 5 min`; download audit log; export expiry (`24–72h` proposed). | `TC-SEC-03`, `FR-051` |
| `THR-005` | **Shared Cache / Connection-Pool RLS Bleed:** Concurrent requests leak Tenant A cached dashboard or RLS `app.tenant_id` persists across pooled DB connections. | I | Med / Critical | **CRITICAL** | Redis prefix `ally:{env}:{tenant_id}:...`; `Cache-Control: no-store, private`; strictly `SET LOCAL` inside transaction + pool-reset tests under load (`NFR-001`). | `TC-SEC-02`, `NFR-001` |
| `THR-006` | **University Admin Inferring Individual Result via Small Cell:** Non-clinical Dean applies cascading department/year/gender filters (`k = 1` or `2`) or subtracts totals from grand total to identify a student. | I | High / High | **HIGH** | Server-side small-group suppression (`k` floor, provisional `k = 5` pending privacy review) + **complementary suppression** across both charts and exports (`FR-049`). | `TC-SEC-06`, `FR-049` |
| `THR-007` | **Student-to-Student Horizontal Access:** Student modifies API route/ID/roster-match input to view another student's appointment, invoice, or screening result. | I, S | High / High | **HIGH** | Strict ownership ABAC check (`record.student_id === actor.student_id`); roster-match returns uniform error without disclosing sibling existence (`FR-016`). | `TC-SEC-04`, `FR-004` |
| `THR-008` | **Lab Accessing Unassigned Institution / Programme Work:** Partner Lab Staff queries orders, specimens, or students outside its assigned programme or service role (e.g., primary lab reads confirmatory queue). | I, E | Med / High | **HIGH** | Explicit `provider_assignment` table gating every lab query (`FR-023`); entry vs. authoriser role split (`FR-034`, `FR-036`). | `TC-SEC-05`, `FR-023` |
| `THR-009` | **Ally Care Ops Snooping Clinical Records:** Internal support/ops employee browses student results out of curiosity or personal connection. | I, E | Med / High | **HIGH** | Zero blanket clinical read on `OPS_*` roles (`FR-055`); clinical inspection requires **Break-Glass** with distinct approver, short TTL, alert to QA/Security, and mandatory post-event review. | `TC-SEC-07`, `FR-055` |
| `THR-010` | **Forged or Replayed Payment Webhooks:** Attacker sends fake Paystack/Flutterwave `charge.success` payload or replays valid webhook to double-credit invoices/settlements. | S, T | High / High | **HIGH** | Raw-body HMAC verification, server-to-server status verification, unique PSP event/reference constraint, idempotent double-entry ledger posting (`FR-042`, `FR-043`, `NFR-011`). | `TC-SEC-10`, `TC-FIN-xx` |
| `THR-011` | **Insider Tampering of Audit Logs or Result History:** Privileged DB/app user deletes adverse result, rewrites correction reason, or erases suspicious access log. | T, R | Low / Critical | **HIGH** | App DB role lacks `UPDATE`/`DELETE` on `audit_events`, `result_versions`, `ledger_journals`, `custody_events`; hash-chaining / WORM backup sink (`FR-038`, `FR-052`). | `TC-SEC-15`, `FR-052` |
| `THR-012` | **Fake or Expired MLS Credential Upload:** Unqualified clinic uploads forged/expired MLSCN certificate or malware-laden PDF to pass lab onboarding or authorise results. | S, T | Med / High | **HIGH** | Private quarantine bucket + MIME/magic-byte check + AV scan (`FR-021`); manual QA dual-verification + MLSCN registry cross-check ([`PROVIDER_VERIFICATION.md`](../11-operations/PROVIDER_VERIFICATION.md)); hard automated gate blocking expired credentials (`FR-022`). | `TC-SEC-12`, `FR-022` |
| `THR-013` | **PHI / Token Leakage in URLs, Logs, Analytics, or SMS:** Result values appear on lock-screen SMS preview, or auth tokens / student names leak into APM logs, browser referrers, or analytics scripts. | I | High / High | **HIGH** | Privacy-safe notification templates (`FR-045`); structured log redaction list; opaque UUIDs in URLs; zero third-party ad/session-replay trackers on authenticated portals (`NFR-004`). | `TC-SEC-13`, `NFR-004` |
| `THR-014` | **Supply-Chain Compromise or Secret Leak in Git:** Malicious npm/pip package or accidentally committed PSP/DB secret exposes production infrastructure. | E, I | Low / Critical | **HIGH** | Lockfile pinning, SCA/SBOM/SAST, Gitleaks pre-commit + CI gates, runtime secrets manager, least-privilege IAM, zero real data in AI tools (`SEC-001` §4–§5). | `TC-SEC-14`, `NFR-002` |
| `THR-015` | **Race-Condition Appointment Slot Overbooking:** Matriculation rush triggers simultaneous bookings exceeding lab capacity and causing physical clinic chaos. | T, D | High / Medium | **MEDIUM** | Transaction-level row lock / atomic conditional update + DB `CHECK (booked_count <= capacity)` invariant returning HTTP 409 for excess attempts (`FR-025`, `NFR-010`). | `TC-SEC-09`, `NFR-010` |
| `THR-016` | **Unbounded Query / SMS-Bombing Denial of Service:** Scripted traffic exhausts DB pool via heavy filter queries or burns SMS wallet via OTP/reset endpoints. | D | High / Medium | **MEDIUM** | Rate limiting per IP/account/route, WAF bot rules, cursor pagination cap, DB `statement_timeout`, bounded SMS budgets & DLQ (`NFR-008`, `FR-046`). | `TC-PERF-xx`, `NFR-008` |

---

## 4. Residual Risk & Acceptance Governance

- Any threat remaining **`CRITICAL` or `HIGH`** after engineering controls cannot pass **Gate B (Live Student Data Processing)** without either (a) remediating control verified in [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md) or (b) time-bounded formal written risk acceptance signed by **Founder + Legal/DPO + Clinical Adviser** (note: `THR-001`, `THR-002`, `THR-005`, `THR-010`, and `THR-011` are **zero-acceptance blockers** — they must be technically mitigated before live launch).
- Review and re-rank this threat model **before Gate B**, after every **major new feature** (e.g., SIS/LIS integration, TISHIP/NHIA billing), and **after any `SEV-1`/`SEV-2` incident** ([`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md)).

---

## 5. Cross-References to `TC-SEC-xx`

Detailed execution steps, tooling, and exit gates for every linked test ID (`TC-SEC-01` through `TC-SEC-16`) live in [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md). Operational escalation procedures for realised threats live in [`INCIDENT_MANAGEMENT.md`](../11-operations/INCIDENT_MANAGEMENT.md).
