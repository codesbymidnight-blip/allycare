# Ally Care — Frontend Architecture

| Field | Value |
|---|---|
| **Document ID** | `ARC-004` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Frontend & Design Systems Lead |
| **Source References** | `SRC-001` (Sections 4–5, 10, 14–15), `SRC-002` |
| **Dependencies** | [`TECH_STACK_RECOMMENDATION.md`](TECH_STACK_RECOMMENDATION.md), [`../04-user-experience/INFORMATION_ARCHITECTURE.md`](../04-user-experience/INFORMATION_ARCHITECTURE.md), [`../05-brand-and-design/DESIGN_SYSTEM.md`](../05-brand-and-design/DESIGN_SYSTEM.md), [`../05-brand-and-design/DESIGN_TOKENS.md`](../05-brand-and-design/DESIGN_TOKENS.md), [`../05-brand-and-design/COMPONENT_LIBRARY.md`](../05-brand-and-design/COMPONENT_LIBRARY.md), [`../05-brand-and-design/SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) |

> **Conceptual Specification Only:** Directory layouts and naming conventions below guide future Next.js implementation. **Zero `.tsx`/`.ts`/`.css` files are created in this phase.**

---

## 1. Frontend Architecture Goals

1. Deliver **5 genuinely distinct, task-oriented workspace shells** plus a clean Public/Auth shell using one shared design-token spine (`DESIGN_TOKENS.md`).
2. Optimise **Student Portal (`STU`)** for mid-range Nigerian Android phones over unstable 3G/4G (`NFR-015`, `DEC-012`).
3. Enforce **zero hidden business rules in UI** (`NFR-020`): frontend renders server-computed states, prices, permissions, suppression indicators, and allowed transitions—never inventing authoritative logic.
4. Maintain **WCAG 2.2 AA** accessibility (`NFR-014`) and strict security hygiene (`CSP`, zero XSS sinks, strict URL hygiene, synthetic environment watermarking).

---

## 2. Conceptual Next.js App Router Structure

Route groups isolate workspace shells, layouts, code-splitting bundles, and navigation chrome without polluting URLs:

```text
apps/web/src/
├── app/
│   ├── layout.tsx                   # Root HTML, fonts (WOFF2), SyntheticBanner, QueryProvider, ErrorBoundary
│   ├── globals.css                  # CSS custom properties from DESIGN_TOKENS.md
│   ├── manifest.ts                  # Selective PWA web manifest (Add to Home Screen)
│   ├── (public)/                    # SCR-PUB-01..06 (Minimal public + split dark auth shell)
│   │   ├── page.tsx                 # /
│   │   ├── how-it-works/            # /how-it-works
│   │   ├── partners/                # /partners
│   │   ├── help/                    # /help & /privacy
│   │   └── auth/                    # /auth/login, /auth/activate, /auth/reset-password, /auth/mfa
│   ├── (account)/                   # Shared across all 5 authenticated workspaces
│   │   └── account/                 # /account/security, /account/preferences, /account/mfa-setup
│   ├── (student)/student/           # 1. Student Portal (SCR-STU-01..10 — Mobile bottom nav)
│   ├── (lab)/lab/                   # 2. Laboratory Portal (SCR-LAB-01..09 — #272968 sidebar)
│   ├── (university)/university/     # 3. University Dashboard (SCR-UNI-01..08 — Light exec shell)
│   ├── (ops)/ops/                   # 4. Ally Care Operations Console (SCR-OPS-01..10 — Tower shell)
│   └── (qa)/qa/                     # 5. Quality & Audit Workspace (SCR-QA-01..07 — Neutral rail)
├── components/
│   ├── ui/                          # Primitives: AC-BTN, AC-INPUT, AC-BADGE, AC-TABLE, AC-MODAL, AC-ALERT
│   ├── shells/                      # AC-SHELL-STU, AC-SHELL-WORK, AC-SHELL-UNI, AC-TENANT-BAR
│   └── domain/                      # AC-CONSENT, AC-SCREEN-STEP, AC-PRESUMP-CARD, AC-RESULT-DIFF, AC-MLS-GATE, AC-CHART-CARD
├── lib/
│   ├── api-client/                  # OpenAPI-generated typed client + correlation_id header + error parser
│   ├── auth/                        # Session reader, context-switch cache purge, MFA gate helpers
│   ├── formatting/                  # WAT (Africa/Lagos) dates, NGN kobo->display, tabular numerals
│   └── terminology/                 # Canonical non-punitive clinical/status label dictionary
├── workers/                         # Minimal Service Worker (static shell ONLY — zero /api caching)
└── messages/                        # Externalised English UI copy (ready for localisation, NFR-021)
```

> **Route Reconciliation Item (Pre-Phase 2 Cleanup):** [`INFORMATION_ARCHITECTURE.md`](../04-user-experience/INFORMATION_ARCHITECTURE.md) (`UX-004`) routes University Dashboard under `/university/*` and login under `/auth/login`, whereas [`SCREEN_INVENTORY.md`](../05-brand-and-design/SCREEN_INVENTORY.md) (`DSN-006`) lists `/institution/*` and `/auth/sign-in`. **Confirm one canonical path mapping** (recommended: `/university/*` and `/auth/login` per `UX-004`) during Phase 2 kickoff before generating routes.

---

## 3. Server Components vs. Client Components Strategy

| Pattern | Use **React Server Components (RSC)** | Use **Client Components (`"use client"`)** |
|---|---|---|
| **Public pages** (`SCR-PUB-01..04`) | Default — zero unnecessary client JS for fast 3G FCP | Only interactive briefing inquiry form & mobile nav toggle |
| **Workspace shells & layout auth check** | Server-side session probe, workspace guard redirect, synthetic env badge | Interactive context switcher (`FR-003`), collapsible sidebar, toast portal |
| **Dashboards (`SCR-*-01`)** | Initial frame / lightweight skeleton boundary | Bootstrap fetch via TanStack Query (manual refresh, freshness pill, lazy secondary panels) |
| **Forms, booking, consent, MLS release** | Static instructional text & disclaimers | Controlled forms (`React Hook Form + Zod`), idempotency-key submit locking, confirmation modals |
| **Large tables & charts** | Column definitions metadata | Virtualised `TanStack Table` (`TanStack Virtual`), interactive sort/filter, accessible SVG charts + table toggle |

**Data-Fetching Rule:** Client components **never** talk to databases or hold PSP/storage secrets. All reads/writes pass through the typed OpenAPI client hitting `/api/v1/*` with HTTP-only session cookies.

---

## 4. Typed API Client & Contract Integrity (`NFR-018`)

- Generate TypeScript request/response types directly from the backend's published **OpenAPI 3.1** specification using `openapi-typescript` inside CI.
- Any breaking API contract change fails frontend `tsc --noEmit` immediately before merge.
- Shared fetch wrapper automatically:
  1. Sends credentials (`include` HTTP-only cookies, same-origin / strict CORS).
  2. Attaches a generated `X-Correlation-Id` UUID header for request tracing (`NFR-005`).
  3. Attaches `Idempotency-Key` on payment init, booking, refund, and critical mutation calls (`FR-041`, `FR-025`).
  4. Normalises API error envelopes (`code`, `message`, `fieldErrors`, `correlationId`, `retryable`) into predictable UI error states.
  5. Detects `401` (redirect to `/auth/login` safely), `403 MFA_REQUIRED` (redirect to `/account/mfa-setup`), and `403` (render Permission-Denied state without exposing hidden record details).

---

## 5. Mandatory 5-State UX Architecture (`FR-048`, `SRC-001` §10)

Every data-driven panel, card, table, and route in all 5 workspaces **must** explicitly implement all 5 states—no blank white screens or silent failures:

| State | Visual & Behavioural Contract |
|---|---|
| **1. Loading** | Geometry-matched skeleton placeholders (`aria-busy="true"`) preventing Cumulative Layout Shift (CLS). No jarring full-page spinners on minor refreshes. |
| **2. Empty** | Clear icon + plain-English explanation + next valid action (e.g., `"No appointments booked yet"` → `Book a Slot`; filtered empty → `Clear Filters`). |
| **3. Partial / Stale** | Independent panel failure renders the healthy panels normally and displays an inline `"Could not load [Panel Name] — Retry"` card inside only the failed widget. Cached aggregates show `last_updated_at` (`WAT`) and amber stale badge if refresh fails (`NFR-012`). |
| **4. Error** | Plain-English, non-technical error message + explicit `Retry` button (for transient errors) + reference `Correlation ID` copy snippet for support tickets. Never dump raw stack traces, SQL errors, or internal IDs. |
| **5. Permission Denied** | Dedicated clean `403` view explaining which role/purpose/MFA requirement is missing and offering `Back to Home` or `Request Access / Contact Admin`. Never leaks whether a requested record exists. |

---

## 6. Virtualised Tables, Performance & Payload Budgets (`NFR-009`, `NFR-015`)

- **Table Virtualisation:** Any workbench table displaying > 50–100 rows (`SCR-LAB-02`, `SCR-OPS-07`, `SCR-QA-06`) uses **server-side cursor pagination** (`default 25`, `max 100` rows per page) plus **TanStack Virtual** row rendering so DOM node count stays low even on modest laptops.
- **Bundle & Asset Budgets (`PROPOSED` targets for measurement):**
  - Initial JS per Student route compressed: target `< 200–250 KB` gzipped.
  - Route-level code splitting: University charting libraries and Lab/QA heavy table tooling **never** ship inside the Student Portal bundle.
  - Self-hosted subsetted Latin + `₦` (`U+20A6`) WOFF2 fonts with `font-display: swap`.
  - No heavy autoplay videos, animation libraries, or third-party ad/tracking pixels.
- **Low-Data Polling Discipline:** Avoid aggressive polling loops. Dashboards rely on manual refresh + explicit `last_updated_at`. Only Lab check-in/work queue may optionally poll every `60s` *strictly while the browser tab is visible*.

---

## 7. Brand & Design-Token Consumption (`SRC-002`, `DEC-008`)

- Consume supplied palette primitives **verbatim** from [`DESIGN_TOKENS.md`](../05-brand-and-design/DESIGN_TOKENS.md):
  - Primary `#3B3E95` · Secondary `#54C1C9` *(decorative / dark surfaces only!)* · Supporting `#7A6FB8` · Deep Surface `#272968` · Neutral Text `#333333` · Light Canvas `#F4F7FB`.
- Enforce proposed accessible UI token `--color-teal-text: #1D6F77` (`DEC-008`) for small teal text/links on light backgrounds (`5.85:1` contrast on `#FFFFFF`).
- **Clinical Dignity Rule:** `presumptive_positive` badges use calm Lavender/Plum (`#6B3FA0` on `#F5F0FA` with `#7A6FB8` border) paired with `"Presumptive Positive — Confirmatory Testing Required"`. **Never** red/alarm styling.
- **Terminology Lock:** All status labels pull from a single canonical dictionary module (`lib/terminology/`). Raw API enums or punitive words (`"Drug Failed"`, `"Confirmed Addict"`, `"POS"`) cannot bypass it.

---

## 8. Security Hygiene, Zero Business Rules in UI & Synthetic Banner

### 8.1 Zero Business Rules Hidden in UI (`NFR-020`)
- UI buttons disabled/hidden are **UX hints only**. Server always enforces eligibility, consent prerequisites, payment confirmation, credential expiry, dual-control separation, small-group suppression (`k`), and transition validity.
- **Never** perform fee calculations, split ratios, `k`-suppression filtering, or optimistic `"Payment Confirmed"` / `"Result Released"` transitions on the client.

### 8.2 Strict URL Hygiene (`NFR-004`)
- No clinical outcomes, matric numbers, NIN, emails, phone numbers, names, or auth tokens in URL paths or query parameters.
- Invite/reset tokens accepted via `#fragment` or immediate POST-to-HttpOnly-flow exchange; immediately stripped from browser history via `history.replaceState`.

### 8.3 Content Security Policy (CSP) & XSS Defences (`NFR-003`)
- Strict nonce-based `Content-Security-Policy` blocking inline untrusted scripts, `object-src 'none'`, `frame-ancestors 'none'` (anti-clickjacking), `base-uri 'self'`, and strict `connect-src` allowlist (API + Sentry only).
- **Zero `dangerouslySetInnerHTML`** for user/lab/institution strings; React auto-escaping enforced + lint rule ban.
- Additional headers: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera allowed only on check-in route if needed; geolocation/microphone denied).
- **Zero Browser Storage of Clinical Data:** Never persist screening results, tokens, PII, or clinical drafts inside `localStorage`, `sessionStorage`, IndexedDB, or Service Worker Cache Storage.

### 8.4 Full Tenant-Context Cache Purge (`FR-003`)
- Switching active workspace/tenant/lab calls the server `POST` context-switch endpoint, then immediately executes `queryClient.clear()`, resets in-memory form stores, clears filter state, and performs a clean route transition so zero stale records from the prior tenant ever flicker.

### 8.5 Persistent Non-Production Banner (`NFR-022`)
- When `NEXT_PUBLIC_APP_ENV !== 'production'` (or backend signals `synthetic_mode: true`), the root layout prepends a non-dismissible high-contrast banner (`#272968` text on `#FDE68A` surface) across **all 50 screens**:
  **`SYNTHETIC DEMO DATA — NOT REAL STUDENT RECORDS — NOT FOR CLINICAL USE`**
