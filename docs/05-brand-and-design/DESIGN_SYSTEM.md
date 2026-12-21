# Ally Care — Design System Overview

| Field | Value |
|---|---|
| **Document ID** | `DSN-001` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product Design & Engineering Architecture |
| **Source References** | `SRC-001` (Sections 4, 10, 15, 16), `SRC-002` |
| **Dependencies** | [`BRAND_GUIDELINES.md`](BRAND_GUIDELINES.md), [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md), [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md), [`RESPONSIVE_DESIGN.md`](RESPONSIVE_DESIGN.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md), [`SCREEN_INVENTORY.md`](SCREEN_INVENTORY.md) |

---

## 1. Purpose & Design-First Mandate

The **Ally Care Design System** provides a single coherent visual, interaction, and clinical-copy foundation shared across **all 5 workspaces** of the platform — while intentionally adapting **layout density, navigation shell, visual hierarchy, and signature components** to match each user role's real task context.

**Stage Boundary:** This documentation defines specifications only. No component code, CSS files, Tailwind configs, or Storybook repositories are created until pre-development approval gates close.

---

## 2. Core Design Principles

1. **Clinical Calm Over Startup Hype** — High-stakes screening coordination requires visual quietness, predictable grids, and unambiguous statuses. Restraint earns institutional trust.
2. **Dignity & Privacy by Default** — UI defaults strictly to aggregate counts on institutional views, softens non-diagnostic presumptive-positive states away from alarm red, and avoids exposing sensitive clinical status in notification previews or shared browser tabs.
3. **One Token Spine, Five Distinct Ergonomics** — All 5 workspaces share identical primitive/semantic tokens, typography, and interaction rules so engineering stays maintainable and bootstrapped — yet a Student booking on a 360px phone never feels like they are using an Ops Control Tower.
4. **Honest Data & Explicit Provenance** — Every figure, badge, chart, and ledger row communicates **who validated it**, **when it was updated**, **what denominator it covers**, and **whether it is real or `SYNTHETIC DEMO DATA`**.
5. **Accessible & Low-Bandwidth Native** — Built for WCAG 2.2 AA compliance (including strict teal/lavender remediation) and fast rendering on mid-range Nigerian Android smartphones over unstable 3G/4G connections.
6. **Zero Misleading Authority** — UI never presents Ally Care as the testing lab, specimen collector, diagnostic clinician, or government/NDLEA portal.

---

## 3. Three-Tier Design Token Architecture

```mermaid
flowchart TD
    Tier1["Tier 1: Primitive Tokens (Supplied Palette Hexes, Raw Spacing 4px, Font Families)"]
    Tier2["Tier 2: Semantic Tokens (surface-canvas, text-primary, status-presumptive-bg, border-focus)"]
    Tier3["Tier 3: Component Tokens (btn-primary-bg, table-cell-pad-compact, callout-clinical-border)"]

    W1["1. Student Portal (Comfortable / Mobile-First)"]
    W2["2. Laboratory Portal (Compact / Clinical Workbench)"]
    W3["3. University Dashboard (Balanced / Executive Oversight)"]
    W4["4. Operations Console (Compact / Control Tower)"]
    W5["5. Quality & Audit Workspace (High-Readability / Evidence Ledger)"]

    Tier1 --> Tier2 --> Tier3
    Tier3 --> W1
    Tier3 --> W2
    Tier3 --> W3
    Tier3 --> W4
    Tier3 --> W5
```

All concrete token values are specified in [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md).

---

## 4. Five Task-Oriented Workspaces Differentiation Matrix

Per `SRC-001` Sections 4 and 15, each workspace must have a **recognisable task-oriented layout**, distinct navigation shell, and explicit access boundary cue:

