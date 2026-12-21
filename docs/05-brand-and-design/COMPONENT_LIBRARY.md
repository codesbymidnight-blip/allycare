# Ally Care — Component Library Specification

| Field | Value |
|---|---|
| **Document ID** | `DSN-003` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Design Lead |
| **Source References** | `SRC-001` (Sections 3–4, 8–10, 15), `SRC-002` |
| **Dependencies** | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

---

## 1. Purpose

This document specifies the **shared UI primitives** and **Ally Care domain-specific healthcare coordination components** required across the 50 MVP screens in [`SCREEN_INVENTORY.md`](SCREEN_INVENTORY.md). Every component defines purpose, anatomy, variants, interactive states, clinical/data integrity rules, accessibility requirements, and workspace usage.

---

## 2. Core UI Primitives

### 2.1 Button (`AC-BTN`)
- **Variants:** `Primary` (`#3B3E95` fill, white text), `Secondary` (white fill, `#3B3E95` text, `#6E7C91` / `#3B3E95` border), `Ghost` (transparent, `#3B3E95` or `#1D6F77` text), `Destructive` (white or `#991B1B` fill — **strictly** for irreversible technical/cancel/reject actions, never clinical outcomes).
- **Sizes:** `Compact` (`36px` height — Lab/Ops desktop toolbars), `Default` (`40px` — University/QA), `Touch` (`48px` — Student Portal & mobile CTAs).
- **States:** `default`, `hover`, `active`, `focus-visible` (`2px` `#3B3E95` outline, `2px` offset), `disabled` (explicit explanation tooltip/helper text nearby), `loading` (inline spinner + `"Processing…"` label; button locked to prevent double-submit on payment/result release).
- **Rule:** Maximum **one `Primary` CTA** per viewport card/form footer.

### 2.2 Form Controls (`AC-INPUT`, `AC-SELECT`, `AC-CHECK`, `AC-RADIO`, `AC-DATE`)
- **Anatomy:** Persistent visible `<label>` (never placeholder-only), optional tag `(Optional)`, control (`--border-strong: #6E7C91` for `≥3:1` visibility), helper text, inline error message (`aria-describedby` + error icon).
- **Touch Rule:** Minimum `44px` hit height on mobile; native date/time fallbacks avoided where ambiguous—use explicit `DD MMM YYYY` and `WAT (UTC+1)` timezone labels.
- **Sensitive Input Protection:** Disable aggressive browser autocomplete on specimen IDs/clinical values; mask National/Matric numbers where displayed back to non-authorised roles.

### 2.3 Status Badge / Chip (`AC-BADGE`)
- **Anatomy:** Leading `12px–14px` icon + crisp plain-language label + semantic surface/border/text pair from [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md).
- **Rule:** Never convey status by colour alone. Always display uppercase/title-case readable label (e.g., `Presumptive Positive · Confirmatory Required`, `Released`, `Awaiting Payment`).
- **Prohibition:** Never truncate status labels into cryptic abbreviations (`POS`, `NEG`, `PP`) inside the Student Portal.

### 2.4 Data Table (`AC-TABLE`)
- **Variants:** `Comfortable` (`48px` row height, Student history/receipts) and `Compact` (`36–40px` row height, Lab queue, Ops reconciliation, QA audit ledger).
- **Features:** Sticky header (`--surface-muted`), column sorting (keyboard-accessible), server-side pagination (with `"Showing 1–25 of 342 records"`), monospace alignment for IDs/currency (`tabular-nums`), explicit empty/filtered-empty states, bulk selection (only where authorised — **never** bulk clinical result release).
- **Responsive:** Horizontal scroll inside framed container with sticky first identifier column on tablets; card-stack transformation on Student/mobile viewports (`≤767px`).

### 2.5 Modals & Drawers (`AC-MODAL`, `AC-DRAWER`)
- **Modals:** Focused single decisions (two-step result release, break-glass access request, cancel booking). Max width `560px`; focus trapped inside; `Esc` closes only when non-destructive / unsaved changes confirmed.
- **Slide-Over Drawers:** Contextual inspection without losing table scroll position (Ops ticket details, audit log event JSON payload, lab credential verification preview).

