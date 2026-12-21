# Ally Care — Security Architecture

| Field | Value |
|---|---|
| **Document ID** | `SEC-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Architecture Lead |
| **Source References** | `SRC-001` (Sections 3–6, 8–9, 11–14, 16), `SRC-002`, `EXT-023` |
| **Dependencies** | [`PROJECT_CHARTER.md`](../00-foundation/PROJECT_CHARTER.md), [`PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`THREAT_MODEL.md`](THREAT_MODEL.md), [`ROLE_PERMISSION_MATRIX.md`](ROLE_PERMISSION_MATRIX.md) |

> **Verification & Authority Note:** Requirements referencing `SRC-001` reflect supplied project mandates (**MANDATED**). Specific control technologies (e.g., Argon2id, KMS envelope encryption, WAF rules, SAST tools) represent **`PROPOSED`** bootstrapped-friendly engineering recommendations pending Tech Lead approval and formal pre-pilot security review. This document is an engineering specification — **not** security certification or legal advice.

---

## 1. Security Objectives & Design Principles

Ally Care coordinates highly sensitive health-screening workflows for Nigerian tertiary institutions on a **bootstrapped, modular-monolith** architecture (`NFR-018`). Because the platform handles sensitive health-adjacent records, multi-party financial settlements, and multi-institution tenancy, security is enforced through **defence in depth** — assuming any single layer (browser UI, API controller, cache, or developer workstation) could fail or be bypassed.

| Principle | Architectural Meaning | Mapped Req / Rule |
|---|---|---|
| **Deny by Default** | Zero access to tenants, modules, clinical records, or exports without explicit server-side permission grants. | `FR-004`, `NFR-001` |
| **Zero Trust in the Client** | Browser state, hidden buttons, query parameters, URL IDs, and payment redirects are never trusted for authorisation, pricing, or payment confirmation. | `FR-041`, `FR-042`, `NFR-020` |
| **Tenant & Role Hard Isolation** | Every read/write enforces tenant scope, active workspace membership, assigned provider scope, and clinical credential status across API, service, DB (RLS), cache, queue, and object storage. | `FR-003`, `FR-023`, `NFR-001` |
| **Clinical & Dignity Boundaries** | Ally Care coordinates workflows only; partner labs retain clinical/validation/release authority. Preliminary positives are never definitive. Zero automated adverse actions. | `SRC-001` §3; `FR-035`, `FR-039` |
| **Privacy & Data Minimisation** | Collect minimum required attributes; pseudonymise specimens (`FR-030`); keep raw results out of URLs, logs, notifications, and analytics. | `NFR-004`, `FR-045` |
| **Tamper-Evident Accountability** | Sensitive access, result authorisations/corrections, role grants, exports, and financial journals are immutable and append-only. | `FR-038`, `FR-043`, `FR-052` |
| **Synthetic-Only Non-Prod** | Strictly zero real student health, identity, or payment data inside dev, staging, demo, automated tests, or AI coding tools. | `NFR-004`, `WNT-006` |

---

## 2. Layered Defence-in-Depth Architecture

```mermaid
flowchart TB
    U["Users & Partner Systems (Web / Mobile / PSP Webhooks)"]
    subgraph L1["Layer 1: Edge & Transport"]
        CDN["CDN / DNS / DDoS Protection"]
        WAF["WAF + Bot Control + IP/Route Rate Limiting"]
        TLS["TLS 1.3 Termination (TLS 1.2 Floor) + HSTS"]
    end
    subgraph L2["Layer 2: Identity & Session"]
        AUTH["Auth Service (Argon2id + MFA TOTP + Lockout)"]
        SESS["Short-Lived Tokens + Rotating Refresh + Redis Revocation"]
    end
    subgraph L3["Layer 3: API & Application"]
        GW["Strict Validation / Schema / Payload Caps / CORS / CSRF"]
        RBAC["Central Policy Engine (RBAC + ABAC + Active Context)"]
        DOM["Modular Monolith (M01-M12 Domain Services & State Machines)"]
    end
    subgraph L4["Layer 4: Data, Cache & Queue Isolation"]
        DB["PostgreSQL (RLS + Composite FKs + Immutable Tables)"]
        CACHE["Redis (Tenant-Namespaced Keys + TTL)"]
        QUEUE["Worker Queue (Signed Context + Idempotency Keys)"]
    end
    subgraph L5["Layer 5: Private Storage & Secrets"]
        OBJ["Private Object Storage (SSE/KMS + Malware Scan + Signed URLs)"]
        VAULT["Secret Manager / KMS (Zero Secrets in Git)"]
    end
    subgraph L6["Layer 6: Observability & Audit"]
        AUDIT["Append-Only Audit Store (WORM / Hash-Chain Option)"]
        LOGS["Redacted Structured Logs & Alerting"]
    end

    U --> CDN --> WAF --> TLS --> GW
    GW --> AUTH --> SESS
    GW --> RBAC --> DOM
    DOM --> DB
    DOM --> CACHE
    DOM --> QUEUE
    DOM --> OBJ
    DOM --> AUDIT
    DOM --> LOGS
    VAULT -. "Injected at Runtime" .-> DOM
    VAULT -. "Injected at Runtime" .-> DB
    VAULT -. "Injected at Runtime" .-> OBJ
```

