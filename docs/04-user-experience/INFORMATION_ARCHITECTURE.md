# AP Care — Information Architecture & Route Hygiene

| Field | Value |
|---|---|
| **Document ID** | `UX-004` |
| **Status** | `APPROVED` (Phase 0 `DEC-025` Canonical Alignment — `2026-12-22`) |
| **Version** | `1.1.0` |
| **Last Updated** | `2026-12-22` |
| **Owner** | Ally Partners — UX & Product Lead |
| **Source References** | `SRC-001` (Sections 4, 6, 10, 14–15), `SRC-002` |
| **Dependencies** | [`USER_PERSONAS.md`](USER_PERSONAS.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Canonical Screen Alignment (`DEC-025` Resolved `2026-12-22`):** Every route and Screen ID below maps **1:1** to [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`DSN-006`) across `SCR-PUB-01..06`, `SCR-STU-01..10`, `SCR-LAB-01..09`, `SCR-UNI-01..08`, `SCR-OPS-01..10`, and `SCR-QA-01..07`. The UI workspace prefix is **`/institution/*`** (covering universities, polytechnics, and colleges of education) and the UI sign-in route is **`/auth/sign-in`** (REST endpoint remains `POST /api/v1/auth/login`).

---

## 1. High-Level Sitemap

```mermaid
flowchart TD
    ROOT["AP Care Platform"]
    ROOT --> PUB["Public & Auth Shell<br/>(SCR-PUB-01..06)"]
    ROOT --> ACCT["Shared Account & Security<br/>(/account/security, /account/preferences)"]
    ROOT --> STU["1. Student Portal<br/>(/student/* | SCR-STU-01..10)"]
    ROOT --> LAB["2. Laboratory Portal<br/>(/lab/* | SCR-LAB-01..09)"]
    ROOT --> UNI["3. University / Institution Dashboard<br/>(/institution/* | SCR-UNI-01..08)"]
    ROOT --> OPS["4. AP Care Operations Console<br/>(/ops/* | SCR-OPS-01..10)"]
    ROOT --> QA["5. Quality & Audit Workspace<br/>(/qa/* | SCR-QA-01..07)"]
```

*Environment Banner Rule:* Non-production environments (`development`, `staging`, `demo`) render a persistent top banner inside **every** route tree stating `SYNTHETIC DEMO DATA — NOT FOR CLINICAL USE` (`NFR-022`).

---

## 2. Public & Authentication Route Tree (`SCR-PUB-01..06`)

| Screen ID | Route | Screen Title | Access / Auth Rule |
|---|---|---|---|
| `SCR-PUB-01` | `/` | Platform Landing & Overview | Public (no auth); no fake seals/endorsements (`SRC-001` §15); explains coordinator role, presumptive vs. confirmatory, non-punitive principle. |
| `SCR-PUB-02` | `/auth/sign-in` | Sign In | Public → redirects to active workspace home (or `/auth/mfa` / `/account/mfa-setup` if privileged MFA required/missing). |
| `SCR-PUB-03` | `/auth/activate` | Student Account Activation & Eligibility Claim | Public; single-use opaque invite token passed via **POST body / URL fragment `#token=` or short-lived HttpOnly flow**, never logged in query strings or analytics. |
| `SCR-PUB-04` | `/auth/mfa` | Multi-Factor Verification (MFA / OTP) | Semi-authenticated session challenge gate for privileged roles (`LAB`, `UNI`, `OPS`, `QA`). |
| `SCR-PUB-05` | `/auth/reset-password` | Password Reset Request & Completion | Public; rate-limited non-enumerating flow; opaque token via POST body / fragment. |
| `SCR-PUB-06` | `/legal/:slug` | Privacy Notice, Consent Principles & Institutional Enquiry | Public (`privacy`, `terms`, `clinical-boundaries`, `accessibility`, `support`); zero NDLEA/FME endorsement claims. |

*(Unauthenticated attempts to access `/student/*`, `/lab/*`, `/institution/*`, `/ops/*`, `/qa/*`, or `/account/*` redirect cleanly to `/auth/sign-in` with a server-validated safe relative return path only.)*

---

## 3. Authenticated Workspace Route Trees (5 Workspaces)

### 3.1 Student Portal (`STU` — `SCR-STU-01..10`)
- **Primary Navigation (Mobile Bottom Bar / Desktop Compact Sidebar):** Home · Schedule · Results · Payments · Support *(5 top-level items max for low-cognitive-load mobile UX)*.
- **Access Boundary:** Own records only (`FR-004`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-STU-01` | `/student/home` | Student Home / Screening Journey Overview | Home | `FR-048`, `FR-029` |
| `SCR-STU-02` | `/student/profile` | Profile & Eligibility Summary | Home → Profile | `FR-016`, `FR-017`, `FR-019` |
| `SCR-STU-03` | `/student/consent` | Screening Consent & Authorisation | Home → Onboarding Step | `FR-018` |
| `SCR-STU-04` | `/student/pay` | Payment Checkout & Status Verification | Payments → Checkout | `FR-041`, `FR-042` |
| `SCR-STU-05` | `/student/payments` | Payment History & Receipts | Payments | `FR-041`, `FR-045` |
| `SCR-STU-06` | `/student/schedule` | Partner Lab Selection & Appointment Booking | Schedule | `FR-025`, `FR-026`, `FR-019` |
| `SCR-STU-07` | `/student/results` | My Screening Results & History | Results | `FR-035`, `FR-039` |
| `SCR-STU-08` | `/student/confirmatory` | Confirmatory Testing Pathway & Tracking | Results → Confirmatory | `FR-033`, `FR-037` |
| `SCR-STU-09` | `/student/support` | Support, Appeals & Dispute Request | Support | `FR-053` |
| `SCR-STU-10` | `/student/notifications` | Notifications & Activity Log (Privacy-Safe) | Header Bell / Support | `FR-045` |

### 3.2 Laboratory Portal (`LAB` — `SCR-LAB-01..09`)
- **Primary Navigation (Left Sidebar, Collapsible Tablet/Desktop):** Overview · Intake · Queue · Entry · Release Gate · Confirmatory · Corrections · Settings & Capacity.
- **Access Boundary:** Assigned institution/programme/service work only; clinical actions gated by credentialed MLS role + MFA (`FR-002`, `FR-022`, `FR-023`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-LAB-01` | `/lab/dashboard` | Laboratory Workbench Overview | Overview | `FR-048`, `FR-022` |
| `SCR-LAB-02` | `/lab/intake` | Student Check-In & Specimen Intake | Intake | `FR-027`, `FR-030`, `FR-031` |
| `SCR-LAB-03` | `/lab/queue` | Specimen & Testing Queue | Queue | `FR-023`, `FR-029` |
| `SCR-LAB-04` | `/lab/specimens/:id` | Specimen Case Detail & Chain of Custody | Queue → Case Detail *(opaque UUID)* | `FR-030`, `FR-031`, `FR-032` |
| `SCR-LAB-05` | `/lab/entry` | Batch Processing & Preliminary Assay Entry | Entry | `FR-034`, `FR-035` |
| `SCR-LAB-06` | `/lab/release` | MLS Validation & Result Release Gate | Release Gate *(MLS Role Only)* | `FR-022`, `FR-036` |
| `SCR-LAB-07` | `/lab/confirmatory` | Confirmatory Testing Referrals & GC-MS / LC-MS/MS Entry | Confirmatory | `FR-033`, `FR-037` |
| `SCR-LAB-08` | `/lab/corrections` | Result Amendments & Correction History | Corrections *(MLS Role Only)* | `FR-038` |
| `SCR-LAB-09` | `/lab/settings` | Lab Capacity, Slots, Staff & Settlement Summary | Settings & Capacity | `FR-021`, `FR-024`, `FR-053`, `FR-054` |

### 3.3 University / Institution Dashboard (`UNI` — `SCR-UNI-01..08`)
- **Primary Navigation (Left Sidebar):** Overview · Programmes · Cohorts · Reports · Finance · Communications · Settings *(plus conditionally visible **Student-Level Lookup** item only for explicitly authorised clinical/counselling roles)*.
- **Access Boundary:** Tenant-scoped; **aggregate with small-group suppression by default** (`FR-049`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-UNI-01` | `/institution/dashboard` | Institutional Executive Overview (Aggregate Default) | Overview | `FR-048`, `FR-049` |
| `SCR-UNI-02` | `/institution/programmes` | Programme Management & Milestones | Programmes | `FR-010`–`FR-013` |
| `SCR-UNI-03` | `/institution/cohorts` | Cohort Eligibility & Roster Onboarding | Cohorts | `FR-007`, `FR-015`, `FR-017` |
| `SCR-UNI-04` | `/institution/reports` | Aggregate Reports & Suppression Analytics | Reports | `FR-024`, `FR-027`, `FR-049`, `FR-051` |
| `SCR-UNI-05` | `/institution/finance` | Programme Financial Summary & Settlement View | Finance | `FR-040`, `FR-048`, `FR-051` |
| `SCR-UNI-06` | `/institution/student-access` | Authorised Student-Level Lookup *(Purpose-Gated!)* | Student-Level Lookup *(Hidden unless granted; server-enforced + MFA)* | `FR-002`, `FR-050`, `FR-052` |
| `SCR-UNI-07` | `/institution/communications` | Operational Communications & Announcements | Communications | `FR-047` |
| `SCR-UNI-08` | `/institution/settings` | Institution Settings, Users & Governance Docs | Settings | `FR-008`, `FR-009`, `FR-052` |

### 3.4 AP Care Operations Console (`OPS` — `SCR-OPS-01..10`)
- **Primary Navigation (Left Sidebar, Grouped):** *Operations:* Overview, Tenants, Labs, Programmes, Scheduling & Exceptions · *Finance:* Finance & Reconciliation · *Platform:* Integrations & Webhooks, Support & Break-Glass, Templates & Policy Guard, Internal Users & Flags.
- **Access Boundary:** Internal staff; **no blanket clinical-record access** (`FR-055`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-OPS-01` | `/ops/dashboard` | Operations Control Tower | Operations → Overview | `FR-048`, `NFR-016` |
| `SCR-OPS-02` | `/ops/tenants` | Tenant & Institution Onboarding | Operations → Tenants | `FR-006`, `FR-007`, `FR-008` |
| `SCR-OPS-03` | `/ops/labs` | Partner Laboratory Network Management | Operations → Labs | `FR-020`–`FR-023` |
| `SCR-OPS-04` | `/ops/programmes` | Programme Configuration & Fee Schedules | Operations → Programmes | `FR-010`–`FR-013`, `FR-040` |
| `SCR-OPS-05` | `/ops/scheduling` | Scheduling Capacity & SLA Exception Queue | Operations → Scheduling & Exceptions | `FR-024`, `FR-026`, `FR-032`, `FR-033` |
| `SCR-OPS-06` | `/ops/finance` | Payment Transactions & Reconciliation Ledger | Finance → Finance & Recon | `FR-040`, `FR-043`, `FR-044` |
| `SCR-OPS-07` | `/ops/integrations` | Integrations & Webhook Delivery Monitor | Platform → Integrations | `FR-042`, `FR-046` |
| `SCR-OPS-08` | `/ops/support` | Support Tickets & Break-Glass Access Requests | Platform → Support & Break-Glass | `FR-053`, `FR-055` |
| `SCR-OPS-09` | `/ops/templates` | Notification Templates & Policy Guard | Platform → Templates & Policy Guard | `FR-045`, `FR-046` |
| `SCR-OPS-10` | `/ops/settings` | Internal Users, Roles & Feature Flags | Platform → Internal Users & Flags | `FR-003`, `FR-005`, `NFR-019` |

### 3.5 Quality & Audit Workspace (`QA` — `SCR-QA-01..07`)
- **Primary Navigation (Left Sidebar):** Overview · Result Integrity · Audit Logs · Lab Verification · Evidence & Sign-Off · Incidents & CAPA · Retention & DSR.
- **Access Boundary:** Read/oversight access strictly limited to QA, compliance, and audit remit (`FR-004`, `FR-052`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-QA-01` | `/qa/dashboard` | Quality & Compliance Overview | Overview | `FR-048`, `FR-054` |
| `SCR-QA-02` | `/qa/result-audit` | Result Integrity & Correction Traceability | Result Integrity | `FR-038`, `FR-052` |
| `SCR-QA-03` | `/qa/audit-logs` | Access & Sensitive Event Audit Log Explorer | Audit Logs | `FR-052`, `FR-055` |
| `SCR-QA-04` | `/qa/labs` | Partner Lab Verification & Quality Oversight | Lab Verification | `FR-021`, `FR-022`, `FR-031` |
| `SCR-QA-05` | `/qa/evidence` | Evidence Packets & Policy Sign-Off Register | Evidence & Sign-Off | `FR-051`, `FR-052` |
| `SCR-QA-06` | `/qa/capa` | Incidents, Appeals & Corrective Actions (CAPA) | Incidents & CAPA | `FR-053`, `FR-054` |
| `SCR-QA-07` | `/qa/privacy-rights` | Retention, Deletion & Data-Subject Rights Oversight | Retention & DSR | `FR-051`, `NFR-005` |

### 3.6 Shared Account, Security & MFA Settings
Accessible from the top-right user menu inside **all 5 authenticated workspaces**:
- `/account/security` — Password change, MFA (TOTP) enrollment/reset, hashed recovery-code regeneration (one-time view), active device sessions list, and *"Sign out all other devices"*.
- `/account/preferences` — Contact info confirmation, non-mandatory email/SMS notification preferences, reduced-motion display preference, and accessibility help link.
- `/account/mfa-setup` — Mandatory interstitial gate when a privileged user signs in without active MFA (`FR-002`).

---

## 4. Navigation Structure & Shell Patterns

| Shell Element | Student (`STU`) | Lab (`LAB`) | Institution (`UNI`) | Operations (`OPS`) | Quality & Audit (`QA`) |
|---|---|---|---|---|---|
| **Layout** | Single-column + bottom nav (mobile) / top-nav compact shell (desktop) | Sidebar + dense workbench canvas | Sidebar + executive card/chart grid | Grouped sidebar + split triage/detail drawers | Sidebar + filterable read-only evidence tables |
| **Header Bar** | Brand mark, Help icon, Bell icon, Account menu | Brand mark, Active Lab/Programme switcher, Alert bell, MFA badge, Account menu | Brand mark, Active Institution/Session switcher, Freshness pill, Account menu | Brand mark, Environment badge, Active Ops context, Alerts, Account menu | Brand mark, Read-Only Audit badge, Period filter, Account menu |
| **Global Search** | None (single-user scope) | Scoped to assigned appointment/specimen ref only | Scoped to cohort/programme aggregates (individual search **only** inside `SCR-UNI-06` post-unlock) | Tenant / Provider / Ticket / Order ref (non-clinical metadata) | Correlation ID / Event / Ticket / Provider ID |
| **Forbidden Nav Items** | Lab/Institution/Admin routes | Other labs' queues, Finance ledger, Institution dashboards | Other tenants, Ops break-glass, Raw un-suppressed small cohorts | Unauthorised raw clinical result previews | Edit/delete audit controls, Financial settlement actions |

---

## 5. Multi-Role & Multi-Tenant Role Switcher Rules (`FR-003`)

Users who legitimately hold multiple memberships (e.g., an MLS authoriser supporting two verified partner labs, or an internal Ops member who also holds read-only QA audit duty) interact with the **Context Switcher** in the workspace top bar:

1. **Visibility:** Displayed **only** when the user holds `>= 2` active server-verified `(workspace, tenant/provider, role)` memberships. Single-role students never see a switcher.
2. **Server-Side Binding:** Selecting a new context calls a `POST` context-switch endpoint that verifies active membership, rotates session/scope claims (or issues fresh short-lived context token), checks MFA requirement for the target role, and writes an audit event.
3. **Full Client State Purge:** On successful switch, the client **clears all cached API queries, in-memory form drafts, and stored table filters** from the previous workspace/tenant before navigating to the target workspace home route.
4. **No Split-Screen Mixing:** A browser tab operates in one explicit active context at a time. API payloads carrying a mismatched tenant/provider ID are rejected with HTTP `403`.
5. **Clear Visual Signalling:** The header displays the active **Workspace Badge** + **Tenant / Lab Display Name** using subtle palette hierarchy (`#272968` Deep Surface sidebar for staff consoles vs. calm `#F4F7FB` Light Canvas for students) so staff never confuse which context they are acting inside.

---

## 6. Breadcrumb & Strict URL Hygiene Rule (`NFR-004`, `SRC-001` §14)

### 6.1 Mandatory URL Hygiene Rules
URLs are routinely recorded in browser histories, HTTP `Referer` headers, proxy logs, screenshots, and analytics pipelines. Therefore, **AP Care URLs MUST NEVER contain:**
- Raw screening outcomes or clinical descriptors (e.g., **FORBIDDEN:** `/results?status=presumptive-positive`, `/student/drug-test-failed`).
- Personally Identifiable Information (matric numbers, national IDs/NIN, emails, phone numbers, full names).
- Authentication tokens, invite secrets, MFA codes, or signed storage keys in standard query strings (`?token=...`, `?jwt=...`).
- Sequential guessable numeric primary keys that encourage enumeration (use opaque UUIDv7 server-scoped IDs or session-selected refs).

**Compliant Examples:**
- `/student/results` *(loads authenticated user's latest state server-side via session)*
- `/lab/specimens/0193f4a0-...` *(opaque non-PII UUID path segment verified server-side for tenant + assignment + role!)*
- `/institution/reports?programme=0193f4b2-...&period=2026-Q4` *(non-PII aggregate filter params only)*

### 6.2 Breadcrumb Standard
- Shown on desktop sub-routes inside `LAB`, `UNI`, `OPS`, and `QA` workspaces (depth >= 2).
- Never embeds student names, matric numbers, or clinical statuses inside breadcrumb labels—use neutral generic nouns such as `Home / Queue / Specimen Record`, `Home / Finance / Reconciliation`, or `Home / Cohorts / Import Batch`.
- Mobile `STU` uses a clean `"← Back to [Parent]"` control instead of cramped multi-level breadcrumbs.