### 2.6 Alerts, Banners & Toasts (`AC-ALERT`, `AC-TOAST`)
- **Inline Alert (`AC-ALERT`):** Persistent inside content flow (`info`, `warning`, `presumptive-info`, `error`, `success`). `role="status"` or `role="alert"` as appropriate.
- **Global Banner:** Full-width top strip for `SYNTHETIC DEMO DATA`, `Offline / Reconnecting`, or `Read-Only Audit Mode`.
- **Toast (`AC-TOAST`):** Ephemeral confirmation (`"Slot reserved"`). Auto-dismiss `6s` (`pause on hover/focus`). **Never** display PHI, clinical results, or payment secrets inside toasts or push notifications.

---

## 3. Navigation & Workspace Shell Components

| Component ID | Name | Behaviour & Workspaces |
|---|---|---|
| `AC-SHELL-STU` | Student Minimal Shell | Slim top header (brand + bell + profile) + 4–5 item **Mobile Bottom Tab Bar** (`Home`, `Book`, `Results`, `Payments`, `Help`). Desktop collapses gracefully to clean horizontal top nav inside `1040px` container. |
| `AC-SHELL-WORK` | Workbench Sidebar Shell | Collapsible `#272968` Dark Indigo sidebar (`256px` / `72px`) + `60px` light utility top bar with role badge & active context (`Lab`, `Ops`, `QA`). |
| `AC-SHELL-UNI` | Executive Institution Shell | Clean light top bar + institutional name badge + compact sidebar + sticky programme/cohort/term filter bar (`University`). |
| `AC-TENANT-BAR` | Tenant & Context Switcher | Displays active tenant/lab/programme (`"Tenant: [Pilot University]"`). Prevents cross-tenant confusion; **switching triggers full route & state reset** (never leaks previous tenant cache). |
| `AC-STEPPER` | Multi-Step Progress Stepper | Horizontal (`desktop`) or compact vertical (`mobile`) indicator showing completed, active, and upcoming steps with accessible `aria-current="step"`. |
| `AC-BREAD` | Breadcrumb Trail | Used in Lab, University, Ops, and QA deep detail views (`Results > Batch #B-104 > Correction History`). |

---

## 4. Ally Care Domain-Specific Components

### 4.1 Consent & Authorisation Capture Card (`AC-CONSENT`)
- **Purpose:** Captures explicit, versioned, plain-language student consent/authorisation before scheduling or payment (`SRC-001` Sections 3, 14).
- **Anatomy:**
  - Plain-language summary bullets (`What happens`, `Who performs the test`, `Who sees what`, `What a presumptive positive means`, `Your right to confirmatory testing & appeal`).
  - Expandable full legal notice with version badge & effective date (`Policy v[x.y]`).
  - Separate unticked checkboxes (no pre-checked boxes) distinguishing core screening coordination consent from optional communication channel preferences.
  - Digital acknowledgement timestamp + button `"Confirm & Continue"`.
- **Workspaces:** `SCR-STU-03` (primary), read-only evidence copy in `SCR-QA-02` / `SCR-QA-05`.
- **Clinical Rule:** Wording requires qualified Nigerian legal/privacy approval before production.

### 4.2 Screening Status Stepper (`AC-SCREEN-STEP`)
- **Purpose:** Visually communicates the end-to-end screening lifecycle without diagnostic jargon.
- **Standard Stages:** `Eligibility` → `Consent` → `Payment` → `Booked` → `Checked In at Lab` → `Testing` → `Result Released` *(+ conditional branch: `Confirmatory Pathway`)*.
- **States:** `complete` (check + Deep Indigo), `active` (Accessible Teal `#1D6F77` outline + bold label), `upcoming` (muted slate), `branched` (Muted Lavender for confirmatory testing).
- **Workspaces:** `SCR-STU-01`, `SCR-STU-06`, `SCR-LAB-04`.