### 2.1 Layer 1 — Edge & Perimeter (`PROPOSED`)
- **TLS & HSTS:** Enforce TLS 1.3 preferred (TLS 1.2 minimum with modern AEAD ciphers); redirect HTTP→HTTPS with HSTS (`max-age=31536000; includeSubDomains`). Disable insecure TLS 1.0/1.1.
- **CDN & WAF:** Deploy managed WAF with OWASP Core Rule Set (SQLi, XSS, path traversal, protocol anomalies), request-body size caps (strict cap on JSON routes; separate explicit limit on roster/credential upload routes), and bot/credential-stuffing protection on public auth/invite/verification routes.
- **Rate Limiting (Multi-Dimensional):** Apply tiered limits by IP + account identifier + route class (e.g., strict limits on login, MFA verify, password reset, invite redeem, payment initiation, and export creation; relaxed limits for authenticated dashboard polling).
- **Webhook Ingress Allow-List / Signature Gate:** Payment PSP webhooks bypass browser CSRF/session auth but execute strict HMAC signature verification, timestamp freshness check (where supported), and raw-body hashing before entering business logic (`FR-042`).

### 2.2 Layer 2 — Identity & Session Management (`FR-001`–`FR-005`)
- **Password Hashing:** `Argon2id` (memory-hard recommended; bcrypt cost `>= 12` acceptable fallback if runtime constrained). Enforce breach-password screening or strong passphrase rules without arbitrary periodic rotation.
- **MFA Enforcement:** Mandatory TOTP authenticator-app MFA (with single-use hashed recovery codes) for **all privileged roles**: `LAB_SCIENTIST_MLS`, `LAB_DIRECTOR_AUTH`, `UNI_CLINICAL_AUTH_VIEWER`, `OPS_SUPPORT`, `OPS_ONBOARDING`, `OPS_FINANCE`, `OPS_SUPER_ADMIN`, and `QA_AUDITOR` (`FR-002`). Optional-recommended for `STUDENT` and `LAB_RECEPTION`.
- **Session / Token Design (`PROPOSED`):**
  - Web portals: Secure, `HttpOnly`, `SameSite=Lax` (or `Strict` for admin consoles) cookie-backed short-lived access tokens/opaque server sessions (`15 min` access TTL) paired with rotating opaque refresh tokens (`7–14 days` idle/absolute cap per role; shorter `8–12 h` absolute cap for privileged workspaces).
  - Reuse detection: Presenting a previously rotated refresh token immediately revokes the entire token family and triggers a security audit event (`FR-001`).
  - Context switching (`FR-003`): Multi-tenant/multi-role users switch active context via explicit server call that re-issues the scoped session claim, clears client caches, and verifies membership status.
- **Instant Revocation:** User suspension, password reset, MFA reset, or role downgrade invalidates active session keys in Redis/DB within seconds (`FR-005`).
- **Anti-Enumeration:** Login, password-reset, and student-matching endpoints return uniform responses and consistent timing regardless of account existence (`FR-005`, `FR-016`).

