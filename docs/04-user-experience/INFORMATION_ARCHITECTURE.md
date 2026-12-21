# Ally Care — Information Architecture & Route Hygiene

| Field | Value |
|---|---|
| **Document ID** | `UX-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — UX & Product Lead |
| **Source References** | `SRC-001` (Sections 4, 6, 10, 14–15), `SRC-002` |
| **Dependencies** | [`USER_PERSONAS.md`](USER_PERSONAS.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md), [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md) |

> **Canonical Screen Alignment:** Every route below maps 1:1 to canonical screen IDs `SCR-PUB-01..06`, `SCR-STU-01..10`, `SCR-LAB-01..09`, `SCR-UNI-01..08`, `SCR-OPS-01..10`, and `SCR-QA-01..07` defined in [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md).

---

## 1. High-Level Sitemap

```mermaid
flowchart TD
    ROOT["Ally Care Platform"]
    ROOT --> PUB["Public & Auth Shell<br/>(SCR-PUB-01..06)"]
    ROOT --> ACCT["Shared Account & Security<br/>(/account/security, /account/preferences)"]
    ROOT --> STU["1. Student Portal<br/>(/student/* | SCR-STU-01..10)"]
    ROOT --> LAB["2. Laboratory Portal<br/>(/lab/* | SCR-LAB-01..09)"]
    ROOT --> UNI["3. University Dashboard<br/>(/university/* | SCR-UNI-01..08)"]
    ROOT --> OPS["4. Ally Care Operations Console<br/>(/ops/* | SCR-OPS-01..10)"]
    ROOT --> QA["5. Quality & Audit Workspace<br/>(/qa/* | SCR-QA-01..07)"]
```

*Environment Banner Rule:* Non-production environments (`development`, `staging`, `demo`) render a persistent top banner inside **every** route tree stating `SYNTHETIC DATA — NOT FOR CLINICAL USE` (`NFR-022`).

---

## 2. Public & Authentication Route Tree (`SCR-PUB-01..06`)

| Screen ID | Route | Screen Title | Access / Auth Rule |
|---|---|---|---|
| `SCR-PUB-01` | `/` | Public Landing & Product Overview | Public (no auth); no fake seals/endorsements (`SRC-001` §15). |
| `SCR-PUB-02` | `/how-it-works` | How It Works & Clinical Safeguards | Public; explains coordinator role, presumptive vs. confirmatory, non-punitive principle. |
| `SCR-PUB-03` | `/partners` | For Institutions & Partner Laboratories | Public; contact inquiry pathway (no NDLEA/FME endorsement claims). |
| `SCR-PUB-04` | `/help` · `/privacy` | Help Centre, Privacy Notice & Contact | Public; links to general privacy statement & support intake. |
| `SCR-PUB-05` | `/auth/login` | Sign In & MFA Challenge Entry | Public → redirects to active workspace home (or `/account/mfa-setup` if privileged MFA missing). |
| `SCR-PUB-06` | `/auth/activate` · `/auth/reset-password` | Account Activation, Invite Claim & Password Reset | Public; single-use opaque token passed via **POST body / URL fragment `#token=` or short-lived HttpOnly flow**, never logged in query strings or analytics. |

*(Unauthenticated attempts to access `/student/*`, `/lab/*`, `/university/*`, `/ops/*`, `/qa/*`, or `/account/*` redirect cleanly to `/auth/login` with server-validated safe relative return path only.)*

---

## 3. Authenticated Workspace Route Trees (5 Workspaces)