### 4.3 Presumptive Positive Informational Callout (`AC-PRESUMP-CARD`)
- **Purpose:** Displays preliminary immunoassay positive status calmly, accurately, and non-punitively.
- **Styling:** `--status-presumptive-bg` (`#F5F0FA`), `4px` left border `--status-presumptive-border` (`#7A6FB8`), `--status-presumptive-text` (`#6B3FA0`) heading. **Zero red, zero alarm icons, zero punitive wording.**
- **Mandatory Content Slots:**
  1. Exact status header: **`Presumptive Positive — Preliminary Screen Only`**
  2. Partner lab attribution (`Released by [Partner Lab Name] · [MLS Role Ref] · [Timestamp WAT]`)
  3. Clear disclaimer: *"This is NOT a definitive diagnosis. Preliminary immunoassay results can be affected by medications or cross-reactivity and require independent confirmatory testing."*
  4. Action buttons: `View Confirmatory Testing Steps` (`Primary`) and `Contact Student Support` (`Secondary`).
- **Workspaces:** `SCR-STU-07`, `SCR-LAB-06`, `SCR-UNI-06` (only when authorised).

### 4.4 Confirmatory Testing Pathway Panel (`AC-CONFIRM-PATH`)
- **Purpose:** Guides student and lab through independent GC-MS / LC-MS/MS confirmatory testing (`SRC-001` Section 3 & 8).
- **Anatomy:** Partner lab options authorised for confirmatory testing, chain-of-custody reference ID (`--font-mono`), payment/waiver status (no hidden punitive fee framing), booking trigger, status tracker, and counselling/support contact card.
- **Workspaces:** `SCR-STU-08`, `SCR-LAB-07`.

### 4.5 Result History & Correction Diff Viewer (`AC-RESULT-DIFF`)
- **Purpose:** Visually enforces non-negotiable Rule #13 — result corrections **never overwrite history**.
- **Anatomy:**
  - Chronological version cards (`v1 — Original Released`, `v2 — Corrected`, `Superseded` pill on prior version).
  - Highlighted field-level side-by-side diff (Previous Value → Corrected Value).
  - Mandatory metadata: Correction reason, authorising MLS credential ID, timestamp (`WAT`), immutable audit hash reference (`--font-mono`).