### 2.3 Layer 3 — API & Application Layer (`FR-004`, `NFR-003`, `NFR-020`)
- **Centralised Policy Engine:** Every controller, GraphQL/REST handler, async worker, and export download delegates to a single server-side authorisation guard checking: `authenticated` → `mfa_verified` → `active_membership` → `role_permission` → `contextual_abac` (tenant, programme, assigned provider, record ownership, workflow state, active credential, documented purpose). See [`ROLE_PERMISSION_MATRIX.md`](ROLE_PERMISSION_MATRIX.md).
- **Strict Input Validation & DTO Allow-Listing:** Validate all inputs via strict schema validation (reject unknown fields to block mass assignment). Never bind request bodies directly to ORM entities. Explicit integer minor-unit (`kobo`) validation for currency fields; strict enum checks rejecting labels like `confirmed_positive` on preliminary screening endpoints (`FR-035`).
- **Security Headers:** Strict Content-Security-Policy (CSP, nonce-based where feasible, no unsafe-inline scripts in production), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` (or `no-referrer` on authenticated clinical views), `X-Frame-Options: DENY` / `frame-ancestors 'none'`, `Permissions-Policy` denying camera/mic/geo unless explicitly needed.
- **CSRF Protection:** Cookie-authenticated state-changing endpoints require `SameSite` cookies plus anti-CSRF token (or custom header + `Origin`/`Referer` verification).
- **No Unapproved Outbound Calls (SSRF Prevention):** External integrations (PSP, SMS, email) operate strictly through typed, allow-listed, feature-flagged adapter interfaces (`NFR-019`). User-supplied URLs are never fetched server-side.
- **Modular Monolith Boundary Rules (`NFR-018`):** Only Module `M08` (`Results`) writes result payloads; only Module `M09` (`Finance`) posts ledger journals; only Module `M12` (`Quality, Support & Audit`) appends audit rows. Modules communicate via explicit typed internal service contracts or transactional outbox events.

### 2.4 Layer 4 — Multi-Tenant Data, Cache & Queue Isolation (`NFR-001`)
- **PostgreSQL Defence in Depth:**
  1. **Composite Foreign Keys:** Include `(tenant_id, id)` on tenant-owned parent/child relationships so database integrity physically blocks attaching a Student or ScreeningOrder from Tenant A to a Programme or Appointment in Tenant B.
  2. **Row-Level Security (RLS):** Enable PostgreSQL RLS policies on all tenant-scoped and clinical tables using transaction-local session variables (`SET LOCAL app.tenant_id = ...; SET LOCAL app.actor_role = ...;`). **Critical connection-pool rule:** Never use session-level `SET` on pooled connections — always scope per transaction (`SET LOCAL`) and run explicit reset guards, verified under concurrent load (`NFR-001`).
  3. **Separate DB Roles:** Application runtime role lacks `SUPERUSER`, `BYPASSRLS`, `DDL`, and `UPDATE`/`DELETE` rights on immutable tables (`audit_events`, `result_versions`, `ledger_journals`, `custody_events`). Schema migrations run under a dedicated CI/CD migration role only.
- **Cache Isolation (Redis):** Mandatory key prefix pattern: `ally:{env}:{tenant_id}:{workspace}:{resource}:{hash}`. Never cache student-level clinical results in shared/public CDN caches (`Cache-Control: no-store, private` on all sensitive API responses). Clear client-side query caches immediately on logout or tenant context switch (`FR-003`).
- **Async Queue / Worker Isolation:** Background jobs (exports, notifications, reconciliation) carry signed/verified context metadata (`tenant_id`, `actor_id`, `correlation_id`, `policy_version`), never raw clinical result payloads inside queue messages. Export workers re-verify **current** actor permissions both at job enqueue AND at file download (`FR-051`).

### 2.5 Layer 5 — Private File Storage & Malware Scanning (`FR-015`, `FR-021`, `FR-051`)
- **Zero Public Buckets:** All uploaded artefacts (CSV/XLSX cohort rosters, MLSCN certificates, MLS practicing licenses, EQA/PT reports, SOPs, generated async exports) reside in private object-storage buckets with Block Public Access enabled.
- **Logical Prefix Isolation:** Key schema: `{env}/{tenant_or_provider_scope}/{module}/{uuid}` — no student names, matric numbers, or result labels in object keys.
- **Upload Safety Pipeline:**
  1. Allow-listed MIME types + **magic-byte signature inspection** (never trust file extension or client `Content-Type`).
  2. Strict file-size limits and CSV/XLSX formula-injection sanitisation (`=`, `+`, `-`, `@` prefix neutralisation on roster imports & exports).
  3. Quarantine bucket → asynchronous malware scan (e.g., ClamAV worker or managed cloud AV) → promote to clean private bucket only after `CLEAN` verdict.
- **Downloads via Short-Lived Signed URLs:** Issued only after server-side RBAC/ABAC + tenant + current-status re-check; TTL **`<= 5 minutes` (`PROPOSED`)** for sensitive docs/exports; forced `Content-Disposition: attachment` and `X-Content-Type-Options: nosniff`. Every download is logged in the audit trail.

### 2.6 Layer 6 — Secrets Management & Encryption (`NFR-002`)
- **Zero Secrets in Git:** API keys, DB credentials, PSP HMAC secrets, JWT/session signing keys, SMS tokens, and KMS keys are **never** committed to source control, `.env` files, CI logs, or chat/AI prompts. Mandatory pre-commit + CI secret scanning (e.g., Gitleaks / TruffleHog).
- **Runtime Injection:** Production/staging secrets live in a managed secret store (cloud Secrets Manager / Vault) injected at runtime with least-privilege workload IAM identities and documented rotation procedures (90-day rotation target for static API keys where supported; immediate rotation upon suspicion or staff offboarding).
- **Encryption Standards:**
  - **In Transit:** TLS 1.3 preferred / TLS 1.2 floor everywhere — including internal service-to-DB/Redis connections when traversing untrusted networks or cloud VPC boundaries.
  - **At Rest:** AES-256 encryption on PostgreSQL volumes, automated backups, Redis persistence (if enabled), and object-storage buckets.
  - **Application-Layer / Envelope Encryption (`PROPOSED — OPEN DECISION`):** Evaluate KMS-managed envelope encryption (per-record or per-tenant DEKs wrapped by cloud KMS KEK) for highest-sensitivity clinical result notes and identity verification attributes prior to live pilot — balancing cryptographic isolation (and future crypto-shredding) against indexing/query complexity and bootstrapped ops cost.

---

## 3. OWASP Top 10 & API Security Top 10 Mitigation Matrix

| Risk Category | Ally Care Threat Example | Concrete Architectural Mitigation | Linked Req / Test |
|---|---|---|---|
| **Broken Object Level Auth (IDOR / BOLA)** | Student A changes `order_id` to view Student B's result; Lab A reads Lab B's unassigned queue. | Central RBAC+ABAC check + PostgreSQL RLS + composite `(tenant_id, id)` FKs + non-sequential UUIDv4/ULID identifiers; uniform 403/404 responses. | `FR-004`, `FR-023`, `NFR-001`, `TC-SEC-01` |
| **Broken Authentication & MFA** | Credential stuffing against student portal; takeover of `LAB_DIRECTOR_AUTH` account. | Argon2id hashing, mandatory TOTP MFA for privileged roles, adaptive lockout/rate limits, rotating refresh tokens with reuse revocation, session kill on suspend. | `FR-001`, `FR-002`, `FR-005` |
| **Broken Object Property Level Auth (Mass Assignment)** | Request sets `role: "OPS_SUPER_ADMIN"`, `payment_status: "paid"`, or `outcome: "confirmed_negative"`. | Strict allow-list DTO schemas per endpoint rejecting unknown fields; server-derived prices, statuses, tenant IDs, and clinical transitions. | `FR-041`, `NFR-003`, `NFR-020` |
| **Injection (SQLi, Formula, Command)** | Crafted search filter extracts DB rows; malicious Excel formula in CSV roster import executes in staff Excel. | Parameterised ORM/prepared queries exclusively; strict identifier sorting allow-list; CSV formula-prefix escaping; zero shell-exec calls with user input. | `FR-015`, `NFR-003` |
| **Cross-Site Scripting (XSS)** | Malicious script in accommodation note or support ticket steals admin session. | Framework auto-escaping, strict CSP blocking inline scripts, `HttpOnly` session cookies, server-side HTML sanitisation (plain text preferred for notes). | `NFR-003` |
| **Cross-Site Request Forgery (CSRF)** | Forged POST from external tab triggers appointment cancel or refund request. | `SameSite` cookies + anti-CSRF token / `Origin` check + step-up re-auth for sensitive actions (refunds, role grants, break-glass). | `NFR-003` |
| **Server-Side Request Forgery (SSRF)** | Crafted URL parameter forces backend to hit cloud metadata (`169.254.169.254`) or internal Redis. | Zero server-side fetching of user-supplied URLs; egress allow-listing for PSP/SMS/email adapters only; IMDSv2 enforced on cloud compute. | `NFR-003`, `NFR-019` |
| **Unrestricted Resource Consumption** | Unbounded export or dashboard query DoS-ing DB; SMS bombing via OTP/reset routes. | Cursor pagination (strict max `page_size`), DB `statement_timeout`, async export queue, per-IP/user rate limits, bounded SMS retry budgets. | `FR-048`, `NFR-007`, `NFR-008` |
| **Broken Function Level Auth / Priv Esc** | General `UNI_PROG_ADMIN` calls `/students/{id}/result` endpoint directly. | Explicit deny-by-default route matrix; separate endpoint namespaces; automated negative RBAC matrix tests for every role × route. | `FR-004`, `FR-050` |
| **Security Misconfiguration & API Inventory** | Exposed debug stack traces, open CORS `*`, forgotten staging Swagger endpoint with live creds. | Hardened prod headers, explicit CORS origin allow-list, structured non-leaking error envelopes, OpenAPI-governed route inventory (`NFR-018`), zero debug mode in prod. | `NFR-003`, `NFR-016` |
| **Unsafe Consumption of APIs (Webhooks)** | Forged or replayed Paystack/Flutterwave webhook mints fake paid invoices. | HMAC-SHA512/SHA256 verification on raw body, server-to-server re-verification, DB uniqueness on PSP event/ref ID, idempotent ledger journal posting. | `FR-042`, `NFR-011` |
| **Cryptographic Failures & Data Leaks** | Result text in SMS preview, auth token in query string, plaintext backups. | TLS 1.3 + AES-256 at rest, zero PHI in URLs/logs/SMS, signed expiring URLs, secrets outside Git. | `FR-045`, `NFR-002`, `NFR-004` |

---

## 4. Supply-Chain & Secure SDLC Controls (`PROPOSED`)

- **Protected Branches & Code Review:** Main branch requires PR review (minimum 1 independent reviewer; 2 reviewers for changes touching `M01` Auth, `M08` Results, `M09` Finance, RLS policies, or CI workflows) plus passing security checks.
- **Automated CI Gates:** Lockfile integrity + pinned dependency versions; SAST (e.g., Semgrep/CodeQL); SCA vulnerability scanning + SBOM generation; secret scanning; IaC scanning once Terraform/containers exist; unit/security negative tests.
- **Signed Builds & Minimal Runtime:** Reproducible, pinned container base images scanned pre-deploy, running as non-root read-only filesystem inside production containers with minimal OS packages.
- **Environment Separation:** Physically isolated `dev`, `staging/demo`, and `production` cloud accounts/projects, databases, storage buckets, Redis instances, and PSP keys. Staging uses **synthetic-only** fixtures flagged visually with `SYNTHETIC` banners (`NFR-022`).

---

## 5. Strict Prohibition: Real Health Data in Dev, Demo & AI Coding Tools

> [!CAUTION]
> **Hard Policy (`NFR-004`, `WNT-006`, `SRC-001` §14):** Real student names, matric numbers, NIN/BVN, phone numbers, email addresses, specimen IDs, lab certificates containing live patient references, or actual screening results **MUST NEVER** be entered into:
> - Local developer machines, test databases, screenshots, or bug reports;
> - Demo/staging environments or sales walkthroughs;
> - External AI coding assistants, LLM chat prompts, or third-party debugging paste bins.
>
> All non-production datasets must be explicitly generated synthetic fixtures tagged `is_synthetic = true` / `SYNTHETIC_DEMO`. Any accidental exposure triggers immediate handling under [`INCIDENT_RESPONSE_PLAN.md`](INCIDENT_RESPONSE_PLAN.md).

---

## 6. Open Decisions & Pre-Pilot Security Gates

| Ref | Item | Status | Decision Owner |
|---|---|---|---|
| `DEC-017` | Primary cloud hosting region & data-residency architecture (Nigeria in-country vs. adequacy/safeguards transfer — see [`DATA_PRIVACY_FRAMEWORK.md`](DATA_PRIVACY_FRAMEWORK.md)) | `OPEN DECISION` | Founder + Legal Counsel + Tech Lead |
| `SEC-OPEN-01` | Exact KMS envelope-encryption scope (volume-only AES-256 vs. per-tenant/field-level DEKs) | `OPEN DECISION` | Tech Lead + Security Reviewer |
| `SEC-OPEN-02` | Independent pre-pilot penetration test engagement (see [`SECURITY_TEST_PLAN.md`](SECURITY_TEST_PLAN.md)) | `PROPOSED` (Gate B blocker) | Founder + Security Lead |
| `SEC-OPEN-03` | Exact WAF/DDoS provider selection (low-cost managed edge suited to bootstrapped budget) | `OPEN DECISION` | Tech Lead |