### 3.1 Student Portal (`STU` — `SCR-STU-01..10`)
- **Primary Navigation (Mobile Bottom Bar / Desktop Compact Sidebar):** Home · Programme · Book · Results · Support *(5 top-level items max for low-cognitive-load mobile UX)*.
- **Access Boundary:** Own records only (`FR-004`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-STU-01` | `/student` | Student Home & Screening Status Timeline | Home | `FR-048`, `FR-029` |
| `SCR-STU-02` | `/student/programme` | Programme Overview & Preparation Guide | Programme | `FR-010`, `FR-019` |
| `SCR-STU-03` | `/student/verification` | Profile & Cohort Identity Verification | Home → Onboarding Step | `FR-016`, `FR-017` |
| `SCR-STU-04` | `/student/authorisation` | Privacy Notice & Consent / Authorisation | Home → Onboarding Step | `FR-018` |
| `SCR-STU-05` | `/student/payments` | Fee Summary, Waiver & Payment Checkout | Home → Payment Step | `FR-041`, `FR-042` |
| `SCR-STU-06` | `/student/payments/receipts` | Payment Receipt & Transaction History | Payments (sub-route) | `FR-041`, `FR-045` |
| `SCR-STU-07` | `/student/appointments` | Appointment Booking, Reschedule & Slot Selection | Book | `FR-025`, `FR-026` |
| `SCR-STU-08` | `/student/appointments/pass` | Digital Appointment Pass & Check-In Instructions | Book (sub-route) | `FR-025`, `FR-019` |
| `SCR-STU-09` | `/student/results` | Secure Result View & Confirmatory Guidance | Results | `FR-035`, `FR-037`, `FR-039` |
| `SCR-STU-10` | `/student/support` | Support Requests, Disputes & Notifications | Support | `FR-045`, `FR-053` |

### 3.2 Laboratory Portal (`LAB` — `SCR-LAB-01..09`)
- **Primary Navigation (Left Sidebar, Collapsible Tablet/Desktop):** Overview · Work Queue · Schedule · Specimens · Processing · Authorisations · Referrals · Corrections · Quality.
- **Access Boundary:** Assigned institution/programme/service work only; clinical actions gated by credentialed MLS role + MFA (`FR-002`, `FR-022`, `FR-023`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-LAB-01` | `/lab` | Laboratory Operations Overview | Overview | `FR-048`, `FR-022` |
| `SCR-LAB-02` | `/lab/queue` | Assigned Work Queue | Work Queue | `FR-023`, `FR-029` |
| `SCR-LAB-03` | `/lab/schedule` | Daily Appointment & Check-In Roster | Schedule | `FR-024`, `FR-027` |
| `SCR-LAB-04` | `/lab/specimens` | Specimen Check-In, Collection & Rejection | Specimens | `FR-030`, `FR-031`, `FR-032` |
| `SCR-LAB-05` | `/lab/processing` | Processing Workbench & Result Entry | Processing | `FR-034`, `FR-035` |
| `SCR-LAB-06` | `/lab/authorisations` | Credentialed Result Authorisation & Dual Control | Authorisations *(MLS Role Only)* | `FR-036` |
| `SCR-LAB-07` | `/lab/referrals` | Confirmatory Referral Tracker | Referrals | `FR-033`, `FR-037` |
| `SCR-LAB-08` | `/lab/corrections` | Result Corrections & Amendment History | Corrections *(MLS Role Only)* | `FR-038` |
| `SCR-LAB-09` | `/lab/quality` | Lab QC, Credentials, Turnaround & Support | Quality | `FR-021`, `FR-053`, `FR-054` |

### 3.3 University Dashboard (`UNI` — `SCR-UNI-01..08`)
- **Primary Navigation (Left Sidebar):** Overview · Cohorts · Programmes · Appointments · Reports · Finance · Settings *(plus conditionally visible **Student Support Access** item only for explicitly authorised clinical/counselling roles)*.
- **Access Boundary:** Tenant-scoped; **aggregate with small-group suppression by default** (`FR-049`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-UNI-01` | `/university` | University Programme Overview Dashboard | Overview | `FR-048`, `FR-049` |
| `SCR-UNI-02` | `/university/cohorts` | Cohorts, Bulk Import & Onboarding Progress | Cohorts | `FR-007`, `FR-015`, `FR-017` |
| `SCR-UNI-03` | `/university/programmes` | Programme Configuration & Approval Requests | Programmes | `FR-010`–`FR-013` |
| `SCR-UNI-04` | `/university/appointments` | Appointment Distribution & Capacity View | Appointments | `FR-024`, `FR-027` |
| `SCR-UNI-05` | `/university/reports` | Aggregate Screening Outcomes & Suppressed Reports | Reports | `FR-049`, `FR-051` |
| `SCR-UNI-06` | `/university/student-access` | Authorised Student-Level Support View *(Role-Gated + Purpose Modal + MFA)* | Student Support Access *(Hidden unless granted; server-enforced)* | `FR-002`, `FR-050`, `FR-052` |
| `SCR-UNI-07` | `/university/finance` | Approved Finance & Fee Allocation Summary | Finance | `FR-040`, `FR-048`, `FR-051` |
| `SCR-UNI-08` | `/university/settings` | Institutional Users, Notices & Audit Activity | Settings | `FR-008`, `FR-009`, `FR-052` |

### 3.4 Ally Care Operations Console (`OPS` — `SCR-OPS-01..10`)
- **Primary Navigation (Left Sidebar, Grouped):** *Operations:* Overview, Institutions, Providers, Programmes, Scheduling, Exceptions · *Finance:* Ledger & Reconciliation, Refunds · *Platform:* System & Queues, Support & Break-Glass.
- **Access Boundary:** Internal staff; **no blanket clinical-record access** (`FR-055`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-OPS-01` | `/ops` | Ally Care Operations Overview | Operations → Overview | `FR-048` |
| `SCR-OPS-02` | `/ops/institutions` | Tenant & Institution Onboarding | Operations → Institutions | `FR-006`, `FR-007`, `FR-008` |
| `SCR-OPS-03` | `/ops/providers` | Provider Network & Credential Verification | Operations → Providers | `FR-020`–`FR-023` |
| `SCR-OPS-04` | `/ops/programmes` | Programme Setup & Policy Publishing | Operations → Programmes | `FR-010`–`FR-013` |
| `SCR-OPS-05` | `/ops/scheduling` | Scheduling Oversight & Capacity Controls | Operations → Scheduling | `FR-024`, `FR-026` |
| `SCR-OPS-06` | `/ops/exceptions` | Operational Exceptions & Stuck-Workflow Queue | Operations → Exceptions | `FR-032`, `FR-033`, `FR-042` |
| `SCR-OPS-07` | `/ops/finance` | Finance Ledger, Fee Schedules & Reconciliation | Finance → Ledger & Recon | `FR-040`, `FR-043`, `FR-044` |
| `SCR-OPS-08` | `/ops/finance/refunds` | Refunds, Adjustments & Dual-Control Queue | Finance → Refunds | `FR-044` |
| `SCR-OPS-09` | `/ops/system` | Communications Delivery, Queues & System Health | Platform → System & Queues | `FR-046`, `NFR-016` |
| `SCR-OPS-10` | `/ops/support` | Support Escalations & Break-Glass Access Requests | Platform → Support & Break-Glass | `FR-053`, `FR-055` |

### 3.5 Quality & Audit Workspace (`QA` — `SCR-QA-01..07`)
- **Primary Navigation (Left Sidebar):** Overview · Credentials · Quality Metrics · Rejections · Incidents & CAPA · Audit Logs · Compliance Exports.
- **Access Boundary:** Read/oversight access strictly limited to QA, compliance, and audit remit (`FR-004`, `FR-052`).

| Screen ID | Route | Screen Title | Primary Navigation Group | Key `FR` Links |
|---|---|---|---|---|
| `SCR-QA-01` | `/qa` | Quality & Audit Overview | Overview | `FR-048`, `FR-054` |
| `SCR-QA-02` | `/qa/credentials` | Provider Credential & Licence Evidence Review | Credentials | `FR-021`, `FR-022` |
| `SCR-QA-03` | `/qa/quality-metrics` | QC / EQA Evidence & Turnaround Monitoring | Quality Metrics | `FR-022`, `FR-054` |
| `SCR-QA-04` | `/qa/rejections` | Rejected Specimens & Exception Analysis | Rejections | `FR-031`, `FR-032` |
| `SCR-QA-05` | `/qa/incidents` | Incident Register & CAPA Tracking | Incidents & CAPA | `FR-054` |
| `SCR-QA-06` | `/qa/audit-logs` | Immutable Audit Log Explorer | Audit Logs | `FR-052`, `FR-055` |
| `SCR-QA-07` | `/qa/exports` | Compliance Exports & Policy Review Checks | Compliance Exports | `FR-051`, `FR-052` |

### 3.6 Shared Account, Security & MFA Settings
Accessible from the top-right user menu inside **all 5 authenticated workspaces**:
- `/account/security` — Password change, MFA (TOTP) enrollment/reset, hashed recovery-code regeneration (one-time view), active device sessions list, and *"Sign out all other devices"*.
- `/account/preferences` — Contact info confirmation, non-mandatory email/SMS notification preferences, reduced-motion display preference, and accessibility help link.
- `/account/mfa-setup` — Mandatory interstitial gate when a privileged user signs in without active MFA (`FR-002`).

---

## 4. Navigation Structure & Shell Patterns

| Shell Element | Student (`STU`) | Lab (`LAB`) | University (`UNI`) | Operations (`OPS`) | Quality & Audit (`QA`) |
|---|---|---|---|---|---|
| **Layout** | Single-column + bottom nav (mobile) / top-nav compact shell (desktop) | Sidebar + dense workbench canvas | Sidebar + executive card/chart grid | Grouped sidebar + split triage/detail drawers | Sidebar + filterable read-only evidence tables |
| **Header Bar** | Brand mark, Help icon, Bell icon, Account menu | Brand mark, Active Lab/Programme switcher, Alert bell, MFA badge, Account menu | Brand mark, Active Institution/Session switcher, Freshness pill, Account menu | Brand mark, Environment badge, Active Ops context, Alerts, Account menu | Brand mark, Read-Only Audit badge, Period filter, Account menu |
| **Global Search** | None (single-user scope) | Scoped to assigned appointment/specimen ref only | Scoped to cohort/programme aggregates (individual search **only** inside `SCR-UNI-06` post-unlock) | Tenant / Provider / Ticket / Order ref (non-clinical metadata) | Correlation ID / Event / Ticket / Provider ID |
| **Forbidden Nav Items** | Lab/Uni/Admin routes | Other labs' queues, Finance ledger, Uni dashboards | Other tenants, Ops break-glass, Raw un-suppressed small cohorts | Unauthorised raw clinical result previews | Edit/delete audit controls, Financial settlement actions |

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
URLs are routinely recorded in browser histories, HTTP `Referer` headers, proxy logs, screenshots, and analytics pipelines. Therefore, **Ally Care URLs MUST NEVER contain:**
- Raw screening outcomes or clinical descriptors (e.g., **FORBIDDEN:** `/results?status=presumptive-positive`, `/student/drug-test-failed`).
- Personally Identifiable Information (matric numbers, national IDs/NIN, emails, phone numbers, full names).
- Authentication tokens, invite secrets, MFA codes, or signed storage keys in standard query strings (`?token=...`, `?jwt=...`).
- Sequential guessable numeric primary keys that encourage enumeration (use opaque UUIDv4/ULID server-scoped IDs or session-selected refs).

**Compliant Examples:**
- `/student/results` *(loads authenticated user's latest state server-side via session)*
- `/lab/specimens/view` with opaque non-PII specimen selection, or `/lab/referrals` using server-scoped opaque UUID path segment `/lab/referrals/01J9XK...` *(still verified server-side for tenant + assignment + role!)*
- `/university/reports?programme=01J9AB...&period=2026-Q4` *(non-PII aggregate filter params only)*

### 6.2 Breadcrumb Standard
- Shown on desktop sub-routes inside `LAB`, `UNI`, `OPS`, and `QA` workspaces (depth >= 2).
- Never embeds student names, matric numbers, or clinical statuses inside breadcrumb labels—use neutral generic nouns such as `Home / Referrals / Referral Record`, `Home / Finance / Refund Request`, or `Home / Cohorts / Import Batch`.
- Mobile `STU` uses a clean `"← Back to [Parent]"` control instead of cramped multi-level breadcrumbs.