- **Workspaces:** `SCR-LAB-06`, `SCR-LAB-08`, `SCR-QA-02`, `SCR-STU-07` (simplified history note if student's result was amended).

### 4.6 Two-Step MLS Validation & Release Gate (`AC-MLS-GATE`)
- **Purpose:** Prevents accidental or unauthorised clinical release inside the Laboratory Portal.
- **Anatomy:** Modal summarising Specimen ID (`--font-mono`), Assay Type, Preliminary vs Confirmatory classification, Partner Lab & MLS Licence Holder name, checkbox `"I confirm this result has been professionally validated per partner lab SOP"`, mandatory release PIN/step-up confirmation where configured, and clear notice that release creates an immutable audit record.
- **Rule:** Enforced server-side as well as visually; **Ally Care Ops cannot open or execute this gate**.

### 4.7 Aggregate Chart Card (`AC-CHART-CARD`)
- **Purpose:** Standard privacy-safe executive chart container (`SRC-001` Section 10).
- **Anatomy:**
  1. Header: Clear metric title + timeframe/cohort selector + `View Data Table` a11y toggle button.
  2. Body: Responsive SVG chart (zero-based bar axis; `≥3:1` accessible colours + direct labels) OR loading skeleton.
  3. **Mandatory Footer Strip:** `Denominator: n = [X]` · `Window: [Date–Date]` · `Last updated: [DD MMM, HH:MM WAT]` · `[k-Suppression indicator if active]`.
- **Workspaces:** `SCR-UNI-01`, `SCR-UNI-04`, `SCR-OPS-01`, `SCR-QA-01`.

### 4.8 Small-Group Suppression Notice (`AC-SUPPRESS`)
- **Purpose:** Explains why sub-cohorts smaller than threshold `k` are hidden on aggregate dashboards instead of showing misleading `0`s or risking re-identification.
- **Anatomy:** Soft muted slate strip with shield-eye icon + hatched swatch key + copy: *"Counts below [k] students are suppressed as '<[k]' to protect student privacy."*
- **Workspaces:** `SCR-UNI-01`, `SCR-UNI-03`, `SCR-UNI-04`, `SCR-UNI-07`.

### 4.9 Financial Receipt & Configurable Split Ledger Table (`AC-LEDGER`)
- **Purpose:** Displays transparent payments, refunds, gateway fees, and institution/lab settlement splits **configured per programme** (never hardcoded `₦30,000` or `30/70` defaults!).
- **Anatomy:** Monospace transaction/idempotency ref, payment gateway status, currency `NGN (₦)` right-aligned `tabular-nums`, gross/fee/split breakdown (Ops/Finance/Lab/Uni scoped only), reconciliation state pill, downloadable PDF receipt trigger.
- **Clinical Independence Check:** Zero column, bonus, or badge tied to positive/negative test outcomes.
- **Workspaces:** `SCR-STU-05`, `SCR-LAB-09`, `SCR-UNI-05`, `SCR-OPS-06`.

### 4.10 Privileged Access Justification Gate (`AC-PURPOSE-GATE`)
- **Purpose:** Enforces `SRC-001` Rule #10 when an expressly authorised University or Ops user requests student-level record view.
- **Anatomy:** Warning card (`--status-amber-*`) stating the action is logged immutably, dropdown of documented lawful purposes (e.g., *Student support/counselling follow-up*, *Confirmed billing dispute*, *Active quality appeal*), mandatory free-text reference/justification (min 20 chars), duration window, and `Log Purpose & View Record` button.
- **Workspaces:** `SCR-UNI-06`, `SCR-OPS-08`, `SCR-QA-03`.

### 4.11 Audit Timeline & Evidence Card (`AC-AUDIT-LINE`)
- **Purpose:** Displays immutable chronological events (actor role, action, target ID, IP/session ref, tenant, before/after state, timestamp `WAT`, integrity hash).
- **Anatomy:** Compact vertical timeline with actor icon, monospace identifiers, expandable raw-event drawer (read-only), export-to-CSV/PDF trigger with watermarking.
- **Workspaces:** `SCR-QA-01..07`, `SCR-OPS-08`, `SCR-LAB-08`.

### 4.12 Synthetic Demo Environment Banner (`AC-DEMO-BAR`)
- **Purpose:** Unmistakably distinguishes demo/staging environments from live data.
- **Styling:** `--status-amber-bg` / `#FDE68A` fill, `#272968` text (`10.52:1`), sticky at top (`--z-banner`), non-dismissible: **`SYNTHETIC DEMO DATA — All names, labs, fees, and results shown are simulated for testing only.`**

---

## 5. Standard Cross-Screen State Patterns

Every data-driven component must design all **5 states**:

| State | Visual Pattern | Copy Guideline |
|---|---|---|
| **Loading** | Subtle grey/canvas skeleton blocks matching final geometry (no flashy shimmer under `reduced-motion`) | Screen-reader `aria-busy="true"` + `"Loading [resource]…"` |
| **Empty (First-Time)** | Soft icon tile + clear heading + 1-line explanation + 1 helpful CTA | e.g., *"No screening programmes active yet. Once your institution launches a cycle, it will appear here."* |
| **Empty (Filtered)** | Neutral search-x icon + `"No matching records"` + `Reset Filters` button | Never imply zero screenings occurred when a filter hid them |
| **Error / Offline** | Inline `--status-error-*` banner with human explanation, **retry button**, and reference code (`ERR-xxxx`) | Calm, honest, never exposes raw stack traces or SQL errors |
| **Partial / Stale** | Inline amber strip showing cached timestamp + `Retry Refresh` | *"Showing data as of 14:12 WAT. Live refresh is temporarily slow."* |
