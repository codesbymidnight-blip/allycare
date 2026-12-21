# Ally Care — Authentication & Authorization Architecture

| Field | Value |
|---|---|
| **Document ID** | `ARC-009` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Security & Backend Lead |
| **Source References** | `SRC-001` (Sections 3–4, 6–8, 14, 16) |
| **Dependencies** | [`MULTI_TENANCY_ARCHITECTURE.md`](MULTI_TENANCY_ARCHITECTURE.md), [`BACKEND_ARCHITECTURE.md`](BACKEND_ARCHITECTURE.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Security Posture:** Built to align with **OWASP ASVS Level 2** guidance (reference baseline for sensitive health/financial applications). Final security posture must be validated via pre-pilot penetration testing and qualified security review before live student data processing (`NFR-003`, `NFR-004`).

---

## 1. Password Security & Account Lifecycle (`FR-001`, `FR-005`)

- **Password Hashing:** **`Argon2id`** (tuned per OWASP baseline: memory ≥ 64 MiB or equivalent host budget, iterations ≥ 3, parallelism 1–4, unique cryptographic salt per user). Legacy weak hashes (`MD5`, `SHA-1`, unsalted hashes) strictly prohibited.
- **Password Policy:** Minimum `10`–`12` characters, checked against a bundled breached-password denylist, zero arbitrary silent truncation, **paste & password-manager autofill explicitly allowed** (WCAG 2.2 SC 3.3.8).
- **Brute-Force & Credential-Stuffing Defence:** Progressive per-account + per-IP rate limiting (Redis-backed), temporary lockout backoff with uniform error message (`"Email or password was not recognised"` — **zero account enumeration**!).
- **Single-Use Invite & Reset Tokens:** Cryptographically random ≥ 256-bit tokens stored **hashed (SHA-256)** in DB with short TTL (`invite: 48–72h`, `password reset: 30–60 min`). Used/expired tokens rejected. Delivered strictly via verified contact channel; never echoed in responses or logs.
- **Suspension & Offboarding:** Suspending a user account or removing a membership invalidates all active server sessions **within seconds** and emits an audit event.

---

## 2. Session Management Strategy (Comparison & Recommendation)

| Approach | Pros | Cons | Recommendation |
|---|---|---|---|
| **A. Server-Side DB/Redis Session + Opaque `HttpOnly` Cookie (`RECOMMENDED`)** | **Instant revocation** on logout/suspension/context-switch; zero JWT stored in JS memory/localStorage; tiny attack surface for XSS exfiltration; straightforward CSRF protection (`SameSite=Lax/Strict` + Origin/CSRF token). | Requires 1 fast Redis lookup per request (~<1ms, trivial at `100–200 req/s`). | **`RECOMMENDED` for Web App (`Next.js` + `NestJS`)** |
| **B. Short-Lived JWT Access (`10–15 min`) + Rotating Opaque Refresh Cookie** | Reduces session lookup slightly; convenient later if mobile companion clients or multi-service API gateways emerge. | Stale permission claims live up to TTL unless checked; refresh-token family reuse detection adds complexity. | **Keep optional for future native mobile clients** (`ADR-004`) |

**Cookie Security Flags (Mandatory):**
- `HttpOnly` (invisible to JavaScript — blocks XSS token theft)
- `Secure` (HTTPS only — never sent over plain HTTP)
- `SameSite=Lax` (or `Strict` on sensitive endpoints; **paired with CSRF Origin/double-submit token validation** for all state-changing `POST`/`PATCH`/`DELETE` requests!)
- `__Host-` cookie prefix in production (`Path=/`, no `Domain` attribute).
- **Idle & Absolute Timeouts (`PROPOSED`):**
  - *Student Portal:* `30 min` idle / `12 hr` absolute
  - *Privileged Workspaces (`LAB`, `UNI` clinical, `OPS`, `QA`):* `15–20 min` idle / `8 hr` absolute (with warning prompt before auto-logout).
- **Session Revocation (`FR-001`):** Users can list active devices (browser family, rough timestamp, current marker — no full raw IPs exposed unnecessarily) and click **"Sign out all other devices"** inside `/account/security`.

---

## 3. Mandatory Multi-Factor Authentication (MFA) (`FR-002`)

| Role / Access Scope | MFA Requirement | Methods Supported |
|---|---|---|
| **Partner Lab Staff (`LAB` — Entry / Check-In)** | **Mandatory** | TOTP Authenticator App (`RFC 6238`) + WebAuthn/Passkey (planned enhancement) |
| **Authorised Partner Lab MLS (`LAB` — Authorise / Amend)** | **Mandatory** | TOTP Authenticator App (+ step-up on release/amendment) |
| **University Student-Level Viewer (`SCR-UNI-06`)** | **Mandatory** | TOTP Authenticator App |
| **University Programme Approver / General Admin (`UNI`)** | **Mandatory** | TOTP Authenticator App |
| **Ally Care Ops / Finance / Support (`OPS`)** | **Mandatory** | TOTP Authenticator App |
| **Quality & Audit (`QA`)** | **Mandatory** | TOTP Authenticator App |
| **Student (`STU`)** | Optional / Policy-configurable (contact OTP verified on activation & sensitive changes) | Email/SMS OTP step-up or optional TOTP |

**MFA Controls:**
- TOTP shared secrets encrypted at rest using KMS/app encryption key (separate from DB creds).
- Replay prevention: reject reuse of the same TOTP 30-second step within the same window.
- **Recovery Codes:** 8–10 single-use random codes shown **once** at enrollment, stored strictly hashed (Argon2id/SHA-256). Using a recovery code triggers an immediate email/SMS security alert.
- **Pre-MFA Interstitial Gate:** Signing in with valid password when MFA is enrolled returns a restricted `pre_mfa` session that can access **only** `/auth/mfa` (or `/account/mfa-setup` if privileged enrollment missing). All workspace API routes return `HTTP 403 MFA_REQUIRED`.

---

## 4. Step-Up Re-Authentication for Privileged Actions

Even within an active authenticated MFA session, high-impact actions require **fresh step-up verification** (`password or TOTP verified within last 5 minutes`):

- **Result Release / Clinical Authorisation & Amendment (`FR-036`, `FR-038`)** (MLSCN-credentialed MLS role)
- **Break-Glass Request & Approval (`FR-055`)**
- **Refund Approval & Fee Schedule Publication (`FR-040`, `FR-044`)**
- **Granting / Revoking Privileged Roles or Tenant Suspension (`FR-005`, `FR-009`)**
- **Accessing `SCR-UNI-06` Student-Level Clinical Support View (`FR-050`)**
- **MFA Reset / Recovery-Code Regeneration / Password Change**

---

## 5. Deny-by-Default RBAC + Contextual ABAC Policy Engine (`ADR-007`, `FR-004`)

**Default Posture:** Every API endpoint without an explicit policy decorator **fails closed (`HTTP 403`)** (enforced by automated startup/CI route-audit test!).

An action is permitted **ONLY** when **ALL 8 checks pass simultaneously**:

1. **Authenticated & Active:** Valid non-revoked session; account not suspended.
2. **MFA Satisfied:** Privileged workspace/action has verified MFA session (and step-up fresh if required).
3. **Active Context Matches:** User holds active membership for `(workspace, tenant_id, provider_id, role_code)` and tenant/provider is not suspended.
4. **RBAC Permission Grant:** Role explicitly lists the requested permission verb (e.g., `results:authorise`, `refunds:approve`, `exports:create`).
5. **Scope / Ownership Check:**
   - `STU`: `record.student_user_id == actor.user_id`.
   - `LAB`: active `provider_assignments` row links `provider_id` to `(tenant_id, programme_id, service_scope)`.
   - `UNI`: `record.tenant_id == actor.active_tenant_id` (and aggregate-only unless `SCR-UNI-06` role granted).
6. **Practitioner Credential Currency (`FR-022`):** For clinical entry/authorisation/correction, both the partner lab licence AND practitioner credential must be `verified` and `not expired`.
7. **Workflow State & Separation of Duties:** Action is legal from current entity state, **AND** actor ≠ maker on dual-control actions (`result entry != MLS authoriser` when dual-control enabled; `refund maker != checker`; `break-glass requester != approver`; `cannot self-grant elevated role`).
8. **Documented Purpose (Where Required):** `SCR-UNI-06` views and `FR-055` Break-Glass access require a structured reason code + non-empty note persisted to the immutable audit log **before** data returns.

---

## 6. High-Level Role Summary Matrix

| Role Code | Workspace | Can View Raw Individual Results? | Can Authorise / Amend Results? | Can Approve Refunds? | Special Boundary |
|---|---|---|---|---|---|
| `STU_MEMBER` | Student | **Own released only** | No | No | Never sees drafts or internal QC |
| `LAB_CHECKIN` | Lab | No (check-in & specimen status only) | No | No | Assigned desk only |
| `LAB_TECH` | Lab | Assigned draft entry only | No | No | Cannot self-authorise dual-control |
| `LAB_MLS` | Lab | Assigned queue/specimens/referrals | **Yes** (if credential valid) | No | Dual-control enforced; MFA + step-up |
| `UNI_ADMIN` | University | **No** (aggregate + `k`-suppressed) | No | No | Manages cohorts, programmes, settings |
| `UNI_APPROVER` | University | **No** (aggregate only) | No | No | Programme approval sign-off |
| `UNI_BURSARY` | University | **No** | No | View summary only | Approved finance allocation view |
| `UNI_CLINICAL_LEAD` | University | **Gated (`SCR-UNI-06`)** | No | No | Requires MFA + declared purpose + audit + policy basis |
| `OPS_COORD` | Ops | **No** (metadata only) | No | No | Break-glass required for exceptional inspection |
| `OPS_FINANCE_MAKER` / `CHECKER` | Ops | **No** | No | Initiate / Approve | Distinct Maker vs Checker required |
| `QA_AUDITOR` | QA | Redacted/version metadata *(clinical only under formal QA remit/break-glass)* | No | No | Read-only audit trail (`FR-052`) |

*(Exhaustive granular permission-per-endpoint matrix will reside in `docs/09-security-and-compliance/ROLE_PERMISSION_MATRIX.md`.)*