| Dimension | 1. Student Portal | 2. Laboratory Portal | 3. University Dashboard | 4. Ally Care Operations Console | 5. Quality & Audit Workspace |
|---|---|---|---|---|---|
| **Primary User** | Enrolled / admitted students | Credentialed partner lab staff & authorised MLS professionals | Institution admins, programme leads, authorised health/counselling staff | Internal Ally Care ops, onboarding, finance & support staff | Authorised QA, compliance & audit reviewers |
| **Access Scope Cue** | Personal identity card (`Own records only`) | Active partner lab name + role badge (`Clinical actions credential-gated`) | Active institution tenant badge (`Aggregate Default — k-Suppression Active`) | Global ops mode badge (`No blanket clinical access`) | Read/oversight banner (`Audit & QA Remit Only`) |
| **Primary Viewport** | **Mobile-first** (`360–430px` portrait), scaling to `768px` tablet & clean `1200px` max desktop | **Desktop-first** (`1280–1920px`), usable on `1024px` tablet at bench; compact mobile check-in fallback | **Desktop & tablet** (`1024–1440px`), responsive executive summary stack on mobile | **Desktop-first** (`1280–1920px`), responsive drawer fallback on mobile | **Desktop-first** (`1280–1920px`), printable/exportable evidence views |
| **Layout Density** | **Comfortable** (`48px` touch targets, `20–24px` card padding, single-column focus) | **Compact / High-Density** (`36–40px` table rows, tight `12–16px` gutter, multi-column queue) | **Balanced / Spacious** (`24px` card padding, crisp KPI grid + 2-column chart rhythm) | **Compact / Structured** (`36–40px` rows, split list/detail panes, SLA chips) | **Structured / Tabular** (`40px` rows, monospace IDs/hashes, side-by-side diff panes) |
| **Navigation Shell** | Top minimal bar + **Bottom Tab Bar (4–5 items)** on mobile; clean left mini-rail / top bar on desktop | Collapsible `#272968` **Dark Indigo left icon+label sidebar** + slim lab-context utility bar + queue filter tabs | Clean **light top bar + compact left sidebar** with tenant/programme/term selector bar | **`#272968` Dark Indigo full sidebar** + persistent tenant switcher + global alert/SLA indicator | Neutral **slate/indigo-bordered top bar + minimalist left rail** (`Zero marketing ornament`) |
| **Visual Hierarchy** | One clear primary action per screen; step-by-step progress stepper; generous whitespace | Status queue tabs (`Pending Intake`, `In Testing`, `Awaiting MLS Validation`, `Released`, `Exceptions`) above tabular worklist | Executive KPI row (with denominators) → Aggregate charts (freshness footer) → Programme milestones → Suppression legend | Exception/SLA queue first → Live tenant & lab network health → Payment reconciliation & tickets | Chronological immutable timeline, evidence attachments, version diffs, policy compliance matrices |
| **Signature Components** | Screening Status Stepper, Consent Capture Card, Slot Picker Cards, Mobile Receipt Card, Presumptive Positive Support Callout | Check-in Scanner/Code Lookup, Specimen Queue DataTable, Two-Step MLS Release Confirmation Modal, Correction Reason Diff Form, Confirmatory Referral Panel | Aggregate KPI Card, Chart Card w/ Denominator & Freshness Footer, Small-Group Suppression Notice, Privacy-Gated Student Lookup Gate Modal | Tenant Provisioning Wizard, Webhook/Reconciliation Ledger Table, Incident Escalation Drawer, Privileged Access Break-Glass Request | Audit Log Explorer (monospace filters), Immutable Result Version Diff Viewer, Evidence Packet Export Checklist, Corrective Action (CAPA) Tracker |
| **Motif Usage** | Very faint Wave divider on onboarding/welcome only | None (100% clean white/off-white clinical focus) | Subtle Shield/Hex tint inside privacy explainer card only | Thin-line Dark Cross motif on sign-in / rail header only | None (neutral forensic clarity) |

---

## 5. Shared Workspace Chrome & Global Integrity Elements

Regardless of workspace, every authenticated screen implements:

1. **Workspace & Environment Strip (when non-prod):** If environment ≠ `production` or using mock records, display a high-contrast banner: **`SYNTHETIC DEMO DATA — NOT REAL STUDENT RECORDS`** (never dismissible on demo instances).
2. **Clear Role & Boundary Indicator:** Users always know *which workspace*, *which tenant/organisation*, and *what scope* (personal vs lab-assigned vs aggregate vs ops vs audit) they are operating in.
3. **Real-Time Freshness Metadata:** Any dashboard metric, queue count, or financial total displays `Last updated: [DD MMM YYYY, HH:MM WAT]` (West Africa Time, `UTC+1`) and offers manual refresh without silent staleness.
4. **Timezone & Currency Standard:**
   - Timezone: **`WAT (Africa/Lagos, UTC+1)`** displayed explicitly on appointments, SLA deadlines, and audit events (stored in UTC server-side).
   - Currency: **`NGN (₦)`** formatted with tabular numerals and exact kobo handling where ledger precision requires it (`₦12,500.00`).
5. **Non-Punitive Terminology Enforcement:** Shared copy components (status chips, result banners, notification templates) enforce canonical status labels from a single vocabulary table so no workspace accidentally says `"Failed"` or `"Positive User"`.

---

## 6. Charting & Data Visualisation Rules

Every chart in Ally Care (especially `SCR-UNI-01`, `SCR-UNI-04`, `SCR-OPS-01`, `SCR-QA-01`) must satisfy:

- **Real API Source Only:** Charts bind exclusively to backend aggregate endpoints. Hardcoded static arrays are prohibited outside explicitly badged mock previews.
- **Required Chart Frame:**
  1. Clear descriptive title (never vague like `"Overview"`).
  2. Time window & cohort scope (e.g., `"2026/2027 First Semester — Cohort A"`).
  3. **Explicit denominator** (`n = 412 eligible students; 318 completed`).
  4. **`last_updated_at` freshness timestamp** in `WAT`.
  5. **Small-group suppression note** whenever any segment `< k` is masked.
- **Colour-Safe Palette (Order):**
  1. Primary series: Deep Indigo `#3B3E95`
  2. Secondary series: Accessible Teal `#1D6F77` (or `#2B8790` border/stroke)
  3. Tertiary series: Muted Lavender `#7A6FB8` *(with direct value labels / dark legend text)*
  4. Neutral / Baseline / Incomplete: Slate `#6E7C91`
  5. Suppressed segment: Hatched light slate `#D8E0EB` (never plotted as `0`!)
- **Direct Encoding & Accessibility:** Include numeric labels/accessible HTML `<table>` fallback toggle for screen readers, plus distinct shapes/dashes on multi-series line charts.
- **No Misleading Truncated Axes:** Bar charts always start at `0`.

---

## 7. Documentation Suite Map (`docs/05-brand-and-design/`)

| Doc ID | File | Primary Audience |
|---|---|---|
| `BRD-001` | [`BRAND_STRATEGY.md`](BRAND_STRATEGY.md) | Founders, leadership, marketing, legal reviewers |
| `BRD-002` | [`BRAND_GUIDELINES.md`](BRAND_GUIDELINES.md) | All contributors (quick reference) |
| `BRD-003` | [`VISUAL_IDENTITY.md`](VISUAL_IDENTITY.md) | Brand designers, UI designers |
| `BRD-004` | [`LOGO_USAGE.md`](LOGO_USAGE.md) | Brand designers, frontend devs, print vendors |
| `BRD-005` | [`ASSET_REGISTER.md`](ASSET_REGISTER.md) | Legal, governance, designers, QA |
| `DSN-001` | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) | Product, design, frontend engineering |
| `DSN-002` | [`DESIGN_TOKENS.md`](DESIGN_TOKENS.md) | UI designers, frontend engineers |
| `DSN-003` | [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md) | UI designers, frontend engineers, QA |
| `DSN-004` | [`RESPONSIVE_DESIGN.md`](RESPONSIVE_DESIGN.md) | Frontend engineers, mobile testers |
| `DSN-005` | [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) | Designers, frontend engineers, QA/audit |
| `DSN-006` | [`SCREEN_INVENTORY.md`](SCREEN_INVENTORY.md) | Product managers, designers, full-stack devs, QA |
