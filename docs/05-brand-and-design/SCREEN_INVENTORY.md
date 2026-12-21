# Ally Care — Complete MVP Screen Inventory (50 Screens)

| Field | Value |
|---|---|
| **Document ID** | `DSN-006` |
| **Status** | `DRAFT — PENDING REVIEW` |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Product, UX & Design System Team |
| **Source References** | `SRC-001` (Sections 4, 7–10, 14–15), `SRC-002` |
| **Dependencies** | [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md), [`COMPONENT_LIBRARY.md`](COMPONENT_LIBRARY.md), [`RESPONSIVE_DESIGN.md`](RESPONSIVE_DESIGN.md), [`ACCESSIBILITY_GUIDELINES.md`](ACCESSIBILITY_GUIDELINES.md) |

---

## 1. Inventory Overview & Route Architecture

This document defines the complete **50-screen MVP inventory** spanning public/authentication pages and all **5 Ally Care workspaces**. Every route enforces **server-side tenancy, RBAC/ABAC permission checks, and state-transition validation** (`SRC-001` Rule #14).

| Prefix | Workspace / Area | Screen Count | Route Base | Shell |
|---|---|---:|---|---|
| `SCR-PUB-01..06` | Public & Authentication | `6` | `/`, `/auth/*`, `/legal/*` | Minimal Public / Split Dark Auth |
| `SCR-STU-01..10` | 1. Student Portal | `10` | `/student/*` | `AC-SHELL-STU` (Mobile Bottom Nav) |
| `SCR-LAB-01..09` | 2. Laboratory Portal | `9` | `/lab/*` | `AC-SHELL-WORK` (`#272968` Rail) |
| `SCR-UNI-01..08` | 3. University Dashboard | `8` | `/institution/*` | `AC-SHELL-UNI` (Executive Light + Tenant Bar) |
| `SCR-OPS-01..10` | 4. Ally Care Operations Console | `10` | `/ops/*` | `AC-SHELL-WORK` (`#272968` Full Tower) |
| `SCR-QA-01..07` | 5. Quality & Audit Workspace | `7` | `/qa/*` | `AC-SHELL-WORK` (Neutral Evidence Rail) |
| **Total** | **All Workspaces** | **`50`** | — | — |

```mermaid
flowchart TD
    Pub["Public & Auth (SCR-PUB-01..06)"]
    Pub -->|"Student Role"| Stu["Student Portal (SCR-STU-01..10)"]
    Pub -->|"Partner Lab / MLS Role"| Lab["Laboratory Portal (SCR-LAB-01..09)"]
    Pub -->|"Institution Admin / Health Role"| Uni["University Dashboard (SCR-UNI-01..08)"]
    Pub -->|"Internal Ally Care Ops Role"| Ops["Operations Console (SCR-OPS-01..10)"]
    Pub -->|"QA / Compliance / Auditor Role"| QA["Quality & Audit Workspace (SCR-QA-01..07)"]
```

*(Non-production environments prepend `AC-DEMO-BAR` displaying `SYNTHETIC DEMO DATA` across all 50 screens. Page `<title>` tags never embed sensitive clinical statuses.)*

---

## 2. Public & Authentication (`SCR-PUB-01..06` — 6 Screens)

### `SCR-PUB-01` — Platform Landing & Overview
- **Name:** Platform Landing & Coordination Overview
- **Route:** `/`
- **User Role:** Public / Unauthenticated visitor (prospective institution, student, lab partner)
- **Purpose:** Communicate Ally Care's healthcare coordination mission clearly without claiming lab ownership, diagnostic authority, or government endorsement.
- **Key Information:** Hero value prop (`Coordinated Campus Healthcare`), explicit `"What Ally Care Is / Is Not"` boundary section, 3-party workflow overview (Student, Institution, Independent Lab), privacy & confirmatory-testing principles, pilot enquiry CTA.
- **Primary Actions:** `Sign In` → `/auth/sign-in`, `Request Institutional Briefing` → `/partners/request`.
- **Secondary Actions:** View Privacy & Consent Explainer, jump to FAQ / Support, Lab Partner Info.
- **Components:** Public header, Hero banner block (vector ribbons + subtle grid), 3-column coordination cards, `AC-ALERT` boundary note, footer with legal links.
- **Permissions:** Public (read-only static/CMS content; zero PHI/live metrics without verified source).
- **Loading State:** Instant SSR/static shell; image placeholders reserve exact aspect ratio.
- **Empty State:** N/A (curated marketing/info page; FAQ fallback if CMS empty).
- **Error State:** Graceful fallback contact card if briefing form endpoint fails.
- **Mobile Behaviour:** Single-column hero (`26px` headline), stacked value cards, sticky-free hamburger nav menu (`44px` items).

### `SCR-PUB-02` — Sign In
- **Name:** Unified Workspace Sign In
- **Route:** `/auth/sign-in`
- **User Role:** All users (Student, Lab, University, Ops, QA)
- **Purpose:** Authenticate users securely and route them strictly to their server-authorised workspace.
- **Key Information:** Email / institutional ID input, password field (paste & password-manager enabled per WCAG 3.3.8), link to student activation, link to forgot password, coordination disclaimer, dark-surface motif panel on desktop.
- **Primary Actions:** `Sign In` (redirects to MFA or role-authorised dashboard).
- **Secondary Actions:** `Activate Student Account`, `Forgot Password?`, `Contact Support`.
- **Components:** Split auth layout (Panel 4 dark cross motif on `#272968` desktop), `AC-INPUT`, `AC-BTN`, `AC-ALERT`.
- **Permissions:** Public unauthenticated; rate-limited server-side against credential stuffing.
- **Loading State:** Submit button spinner `"Signing in…"`, inputs locked.
- **Empty State:** Blank clean form with clear field labels.
- **Error State:** Generic non-enumerating message (`"Email or password was not recognised"`), lockout countdown notice after threshold.
- **Mobile Behaviour:** Drops decorative dark split panel; centred full-width card on `#F4F7FB` canvas with solid indigo logo lockup.

### `SCR-PUB-03` — Student Account Activation & Eligibility Claim
- **Name:** Activate Student Invitation
- **Route:** `/auth/activate`
- **User Role:** Admitted/enrolled student invited by their institution
- **Purpose:** Let invited students verify identity/token, set a password, and link strictly to their own tenant record.
- **Key Information:** Institution name (resolved from signed token), masked student email/phone, one-time verification code input (`inputmode="numeric"`), password creation requirements, privacy notice link.
- **Primary Actions:** `Verify & Create Account`.
- **Secondary Actions:** `Resend Verification Code` (with cooldown timer), `Report Incorrect Details`.
- **Components:** `AC-STEPPER` (3 mini steps), `AC-INPUT`, password visibility toggle, `AC-ALERT`.
- **Permissions:** Valid signed one-time invite token required (server-verified; expired tokens rejected).
- **Loading State:** Inline spinner during token validation and code verification.
- **Empty State:** If accessed without `?token=`, show neutral form asking student to enter their invite code or contact institution desk.
- **Error State:** Expired/used token card with `"Request New Invite from Institution"` guidance.
- **Mobile Behaviour:** Single-column `16px` input font (no iOS zoom), `48px` primary CTA, paste-friendly OTP field.

### `SCR-PUB-04` — Multi-Factor Verification (MFA / OTP)
- **Name:** Two-Step Verification
- **Route:** `/auth/mfa`
- **User Role:** Lab, University, Ops, QA (mandatory) & Student (where policy-configured)
- **Purpose:** Enforce strong authentication before accessing clinical, financial, aggregate, or audit workspaces.
- **Key Information:** Active method (`Authenticator App` / `SMS/Email OTP`), masked destination, 6-digit code input (paste allowed), `"Wait X seconds to resend"`, recovery-code option.
- **Primary Actions:** `Verify & Continue`.
- **Secondary Actions:** `Use Recovery Code`, `Try Another Method`, `Sign Out`.
- **Components:** `AC-INPUT` (OTP numeric), `AC-BTN`, `AC-ALERT`, cooldown timer.
- **Permissions:** Valid pre-MFA session only; short expiry.
- **Loading State:** Disabled submit with `"Verifying…"`.
- **Empty State:** Ready-to-type OTP field with auto-focus (non-jarring).
- **Error State:** Clear inline error for invalid/expired code with remaining attempts notice; session reset on max failures.
- **Mobile Behaviour:** Full-width numeric keypad trigger, single-tap paste support.

### `SCR-PUB-05` — Password Reset Request & Completion
- **Name:** Reset Password
- **Route:** `/auth/reset-password`
- **User Role:** Any registered user
- **Purpose:** Enable safe self-service password recovery without revealing whether an account exists.
- **Key Information:** Email input (request step) OR new password + confirm password (token step), strong password guidance, security note.
- **Primary Actions:** `Send Reset Link` / `Update Password`.
- **Secondary Actions:** `Back to Sign In`.
- **Components:** `AC-INPUT`, `AC-BTN`, `AC-ALERT`.
- **Permissions:** Public (rate-limited); completion requires valid single-use reset token.
- **Loading State:** Button loading spinner.
- **Empty State:** Clean blank input.
- **Error State:** Always display non-enumerating success copy after email submit; invalid token shows clear retry prompt.
- **Mobile Behaviour:** Centred single-column form with `48px` button.

### `SCR-PUB-06` — Privacy Notice, Consent Principles & Institutional Enquiry
- **Name:** Legal Notices, Accessibility & Support Info
- **Route:** `/legal/:slug` *(e.g., `privacy`, `terms`, `clinical-boundaries`, `accessibility`, `support`)*
- **User Role:** Public / All authenticated users
- **Purpose:** Publish versioned privacy notice, NDPA rights info, clinical coordination boundaries, accessibility statement, and non-emergency support channels.
- **Key Information:** Effective date, version ID, `"DRAFT — PENDING LEGAL REVIEW"` badge pre-launch, plain-language summary + structured sections, table of contents.
- **Primary Actions:** `Download PDF Copy` (once approved), `Return to Sign In / Portal`.
- **Secondary Actions:** `Print Page`, jump-to-section anchors.
- **Components:** Public header, anchored sidebar TOC, readable prose container (`65ch` max width), `AC-ALERT`.
- **Permissions:** Public (read-only).
- **Loading State:** Text skeleton lines matching headings/paragraphs.
- **Empty State:** If slug not found, calm 404 card pointing to `/legal/privacy` and `/`.
- **Error State:** Retry button with static emergency/support contact fallback.
- **Mobile Behaviour:** Collapsible `"On this page"` accordion above prose; generous `16px` body spacing.

---

## 3. Workspace 1 — Student Portal (`SCR-STU-01..10` — 10 Screens)

### `SCR-STU-01` — Student Home / Screening Journey Overview
- **Name:** My Screening Home
- **Route:** `/student/home`
- **User Role:** Student (`own records only`)
- **Purpose:** Provide calm, immediate clarity on current screening stage, next required action, and upcoming booking without anxiety or clutter.
- **Key Information:** Greeting (first name only), institution & active programme name, `AC-SCREEN-STEP` lifecycle bar, single `"Next Step"` action card, upcoming appointment card (if booked), subtle coordination disclaimer.
- **Primary Actions:** Dynamic single CTA (`Review & Consent` / `Pay Screening Fee` / `Choose Appointment` / `View Pass` / `View Result`).
- **Secondary Actions:** `Support & FAQ`, `View Payment History`, `Notifications`.
- **Components:** `AC-SHELL-STU`, `AC-SCREEN-STEP`, `AC-BADGE`, `AC-BTN` (Touch `48px`).
- **Permissions:** Authenticated Student; scoped strictly to `student_id == auth.subject`.
- **Loading State:** Matching card skeleton blocks (`aria-busy="true"`).
- **Empty State:** `"No active screening programme right now"` with institution help desk contact.
- **Error State:** Calm retry card keeping navigation usable.
- **Mobile Behaviour:** Primary target (`360–412px`); single vertical stack, `5-tab` bottom bar (`Home`, `Book`, `Results`, `Payments`, `Help`).

### `SCR-STU-02` — Profile & Eligibility Summary
- **Name:** My Profile & Programme Eligibility
- **Route:** `/student/profile`
- **User Role:** Student
- **Purpose:** Let students verify their institutional identity, contact preferences, and programme eligibility before proceeding.
- **Key Information:** Full name, masked matric/admission ID, institution/faculty/cohort (read-only institutional record), editable phone/email (re-verification required), preferred notification channel (SMS/Email — no PHI in alerts), eligibility badge.
- **Primary Actions:** `Update Contact Details` / `Request Record Correction`.
- **Secondary Actions:** `Change Password`, `Manage MFA`, `Sign Out`.
- **Components:** `AC-INPUT`, `AC-BADGE`, `AC-MODAL` (correction request), `AC-ALERT`.
- **Permissions:** Student read-own; cannot edit institution-owned eligibility or cohort fields.
- **Loading State:** Profile field skeletons.
- **Empty State:** Displays guidance to contact institution registrar if cohort metadata missing.
- **Error State:** Inline field error on invalid phone/email format; retry on save failure.
- **Mobile Behaviour:** Stacked single-column cards; `tel` / `email` keyboards.

### `SCR-STU-03` — Screening Consent & Authorisation
- **Name:** Consent & Privacy Authorisation
- **Route:** `/student/consent`
- **User Role:** Student
- **Purpose:** Capture informed, plain-language, versioned consent/authorisation before payment or lab booking.
- **Key Information:** Plain-language bullets explaining independent partner lab role, presumptive positive meaning, confirmatory pathway rights, aggregate reporting privacy, policy version (`v[x.y]`), expandable full notice, separate unticked checkboxes.
- **Primary Actions:** `Confirm Consent & Continue` (records timestamp + policy version server-side).
- **Secondary Actions:** `Download Summary Copy`, `Ask a Question / Withdraw` (explains consequence calmly without threat).
- **Components:** `AC-CONSENT`, `AC-ALERT`, `AC-BTN`.
- **Permissions:** Student own record; state gate blocks `/student/pay` and `/student/schedule` until accepted (or authorised lawful basis verified).
- **Loading State:** Policy document skeleton.
- **Empty State:** If legal policy unpublished in environment, blocks acceptance with honest notice (`"Policy pending institutional approval"`).
- **Error State:** Preserves checkbox selections visually only in session; never records consent silently on network failure.
- **Mobile Behaviour:** Sticky bottom bar displaying `"Confirm Consent & Continue"` once checkboxes ticked; `16px` readable prose (`65ch`).

### `SCR-STU-04` — Payment Checkout & Status Verification
- **Name:** Fee Summary & Secure Payment
- **Route:** `/student/pay`
- **User Role:** Student
- **Purpose:** Present the institution/programme-configured fee clearly and hand off cleanly to the approved payment gateway with idempotent status checking.
- **Key Information:** Programme name, itemised fee breakdown (**configured per programme — never hardcoded `₦30,000`**), currency `NGN (₦)`, `"Outcome-independent fee"` assurance note, gateway redirect/checkout info, payment reference (`--font-mono`).
- **Primary Actions:** `Proceed to Secure Payment` (idempotent POST + redirect) / `Check Payment Status`.
- **Secondary Actions:** `Back to Overview`, `View Receipt` (once confirmed), `Report Payment Issue`.
- **Components:** `AC-LEDGER` (summary mode), `AC-BADGE`, `AC-ALERT`, `AC-BTN` (double-click locked).
- **Permissions:** Student own invoice; server creates/verifies payment webhook — **never** trusts browser callback URL alone!
- **Loading State:** `"Verifying payment with provider… Please do not refresh or pay again."`
- **Empty State:** `"No payment due"` card if programme is institution-funded/waived.
- **Error State:** Honest failed/pending-confirmation card explaining zero double-charge protection + `"Re-verify Status"` + reference code.
- **Mobile Behaviour:** Full-width fee breakdown card + `48px` sticky bottom pay CTA.

### `SCR-STU-05` — Payment History & Receipts
- **Name:** My Payments & Receipts
- **Route:** `/student/payments`
- **User Role:** Student
- **Purpose:** Give students transparent records of payments, pending attempts, refunds, and printable receipts.
- **Key Information:** Date (`WAT`), programme, transaction ref (`--font-mono`), amount `NGN (₦)` (`tabular-nums`), status badge (`Confirmed`, `Pending`, `Refunded`, `Failed`), payment channel.
- **Primary Actions:** `Download PDF Receipt` / `Print Receipt`.
- **Secondary Actions:** `Retry Failed Verification`, `Open Billing Support Request`.
- **Components:** `AC-LEDGER` (student variant), `AC-BADGE`, print layout stylesheet.
- **Permissions:** Student read-own payments only.
- **Loading State:** 3 receipt card skeletons.
- **Empty State:** `"No payment records yet"` + link to home/active programme.
- **Error State:** Retry banner without hiding previously cached metadata.
- **Mobile Behaviour:** Stacked receipt cards (amount + status + date + `"Receipt"` button).

### `SCR-STU-06` — Partner Lab Selection & Appointment Booking
- **Name:** Book Screening Appointment
- **Route:** `/student/schedule`
- **User Role:** Student
- **Purpose:** Let eligible, consented, fee-cleared students pick an approved independent partner laboratory slot and receive a check-in pass.
- **Key Information:** Partner lab name & verified campus/nearby address, operating hours (`WAT`), slot date & time pills with remaining capacity indicator, pre-visit neutral preparation instructions, booking pass QR/reference code (post-booking).
- **Primary Actions:** `Confirm Slot` / `Download or Print Pass` / `Reschedule`.
- **Secondary Actions:** `Cancel Booking` (within policy window), `Get Directions Info`.
- **Components:** `AC-SELECT` (lab picker), slot radio grid, `AC-SCREEN-STEP`, `AC-MODAL` (confirm reschedule/cancel), printable pass card.
- **Permissions:** Server checks eligibility + consent + payment/waiver state before holding slot atomically (prevents double-booking).
- **Loading State:** Slot grid skeleton.
- **Empty State:** `"No slots available for this week"` + `"Notify me / Check next week"` + support link.
- **Error State:** If slot fills mid-selection: `"That time was just taken — please pick another slot"` without losing lab filter.
- **Mobile Behaviour:** Horizontal scrollable date strip (`≥44px` chips) + 2-column time pills; QR pass fits cleanly on screen brightness.

### `SCR-STU-07` — My Screening Results & History
- **Name:** My Screening Results
- **Route:** `/student/results`
- **User Role:** Student
- **Purpose:** Deliver lab-released results privately, calmly, and accurately — highlighting presumptive-positive caveats and preserving amendment history notes.
- **Key Information:** Result status (`Pending`, `Negative`, **`Presumptive Positive — Preliminary Screen Only`**, `Confirmatory Ordered/Released`), **releasing partner lab name**, timestamp (`WAT`), plain-language meaning, history badge if result was corrected (`v2 Corrected — view summary`), next-step support links.
- **Primary Actions:** `View Confirmatory Testing Steps` (if presumptive positive) / `Download Lab Result Summary` (where enabled by policy).
- **Secondary Actions:** `Request Explanation / Appeal`, `Contact Student Support`.
- **Components:** `AC-PRESUMP-CARD` (if presumptive positive), `AC-BADGE`, `AC-RESULT-DIFF` (simplified student history view), `AC-ALERT`.
- **Permissions:** Student read-own released results only; **unreleased lab drafts are strictly invisible**.
- **Loading State:** Calm neutral card skeleton (never flashes fake status colour!).
- **Empty State:** `"No released results yet"` showing current stage from `AC-SCREEN-STEP`.
- **Error State:** Clear retry card; never displays stale result as current without timestamp.
- **Mobile Behaviour:** Single-column dignified layout; supportive callout stacks cleanly above `48px` action buttons.

### `SCR-STU-08` — Confirmatory Testing Pathway & Tracking
- **Name:** Confirmatory Testing (GC-MS / LC-MS/MS)
- **Route:** `/student/confirmatory`
- **User Role:** Student (eligible via lab-released presumptive positive)
- **Purpose:** Guide students calmly through independent confirmatory testing options, chain-of-custody ref, counselling contact, and status tracking.
- **Key Information:** Why confirmatory testing matters (plain language), authorised partner labs offering GC-MS / LC-MS/MS, chain-of-custody ref (`--font-mono`), fee/coverage info (configured per policy), milestone tracker, campus counselling contact card.
- **Primary Actions:** `Select Confirmatory Lab & Slot` / `Confirm Confirmatory Request`.
- **Secondary Actions:** `Speak with Confidential Support`, `Read FAQ on Cross-Reactivity`.
- **Components:** `AC-CONFIRM-PATH`, `AC-SCREEN-STEP`, `AC-ALERT`, slot picker.
- **Permissions:** Student own record; unlocked only when an authorised presumptive-positive record exists.
- **Loading State:** Pathway step skeletons.
- **Empty State:** `"No confirmatory testing is currently required for your records."`
- **Error State:** Retry card with direct helpline contact.
- **Mobile Behaviour:** Vertical step-by-step cards; click-to-call/email support buttons (`48px`).

### `SCR-STU-09` — Support, Appeals & Dispute Request
- **Name:** Support, Disputes & Appeals
- **Route:** `/student/support`
- **User Role:** Student
- **Purpose:** Provide an accessible, non-intimidating channel for technical help, billing issues, booking errors, privacy questions, and formal result appeals.
- **Key Information:** FAQ accordions, open ticket list with status & ticket ID (`--font-mono`), new request category selector (`Technical`, `Payment`, `Booking`, `Privacy/Record`, `Result Appeal`), expected SLA response notice.
- **Primary Actions:** `Submit Support / Appeal Request`.
- **Secondary Actions:** `Reply to Existing Thread`, view privacy rights notice.
- **Components:** Accordion FAQ, `AC-INPUT`, `AC-SELECT`, `AC-BADGE`, thread drawer/card.
- **Permissions:** Student own tickets only; server enforces category routing (appeals route to Lab/QA remit).
- **Loading State:** Ticket list skeletons.
- **Empty State:** `"No open requests — browse FAQs or submit a question below."`
- **Error State:** Draft preserved in session memory; clear retry prompt.
- **Mobile Behaviour:** Stacked FAQ + single-column request form; safe-area bottom spacing.

### `SCR-STU-10` — Notifications & Activity Log (Privacy-Safe)
- **Name:** Notifications
- **Route:** `/student/notifications`
- **User Role:** Student
- **Purpose:** Display appointment reminders, payment confirmations, and neutral result-update alerts without exposing sensitive clinical results inside previews.
- **Key Information:** Notification title (`"Your screening status has been updated"` — **never** `"You tested positive"`), timestamp (`WAT`), read/unread marker, deep link to relevant screen.
- **Primary Actions:** `Open Related Item` / `Mark All as Read`.
- **Secondary Actions:** `Update Notification Preferences` → `/student/profile`.
- **Components:** List cards, `AC-BADGE` (unread dot + text), filter tabs (`All`, `Unread`).
- **Permissions:** Student own notifications only.
- **Loading State:** 5 list-row skeletons.
- **Empty State:** `"You're all caught up"` neutral empty card.
- **Error State:** Inline retry banner.
- **Mobile Behaviour:** Compact full-width tappable rows (`≥56px` height) with subtle divider.

---

## 4. Workspace 2 — Laboratory Portal (`SCR-LAB-01..09` — 9 Screens)

### `SCR-LAB-01` — Laboratory Workbench Overview
- **Name:** Lab Today & Queue Summary
- **Route:** `/lab/dashboard`
- **User Role:** Partner Lab Staff / Authorised MLS Professional
- **Purpose:** Give partner labs an immediate snapshot of today's appointments, specimens in progress, items awaiting MLS validation, SLA warnings, and exceptions.
- **Key Information:** Active partner lab name & verification status pill, KPI queue strip (`Scheduled Today`, `Awaiting Intake`, `In Testing`, `Pending MLS Release`, `Exceptions`), `last_updated_at` timestamp, upcoming time-slot load breakdown.
- **Primary Actions:** `Open Check-In` / `Review Pending Validation Queue`.
- **Secondary Actions:** `Manual Refresh`, filter by assigned institution/programme.
- **Components:** `AC-SHELL-WORK`, KPI strip (`tabular-nums`), `AC-BADGE`, `AC-TABLE` (compact top-10 preview).
- **Permissions:** Partner lab scoped; shows **only** assigned institution/programme work.
- **Loading State:** Compact KPI + table-row skeletons.
- **Empty State:** `"No appointments scheduled for today"` with next-date shortcut.
- **Error State:** Stale-data banner with retry button; never drops in-flight work.
- **Mobile Behaviour:** Tablet-friendly 2-column KPIs; single-column quick-action cards on `<768px`.

### `SCR-LAB-02` — Student Check-In & Specimen Intake
- **Name:** Check-In & Specimen Intake
- **Route:** `/lab/intake`
- **User Role:** Partner Lab Reception / Phlebotomy / Intake Staff *(independent lab personnel — NOT Ally Care)*
- **Purpose:** Verify student booking pass, record arrival timestamp, link partner-assigned specimen barcode/ID, and confirm chain-of-custody intake notes.
- **Key Information:** Lookup field (booking code / QR scan fallback), verified student identity match fields (name + programme + slot window only), specimen ID input (`--font-mono`), intake checklist (container seal intact, ID verified, collection time `WAT`).
- **Primary Actions:** `Confirm Intake & Log Specimen ID`.
- **Secondary Actions:** `Flag No-Show` / `Mark Specimen Rejected (with mandatory reason)`.
- **Components:** Search/scanner bar, compact checklist card, `AC-INPUT`, `AC-MODAL` (rejection reason).
- **Permissions:** Assigned lab intake role; **cannot** validate or release clinical results.
- **Loading State:** Lookup spinner on search; submit button locked.
- **Empty State:** `"Enter a booking code or select a scheduled arrival from today's list."`
- **Error State:** Duplicate specimen ID conflict error; wrong-lab/expired pass rejection message.
- **Mobile Behaviour:** Optimised for `768px–1024px` reception tablet; large scan/lookup input + `48px` confirm button.

### `SCR-LAB-03` — Specimen & Testing Queue
- **Name:** Active Specimen Queue
- **Route:** `/lab/queue`
- **User Role:** Partner Lab Tech / MLS
- **Purpose:** High-density tabular worklist tracking every specimen from intake through preliminary assay, confirmatory referral, validation, and release.
- **Key Information:** Tabbed stages (`All`, `Intake Logged`, `In Testing`, `Pending MLS Release`, `Confirmatory`, `Released`, `Rejected/Exceptions`), columns: Specimen ID (`--font-mono`), Programme, Service Type, Received (`WAT`), SLA Age, Status, Assigned Tech.
- **Primary Actions:** `Open Case` → `/lab/specimens/:id` / `Log Test Status`.
- **Secondary Actions:** Filter by institution/programme/date/status, search specimen ID, server-side pagination.
- **Components:** `AC-TABLE` (compact `36–40px`), filter bar, `AC-BADGE`, SLA caution chips.
- **Permissions:** Assigned lab work only; no cross-lab visibility.
- **Loading State:** Table row skeletons preserving column headers.
- **Empty State:** Filtered empty state with `Reset Filters` button.
- **Error State:** Retry bar preserving current filters and scroll offset.
- **Mobile Behaviour:** Framed horizontal scroll with sticky Specimen ID column (`md`); toggleable compact card stack (`xs–sm`).

### `SCR-LAB-04` — Specimen Case Detail & Chain of Custody
- **Name:** Specimen Detail
- **Route:** `/lab/specimens/:id`
- **User Role:** Partner Lab Staff / MLS
- **Purpose:** Single source of truth for one specimen's intake record, chain-of-custody events, preliminary assay entry, confirmatory links, and immutable audit trail.
- **Key Information:** Specimen ID (`--font-mono`), programme/institution tenant label, `AC-SCREEN-STEP`, intake timestamp & seal check, assay metadata, linked confirmatory specimen ID (if any), chronological custody events.
- **Primary Actions:** `Record Assay Finding` / `Submit for MLS Validation` / `Route to Confirmatory`.
- **Secondary Actions:** `Reject Specimen (Invalid)`, `Add Lab-Internal Note` (marked non-student-visible), `Print Barcode Label`.
- **Components:** `AC-SCREEN-STEP`, `AC-AUDIT-LINE`, `AC-BADGE`, `AC-PRESUMP-CARD` (lab preview if presumptive), `AC-BTN`.
- **Permissions:** Assigned lab only; state transitions enforced server-side (e.g., cannot jump straight to `Released` without MLS gate).
- **Loading State:** Two-column detail skeleton.
- **Empty State:** Missing/unauthorised ID renders calm `404 / Not Assigned to Your Lab` card.
- **Error State:** Conflict/stale-version banner (`"Another staff member updated this record — reload to review"`).
- **Mobile Behaviour:** Stacked sections with sticky bottom contextual action button on tablet/phone.

### `SCR-LAB-05` — Batch Processing & Preliminary Assay Entry
- **Name:** Assay Entry & Batch View
- **Route:** `/lab/entry`
- **User Role:** Partner Lab Scientist / Technician
- **Purpose:** Allow accurate, structured entry of preliminary immunoassay outputs (Negative / Presumptive Positive / Invalid) with kit/lot metadata — **never** bulk-releasing without individual MLS review.
- **Key Information:** Assay panel name, kit lot/expiry ref, run timestamp (`WAT`), per-specimen finding dropdown (`Negative`, `Presumptive Positive — Preliminary`, `Invalid/Repeat Required`), QC pass checkbox, optional instrument reference.
- **Primary Actions:** `Save Draft Finding` / `Queue for MLS Validation`.
- **Secondary Actions:** `Mark Repeat Assay`, `Clear Filter`.
- **Components:** `AC-TABLE` (editable draft cells), `AC-SELECT`, `AC-ALERT` (reminds `"Presumptive positive ≠ definitive diagnosis"`).
- **Permissions:** Lab staff role; **cannot** final-release results directly unless holding MLS authorisation.
- **Loading State:** Preserves form structure with row skeletons.
- **Empty State:** `"No specimens awaiting assay entry."`
- **Error State:** Field-level validation + unsaved-changes guard before navigating away.
- **Mobile Behaviour:** Framed desktop-first table; warns gracefully if viewport `<768px` (`"Best used on tablet or desktop for accurate entry"`).

### `SCR-LAB-06` — MLS Validation & Result Release Gate
- **Name:** Validation & Release Workbench
- **Route:** `/lab/release`
- **User Role:** **Authorised MLS Professional ONLY** (`credential-gated`)
- **Purpose:** Enforce deliberate, individual professional validation and release of laboratory results with credential attribution and non-repudiable audit trail.
- **Key Information:** Pending release queue (zero bulk-release shortcut!), specimen ID, assay classification (`Preliminary Immunoassay` vs `Confirmatory GC-MS / LC-MS/MS`), QC status, finding label, releasing MLS licence/credential ref, exact wording preview student will see.
- **Primary Actions:** `Review & Release Result` (opens **`AC-MLS-GATE`** two-step confirmation modal).
- **Secondary Actions:** `Return to Lab Tech for Re-Check`, `Escalate to Confirmatory`.
- **Components:** `AC-TABLE`, **`AC-MLS-GATE`**, `AC-PRESUMP-CARD` (student-facing preview), `AC-BADGE`.
- **Permissions:** Strictly credentialed `LAB_MLS_VALIDATOR` role; server verifies active credential & partner lab scope.
- **Loading State:** Queue skeleton; release button locked during atomic commit.
- **Empty State:** `"All validated results have been released."`
- **Error State:** Release failure rolls back cleanly, never sends partial student notification.
- **Mobile Behaviour:** Desktop/tablet primary; modal stacks cleanly vertically if accessed on smaller display.

### `SCR-LAB-07` — Confirmatory Testing Referrals & GC-MS / LC-MS/MS Entry
- **Name:** Confirmatory Pathway Queue
- **Route:** `/lab/confirmatory`
- **User Role:** Partner Lab Confirmatory Staff / MLS
- **Purpose:** Coordinate confirmatory testing orders, secondary specimen custody, and definitive GC-MS / LC-MS/MS result uploads linked directly to originating preliminary screens.
- **Key Information:** Parent preliminary Specimen ID (`--font-mono`), confirmatory Specimen ID, referral status (`Requested`, `Scheduled`, `Received`, `In Analysis`, `Validated`, `Released`), confirmatory method selector (`GC-MS`, `LC-MS/MS`, `Other Approved`), attachment slot for signed lab report PDF (metadata + checksum).
- **Primary Actions:** `Accept Confirmatory Referral` / `Upload & Queue Confirmatory Result`.
- **Secondary Actions:** `Request Missing Custody Info`, `View Original Preliminary Record`.
- **Components:** `AC-CONFIRM-PATH`, `AC-TABLE`, `AC-MLS-GATE` (for release), file upload dropzone (click/keyboard accessible).
- **Permissions:** Lab must hold verified confirmatory capability flag in Provider Network module.
- **Loading State:** Table & drawer skeletons.
- **Empty State:** `"No active confirmatory referrals."`
- **Error State:** File-type/size validation (PDF only, clean scan message); checksum mismatch alert.
- **Mobile Behaviour:** Responsive card queue for quick status lookup; PDF upload usable via standard file picker.

### `SCR-LAB-08` — Result Amendments & Correction History
- **Name:** Result Corrections & Audit Log
- **Route:** `/lab/corrections`
- **User Role:** Authorised MLS Validator / Lab Quality Lead
- **Purpose:** Process legitimate post-release corrections while **permanently preserving the original released version, reason, timestamp, and authorising MLS**.
- **Key Information:** Search released Specimen ID, existing version history (`v1 Original`), side-by-side **`AC-RESULT-DIFF`**, mandatory correction category + narrative reason, re-validation MLS credential check, student notification preview.
- **Primary Actions:** `Submit Corrected Version (v[n+1])` (requires `AC-MLS-GATE`).
- **Secondary Actions:** `View Historical Versions`, `Export Correction Record`.
- **Components:** `AC-RESULT-DIFF`, `AC-INPUT`, `AC-SELECT`, `AC-MLS-GATE`, `AC-ALERT`.
- **Permissions:** Strictly `LAB_MLS_VALIDATOR` / `LAB_QA_LEAD`; original rows are database-immutable (append-only).
- **Loading State:** History diff skeleton.
- **Empty State:** `"No result corrections recorded for this lab."`
- **Error State:** Blocks submission if reason blank or unchanged from prior version.
- **Mobile Behaviour:** Diff stacks vertically (`Previous` above `Corrected`) below `1024px`.

### `SCR-LAB-09` — Lab Capacity, Slots, Staff & Settlement Summary
- **Name:** Lab Profile, Capacity & Settlements
- **Route:** `/lab/settings`
- **User Role:** Partner Lab Manager / Admin
- **Purpose:** Manage slot schedules, campus check-in capacity, credentialed staff directory (with MLS licence expiry tracking), and read-only fee settlement ledger (**outcome-independent**).
- **Key Information:** Tabbed view (`Schedule & Capacity`, `Team & Credentials`, `Settlement Statements`, `Lab Verification Profile`), slot blockouts, MLS credential expiry alerts, NGN settlement totals (`tabular-nums`, gross/service/net — zero tie to positive/negative outcomes).
- **Primary Actions:** `Publish Slot Availability` / `Invite Lab Staff` / `Download Statement PDF`.
- **Secondary Actions:** `Request Capacity Change`, `Update Operating Hours`.
- **Components:** Tabs, slot matrix editor, `AC-LEDGER`, `AC-BADGE` (verification expiry).
- **Permissions:** `LAB_ADMIN` only; cannot self-approve own MLSCN verification badge (Ops/QA verifies).
- **Loading State:** Active tab skeleton.
- **Empty State:** Guided prompt to add initial weekly operating slots.
- **Error State:** Warns if closing a slot that already has confirmed student bookings (requires reschedule flow).
- **Mobile Behaviour:** Scrollable tab bar + stacked single-column settings cards.

---

## 5. Workspace 3 — University Dashboard (`SCR-UNI-01..08` — 8 Screens)

### `SCR-UNI-01` — Institutional Executive Overview (Aggregate Default)
- **Name:** Executive Overview
- **Route:** `/institution/dashboard`
- **User Role:** Institution Admin / Programme Lead / Executive Viewer
- **Purpose:** Deliver calm, privacy-preserving aggregate programme progress, throughput, and completion visibility — **never** exposing student identities by default.
- **Key Information:** Tenant name + `"Aggregate View — Default"` banner, programme/academic session selector, KPI row with explicit denominators (`Eligible`, `Consented`, `Paid/Cleared`, `Completed`, `Pending`), 2-column `AC-CHART-CARD` throughput & funnel charts, **`AC-SUPPRESS`** notice, `last_updated_at` (`WAT`).
- **Primary Actions:** `Filter by Programme / Term` / `Export Aggregate Summary PDF`.
- **Secondary Actions:** `View Cohort Breakdown`, `Review Exceptions Queue`, `View Data Table` (chart a11y toggle).
- **Components:** `AC-SHELL-UNI`, `AC-CHART-CARD`, `AC-SUPPRESS`, KPI cards (`tabular-nums`), `AC-BADGE`.
- **Permissions:** Tenant-scoped strictly to own `institution_id`; aggregate API only (zero PII in payload!).
- **Loading State:** Executive KPI + chart frame skeletons.
- **Empty State:** `"No active programme metrics yet"` with setup checklist link.
- **Error State:** Stale-data strip with timestamp + retry.
- **Mobile Behaviour:** KPIs stack 2-up (`sm`) / 1-up (`xs`); charts stack cleanly with horizontal scroll table toggle.

### `SCR-UNI-02` — Programme Management & Milestones
- **Name:** Programmes & Cohorts
- **Route:** `/institution/programmes`
- **User Role:** Institution Programme Lead / Admin
- **Purpose:** Monitor and configure approved institutional screening programmes (drug screening at launch; extensible to wellness/infectious/occupational programmes), windows, consent policy version, and milestones.
- **Key Information:** Programme name, category, academic session, status (`Draft`, `Pending Approval`, `Active`, `Closed`), milestone timeline, assigned partner lab(s), configured fee mode (student-paid / institution-sponsored / hybrid — **no hardcoded defaults**).
- **Primary Actions:** `View Programme Details` / `Submit Programme Draft for Review`.
- **Secondary Actions:** `View Associated Cohorts`, `Download Policy Summary`.
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-STEPPER`, milestone cards.
- **Permissions:** Institution admin/lead read & draft; live activation requires documented governance sign-off.
- **Loading State:** Card/table skeletons.
- **Empty State:** `"No programmes configured yet — contact Ally Care onboarding to launch your approved cycle."`
- **Error State:** Retry card with support link.
- **Mobile Behaviour:** Stacked programme summary cards (`name`, `status`, `window`, `completion %`).

### `SCR-UNI-03` — Cohort Eligibility & Roster Onboarding
- **Name:** Student Cohort Eligibility
- **Route:** `/institution/cohorts`
- **User Role:** Institution Admin / Registrar Support
- **Purpose:** Manage aggregate cohort import batches, invitation delivery health, and student eligibility counts without exposing clinical results.
- **Key Information:** Batch upload history (CSV template download), row validation summary (`Valid`, `Duplicate`, `Invalid Email/Phone`), invite send/activation funnel counts (**aggregate status only**), `AC-SUPPRESS` indicator where small faculties `<k`.
- **Primary Actions:** `Upload Eligibility CSV` (preview + dry-run validation before commit) / `Send Pending Invites`.
- **Secondary Actions:** `Download Error Report CSV`, `Download Sample Template`.
- **Components:** Upload dropzone (keyboard/click), dry-run validation table, `AC-BADGE`, `AC-SUPPRESS`.
- **Permissions:** Strictly `UNI_ADMIN` / `UNI_REGISTRAR`; **zero access to screening results** on this screen.
- **Loading State:** Upload validation progress bar (`"Checking rows…"`).
- **Empty State:** Clean first-run card with downloadable CSV template & column rules.
- **Error State:** Per-row error list highlighting missing IDs/invalid emails without importing partial corrupt batches.
- **Mobile Behaviour:** Summary status viewable on phone; CSV bulk upload notes `"Best completed on desktop"`.

### `SCR-UNI-04` — Aggregate Reports & Suppression Analytics
- **Name:** Aggregate Reports
- **Route:** `/institution/reports`
- **User Role:** Institution Executive / Programme Lead / Health Lead
- **Purpose:** Provide time-bounded, denominator-labelled aggregate reporting across completion rates, scheduling utilisation, confirmatory uptake, and SLA performance — enforcing `k`-suppression uniformly.
- **Key Information:** Filter bar (Programme, Academic Session, Date Range, Faculty/Level where `≥k`), bar/line `AC-CHART-CARD` panels, `<k` hatched suppressed segments + explanation, **`last_updated_at`**, explicit non-punitive disclaimer (`"Not for automated disciplinary action"`).
- **Primary Actions:** `Generate & Download Aggregate Report (PDF / CSV)`.
- **Secondary Actions:** `Toggle Accessible Data Table`, `Save Filter Preset`.
- **Components:** `AC-CHART-CARD`, `AC-SUPPRESS`, `AC-TABLE` (aggregate rows only), filter bar.
- **Permissions:** Tenant-scoped aggregate endpoint; server enforces `k`-suppression even on CSV exports (**prevents differencing attacks**!).
- **Loading State:** Chart skeletons preserving axis labels.
- **Empty State:** `"Insufficient cohort size or no completed screenings in selected window."`
- **Error State:** Clear message if filter combo triggers suppression threshold or timeout.
- **Mobile Behaviour:** Filters collapse into `"Filters"` drawer; stacked charts + scrollable data tables.

### `SCR-UNI-05` — Programme Financial Summary & Settlement View
- **Name:** Finance & Fee Oversight
- **Route:** `/institution/finance`
- **User Role:** Institution Bursary / Finance Viewer / Admin
- **Purpose:** Show transparent programme fee collections, institution-sponsored invoice status, refunds, waivers, and configured settlement splits (**outcome-independent**).
- **Key Information:** Total collected/invoiced (`NGN ₦`, `tabular-nums`), waived/sponsored count, refunds/disputes count, configurable split agreement summary (no hardcoded `30/70`), payout batch references, reconciliation status pill.
- **Primary Actions:** `Download Reconciliation Statement (CSV / PDF)`.
- **Secondary Actions:** `Open Billing Query`.
- **Components:** `AC-LEDGER`, KPI cards, `AC-BADGE`, `AC-ALERT` (`"All fees are strictly independent of screening outcomes"`).
- **Permissions:** Strictly `UNI_FINANCE` / `UNI_ADMIN`; **zero student clinical results visible**.
- **Loading State:** KPI + ledger skeletons.
- **Empty State:** `"No financial transactions recorded for this programme period."`
- **Error State:** Stale-ledger banner with retry; never hides variance flags.
- **Mobile Behaviour:** Stacked KPIs + framed scrollable ledger table.

### `SCR-UNI-06` — Authorised Student-Level Lookup (Purpose-Gated!)
- **Name:** Authorised Student Support Lookup
- **Route:** `/institution/student-access`
- **User Role:** **Expressly Authorised Institutional Medical / Counselling / Welfare Role ONLY** *(blocked for standard admins!)*
- **Purpose:** Enforce non-negotiable Rule #10: student-level viewing requires explicit role, **documented lawful purpose**, time-bounded session, and **immutable audit entry** — supporting welfare, NOT automatic punishment.
- **Key Information:** **`AC-PURPOSE-GATE`** gate screen shown *before* any search executes; audit warning banner; minimum-necessary student fields once authorised (contact, stage, confirmatory/counselling support status; non-diagnostic framing via `AC-PRESUMP-CARD` where role permits).
- **Primary Actions:** `Log Purpose & Request View` → `Open Support Record`.
- **Secondary Actions:** `Record Counselling / Support Referral Note`, `Close Session & Clear Screen`.
- **Components:** **`AC-PURPOSE-GATE`**, `AC-PRESUMP-CARD`, `AC-ALERT` (zero automatic sanction reminder), `AC-AUDIT-LINE` (own access history).
- **Permissions:** Explicit `UNI_STUDENT_CLINICAL_SUPPORT` role + MFA + server-logged purpose ID; **standard `UNI_ADMIN` sees Access Denied / policy guidance**.
- **Loading State:** Purpose verification spinner.
- **Empty State:** Neutral gate screen (`"Enter documented purpose to begin a logged lookup"`).
- **Error State:** Access-denied card logging failed attempt; zero hint whether searched student exists or status.
- **Mobile Behaviour:** Clean vertical gate form; auto-clears sensitive panel on app backgrounding where supported.

### `SCR-UNI-07` — Operational Communications & Announcements
- **Name:** Programme Communications
- **Route:** `/institution/communications`
- **User Role:** Institution Programme Lead / Admin
- **Purpose:** Draft and trigger approved, **non-stigmatising, zero-PHI** cohort reminders (e.g., onboarding launch, booking window closing) using vetted templates.
- **Key Information:** Approved template gallery, audience selector (aggregate segment counts — e.g., `"Invited but not booked"`, respecting suppression view), channel mix (Email/SMS), delivery summary (`Sent`, `Delivered`, `Failed`), scheduled send timestamp (`WAT`).
- **Primary Actions:** `Preview & Queue Approved Notice`.
- **Secondary Actions:** `View Delivery Log`, `Request New Template Review`.
- **Components:** Template cards, `AC-MODAL` (confirm send with recipient count), `AC-TABLE`, `AC-BADGE`.
- **Permissions:** `UNI_ADMIN` / `UNI_COMMS`; server blocks result-based audience targeting (cannot target `"Presumptive Positive"` cohort for general admin blasts!).
- **Loading State:** Template/log skeletons.
- **Empty State:** `"No announcements sent yet."`
- **Error State:** Failed-batch summary with retry option.
- **Mobile Behaviour:** Preview renders exact mobile SMS/email bubble width.

### `SCR-UNI-08` — Institution Settings, Users & Governance Docs
- **Name:** Institution Users & Settings
- **Route:** `/institution/settings`
- **User Role:** Institution Admin
- **Purpose:** Manage institutional users, strict role assignments (distinguishing aggregate admins vs bursary vs authorised welfare support), tenant logo/branding (verified upload only), and approved governance documents.
- **Key Information:** Tabs (`Staff & Roles`, `Approved Branding`, `Governance & Consent Policies`, `Audit Summary of Role Changes`), MFA status badges, institution logo upload rules, DPA/MOU status indicator.
- **Primary Actions:** `Invite Institutional User` / `Update Role` (MFA-protected).
- **Secondary Actions:** `Revoke Access`, `Download Signed Policy Pack`.
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-MODAL` (role change warning), `AC-ALERT`.
- **Permissions:** `UNI_ADMIN`; elevating anyone to `UNI_STUDENT_CLINICAL_SUPPORT` requires secondary institutional/QA approval workflow.
- **Loading State:** Tab skeleton.
- **Empty State:** Shows initial admin account with `"Invite Team Members"` button.
- **Error State:** Clear inline warning if attempting to remove last active admin.
- **Mobile Behaviour:** Stacked user cards + scrollable tab header.

---

## 6. Workspace 4 — Ally Care Operations Console (`SCR-OPS-01..10` — 10 Screens)

### `SCR-OPS-01` — Operations Control Tower
- **Name:** Global Operations Overview
- **Route:** `/ops/dashboard`
- **User Role:** Internal Ally Care Operations / Support Lead
- **Purpose:** Multi-tenant operational health tower tracking live onboarding status, lab SLA queues, payment gateway health, webhook backlogs, and open incidents — **with zero blanket clinical results**.
- **Key Information:** Active tenants count, active programmes, SLA warnings (`>target turnaround`), webhook failure count, open support/reconciliation tickets, `AC-CHART-CARD` operational volume (non-clinical!), system health strip, `last_updated_at` (`WAT`).
- **Primary Actions:** `Triage Priority Exceptions` / `Switch Tenant Context`.
- **Secondary Actions:** `Manual Refresh`, jump to Webhooks / Reconciliation / Incidents.
- **Components:** `AC-SHELL-WORK`, `AC-TENANT-BAR`, KPI cards, `AC-CHART-CARD`, incident list table.
- **Permissions:** Internal `OPS_*` roles; **clinical result fields stripped server-side from ops payloads**.
- **Loading State:** Control-tower skeleton grid.
- **Empty State:** `"All queues clear — no active exceptions."`
- **Error State:** Partial degradation banner isolating failing subsystem widget (e.g., gateway metric unavailable).
- **Mobile Behaviour:** Stacked alert list first; compact drawer navigation.

### `SCR-OPS-02` — Tenant & Institution Onboarding
- **Name:** Institutions & Tenants
- **Route:** `/ops/tenants`
- **User Role:** Ally Care Onboarding / Ops Admin
- **Purpose:** Provision, verify, configure, and suspend tertiary institution tenants while keeping strict multi-tenant data isolation.
- **Key Information:** Institution name, type (`University`, `Polytechnic`, `College of Education`), legal/DPA sign-off gate status, status (`Onboarding`, `Pilot Active`, `Active`, `Suspended`), active programmes count, admin contacts, `k`-suppression parameter.
- **Primary Actions:** `Create Tenant (Wizard)` / `Open Tenant Config`.
- **Secondary Actions:** `Verify Governance Gate Checklist`, `Suspend Tenant` (step-up confirmation).
- **Components:** `AC-TABLE`, `AC-STEPPER` (provisioning wizard), `AC-BADGE`, `AC-MODAL`.
- **Permissions:** `OPS_ADMIN` / `OPS_ONBOARDING`; **live-data flag blocked until Legal/Clinical/DPA checklist complete**.
- **Loading State:** Table row skeletons.
- **Empty State:** `"No institution tenants provisioned yet."`
- **Error State:** Validation guard preventing duplicate slug/domain or incomplete compliance gates.
- **Mobile Behaviour:** Tenant summary cards on mobile; wizard single-column steps.

### `SCR-OPS-03` — Partner Laboratory Network Management
- **Name:** Partner Laboratories
- **Route:** `/ops/labs`
- **User Role:** Ally Care Provider Network Ops / Compliance Liaison
- **Purpose:** Manage onboarding, verification status, MLSCN licence document references/expiry dates, confirmatory capabilities (`GC-MS / LC-MS/MS`), and service-area assignments of independent partner labs.
- **Key Information:** Lab legal name, MLSCN verification reference & expiry date (**never fabricated**), service flags (`Immunoassay`, `Confirmatory GC-MS/LC-MS/MS`), SLA target, assigned institutions, status (`Pending Review`, `Verified`, `Expiry Warning`, `Suspended`).
- **Primary Actions:** `Onboard Partner Lab` / `Review Credential Renewal`.
- **Secondary Actions:** `Assign to Programme`, `Pause New Bookings` (operational circuit breaker).
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-DRAWER` (doc review metadata), `AC-ALERT`.
- **Permissions:** `OPS_NETWORK`; final verification toggle requires QA/compliance confirmation (`SCR-QA-04`).
- **Loading State:** Table skeletons.
- **Empty State:** `"No partner labs onboarded yet."`
- **Error State:** Clear warning preventing assignment of unverified/expired lab to an active programme.
- **Mobile Behaviour:** Framed table / card view with prominent verification expiry badge.

### `SCR-OPS-04` — Programme Configuration & Fee Schedules
- **Name:** Programme & Fee Configuration
- **Route:** `/ops/programmes`
- **User Role:** Ally Care Ops / Commercial Config Admin
- **Purpose:** Configure institution-specific screening programmes, consent versions, booking rules, confirmatory routing, and **dynamic fee schedules & splits** (strictly zero hardcoded `₦30,000` or `30/70` defaults!).
- **Key Information:** Tenant + Programme, screening type (`Drug Screening`, `Wellness`, `Infectious`, `Occupational`), payment mode (`Student`, `Institution`, `Hybrid`), configured fee breakdown & settlement split %, confirmatory pathway link, outcome-independence attestation checkbox.
- **Primary Actions:** `Create / Edit Programme Config` / `Submit for Approval`.
- **Secondary Actions:** `Clone Structure (Blank Fees)` for new tenant, `View Config History`.
- **Components:** Structured form cards, `AC-SELECT`, `AC-ALERT` (`"Verify zero outcome-linked fees"`), `AC-RESULT-DIFF` (config change log).
- **Permissions:** `OPS_PROGRAMME`; financial split edits require dual approval (`OPS_FINANCE` / Founder).
- **Loading State:** Form/table skeletons.
- **Empty State:** `"Select a tenant to view or configure programmes."`
- **Error State:** Mathematical guard verifying settlement split sums exactly to `100.00%` (zero rounding drift).
- **Mobile Behaviour:** Single-column stacked config sections.

### `SCR-OPS-05` — Scheduling Capacity & SLA Exception Queue
- **Name:** Scheduling & SLA Monitor
- **Route:** `/ops/scheduling`
- **User Role:** Ally Care Operations
- **Purpose:** Monitor slot utilisation across partner labs, handle booking disruptions (lab outage, equipment maintenance), and coordinate student rescheduling safely.
- **Key Information:** Partner lab utilisation %, overbooked/cancelled slots, missed check-ins count, SLA breach warnings, affected booking reference list (IDs only — zero clinical outcomes).
- **Primary Actions:** `Coordinate Reschedule Notice` / `Adjust Buffer Capacity`.
- **Secondary Actions:** `Pause Affected Slot Block`, `Export Operational CSV`.
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-DRAWER` (bulk reschedule preview), filter bar.
- **Permissions:** `OPS_OPERATIONS`; respects strict tenant separation on exports.
- **Loading State:** Queue skeletons.
- **Empty State:** `"No scheduling exceptions or SLA breaches."`
- **Error State:** Partial lab-feed warning + retry.
- **Mobile Behaviour:** Exception cards prioritised by SLA urgency.

### `SCR-OPS-06` — Payment Transactions & Reconciliation Ledger
- **Name:** Finance & Reconciliation Console
- **Route:** `/ops/finance`
- **User Role:** Ally Care Finance / Reconciliation Ops
- **Purpose:** Track append-only double-entry ledger entries, gateway webhook matches, variances, refunds, and partner/institution settlement payouts (`NGN ₦` + kobo precision).
- **Key Information:** Ledger Ref / Idempotency Key (`--font-mono`), Tenant, Gross Amount, Gateway Fee, Configurable Split Entries, Gateway Status vs Ledger Status, Variance flag (`Matched`, `Pending`, `Variance`), settlement batch ID.
- **Primary Actions:** `Run Reconciliation Check` / `Initiate Authorised Refund` (dual-control approval).
- **Secondary Actions:** `Export Immutable Ledger CSV`, `Inspect Webhook Trace`.
- **Components:** `AC-LEDGER`, `AC-DRAWER` (double-entry balanced legs viewer), `AC-MODAL` (refund approval), `AC-BADGE`.
- **Permissions:** Strictly `OPS_FINANCE` / dual-control for refunds/payouts; **zero clinical data columns**.
- **Loading State:** Ledger table skeletons.
- **Empty State:** `"No transactions matched selected filters."`
- **Error State:** Unbalanced entry or gateway timeout triggers prominent `--status-error-*` banner; never allows manual balance overwriting (uses adjusting entries!).
- **Mobile Behaviour:** Read-only summary cards on phone; full reconciliation actions desktop-recommended.

### `SCR-OPS-07` — Integrations & Webhook Delivery Monitor
- **Name:** Integrations & Webhooks
- **Route:** `/ops/integrations`
- **User Role:** Ally Care Ops Engineering / Support
- **Purpose:** Monitor payment gateways, SMS/Email providers, and outbound queue workers; safely inspect redacted payloads and trigger **idempotent replays**.
- **Key Information:** Integration status cards, webhook event list (`event_id`, provider, type, HTTP code, retry count, signature verified?), redacted JSON inspector (strips PII/secrets), dead-letter queue counter.
- **Primary Actions:** `Replay Failed Event (Idempotent)` / `Pause Integration Retry`.
- **Secondary Actions:** `Filter by Event Type / Tenant`, `Copy Correlation ID`.
- **Components:** `AC-TABLE`, `AC-DRAWER` (redacted JSON monospace viewer), `AC-BADGE`, `AC-ALERT`.
- **Permissions:** `OPS_TECH` / `OPS_ADMIN`; secret keys/tokens **never** displayed in UI.
- **Loading State:** Table & drawer skeletons.
- **Empty State:** `"Zero failed webhooks in queue."`
- **Error State:** Explicit signature-mismatch security alert (`"Rejected — invalid HMAC signature"`).
- **Mobile Behaviour:** Status cards + vertical event list.

### `SCR-OPS-08` — Support Tickets & Break-Glass Access Requests
- **Name:** Support Desk & Escalations
- **Route:** `/ops/support`
- **User Role:** Ally Care Support Ops
- **Purpose:** Manage operational, billing, booking, and lab coordination tickets across tenants without exposing clinical results; route clinical appeals to QA/Lab and log privileged break-glass access requests separately.
- **Key Information:** Ticket ID (`--font-mono`), Tenant, Role of requester, Category, SLA countdown, Assigned Agent, Status, Split list/detail pane, dedicated **`AC-PURPOSE-GATE`** trigger only for approved break-glass clinical escalation.
- **Primary Actions:** `Respond to Ticket` / `Escalate to Partner Lab / QA`.
- **Secondary Actions:** `Resolve & Close`, `Request Privileged Audit Access` (logged + dual-approved!).
- **Components:** Split list/detail pane, `AC-BADGE`, `AC-DRAWER`, **`AC-PURPOSE-GATE`**.
- **Permissions:** `OPS_SUPPORT` cannot view clinical results directly; break-glass requests expire automatically and log to `SCR-QA-03`.
- **Loading State:** Ticket list + pane skeletons.
- **Empty State:** `"Inbox zero — no open tickets in this view."`
- **Error State:** Draft preserved; collision warning if another agent already replied.
- **Mobile Behaviour:** Standard list → detail navigation push on `<1024px`.

### `SCR-OPS-09` — Notification Templates & Policy Guard
- **Name:** Messaging Templates
- **Route:** `/ops/templates`
- **User Role:** Ally Care Comms / Product Ops
- **Purpose:** Centrally manage Email/SMS/WhatsApp templates ensuring **zero PHI leakage in previews**, non-punitive wording, accurate disclaimers, and version history.
- **Key Information:** Template key (`booking_confirmed`, `result_updated_neutral`, `payment_receipt`, `confirmatory_available`), channel, version status (`Draft`, `Approved`, `Archived`), placeholder validator (`blocks {{result_value}}` in SMS previews!), live mobile preview.
- **Primary Actions:** `Save Template Draft` / `Submit for Legal/Clinical Review`.
- **Secondary Actions:** `Preview Sample (Synthetic)`, `Send Test to Self`.
- **Components:** Editor pane, live SMS/email bubble preview, `AC-BADGE`, `AC-ALERT` (PHI-leak linter warning).
- **Permissions:** `OPS_COMMS`; live activation requires Legal/Clinical sign-off tag.
- **Loading State:** Editor & list skeletons.
- **Empty State:** `"Select a template from the left list."`
- **Error State:** Linter blocks unsafe variable insertion with clear explanation.
- **Mobile Behaviour:** Read/preview friendly; editing best on tablet/desktop.

### `SCR-OPS-10` — Internal Users, Roles & Feature Flags
- **Name:** Ops Access & Platform Settings
- **Route:** `/ops/settings`
- **User Role:** Super Admin / Platform Security Owner
- **Purpose:** Administer internal Ally Care staff roles (strict separation of Finance, Support, Onboarding, Tech, QA), enforce MFA, review active sessions, and manage safe feature flags.
- **Key Information:** Staff list with role badges & MFA enforcement state, last login (`WAT`), active session revoke controls, environment indicator (`DEMO` / `STAGING` / `PROD`), feature flags (e.g., maintenance banner, pilot lab toggle).
- **Primary Actions:** `Invite Staff` / `Toggle Safe Feature Flag` (logged with reason).
- **Secondary Actions:** `Revoke Active Sessions`, `Export Staff Access Review CSV`.
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-MODAL` (mandatory change reason), `AC-ALERT`.
- **Permissions:** `OPS_SUPER_ADMIN` + MFA + step-up confirmation; self-granting clinical/QA override blocked.
- **Loading State:** Table skeletons.
- **Empty State:** Always lists current super admin(s).
- **Error State:** Blocks disabling MFA or revoking last super admin account.
- **Mobile Behaviour:** Read-only overview cards on phone; critical changes recommended on desktop.

---

## 7. Workspace 5 — Quality & Audit Workspace (`SCR-QA-01..07` — 7 Screens)

### `SCR-QA-01` — Quality & Compliance Overview
- **Name:** QA & Compliance Dashboard
- **Route:** `/qa/dashboard`
- **User Role:** Authorised QA, Compliance & Audit Lead
- **Purpose:** Present neutral, evidence-backed oversight metrics on lab turnaround, result-correction rates, consent coverage, audit-integrity checks, open CAPAs, and access-governance reviews.
- **Key Information:** Open CAPAs / findings, recent result corrections count (with `denominator`), unreviewed break-glass accesses count, expiring lab MLSCN verification docs, immutable log integrity check status (`Verified` / `Alert`), `AC-CHART-CARD` (correction & SLA trends), `last_updated_at` (`WAT`).
- **Primary Actions:** `Inspect Unreviewed Privileged Accesses` / `Open CAPA Register`.
- **Secondary Actions:** `Run Integrity Verification Note`, `Export QA Summary`.
- **Components:** `AC-SHELL-WORK` (neutral minimal ornament), KPI cards, `AC-CHART-CARD`, `AC-BADGE`.
- **Permissions:** `QA_*` / `AUDITOR` remit only; read-only oversight (cannot alter lab results or ledger entries!).
- **Loading State:** KPI & chart skeletons.
- **Empty State:** `"No open quality findings or pending reviews."`
- **Error State:** High-priority integrity-check alert if log chain check fails.
- **Mobile Behaviour:** Stacked neutral metric cards; drawer navigation.

### `SCR-QA-02` — Result Integrity & Correction Traceability
- **Name:** Result Audit & Corrections
- **Route:** `/qa/result-audit`
- **User Role:** QA / Clinical Governance Reviewer
- **Purpose:** Independently audit result release workflows, MLS credential attribution, presumptive-to-confirmatory completion rates, and every post-release correction diff.
- **Key Information:** Filterable table of correction events & sampled releases (pseudonymised ref IDs by default unless appeal requires logged access), `AC-RESULT-DIFF` (immutable `v1 → v2`), authorising MLS credential ID, mandatory reason, timestamps (`WAT`), hash chain ref (`--font-mono`).
- **Primary Actions:** `Inspect Version Diff` / `Flag for CAPA Review`.
- **Secondary Actions:** `Export Anonymised Audit Evidence CSV/PDF`.
- **Components:** `AC-TABLE`, **`AC-RESULT-DIFF`**, `AC-AUDIT-LINE`, `AC-BADGE`.
- **Permissions:** Strictly read-only `QA_CLINICAL` / `AUDITOR`; cannot edit/override partner lab results.
- **Loading State:** Table & diff skeletons.
- **Empty State:** `"No result corrections match the current filter window."`
- **Error State:** Integrity hash warning if verification fails.
- **Mobile Behaviour:** Vertical diff cards (`Previous` above `Corrected`).

### `SCR-QA-03` — Access & Sensitive Event Audit Log Explorer
- **Name:** Immutable Audit Log Explorer
- **Route:** `/qa/audit-logs`
- **User Role:** Security / Compliance / External Authorised Auditor
- **Purpose:** Search, inspect, and verify every sensitive read, student-level lookup, permission change, break-glass event, export, payment adjustment, and tenant configuration change.
- **Key Information:** Filter bar (Date range `WAT`, Tenant, Actor Role, Action Type, Resource ID `--font-mono`, Outcome `Allowed/Denied`), compact ledger table, expandable raw-event drawer (`correlation_id`, `purpose_code`, `ip_hash`, `before/after` redacted JSON, tamper-evident hash).
- **Primary Actions:** `Inspect Event Detail` / `Export Filtered Audit Log`.
- **Secondary Actions:** `Save Investigation Query`, `Flag Suspicious Access`.
- **Components:** `AC-TABLE` (monospace IDs), `AC-DRAWER`, `AC-AUDIT-LINE`, `AC-BADGE`.
- **Permissions:** `QA_AUDITOR` / `SECURITY_AUDITOR`; **strictly read-only (zero delete/edit buttons in UI or API!)**.
- **Loading State:** Table skeletons with query progress note.
- **Empty State:** `"No audit events match your filters."`
- **Error State:** Timeout banner advising narrower date range.
- **Mobile Behaviour:** Framed horizontal scroll / compact timeline cards; JSON drawer full-screen on mobile.

### `SCR-QA-04` — Partner Lab Verification & Quality Oversight
- **Name:** Lab Quality & Verification
- **Route:** `/qa/labs`
- **User Role:** QA / Partner Compliance Reviewer
- **Purpose:** Independently verify partner laboratory credentials (e.g., MLSCN registration records, SOP attestations, confirmatory capability documents) and track renewal reviews and quality exceptions.
- **Key Information:** Partner lab list, verification checklist (`MLSCN Doc Verified`, `SOP Signed`, `Confirmatory Lab Partner Active`, `DPA Signed`), expiry dates, recorded reviewer & date, exception/appeal rate summary (neutral operational metrics).
- **Primary Actions:** `Approve Verification Gate` / `Record Quality Observation`.
- **Secondary Actions:** `Request Updated Certificate`, `Recommend Temporary Suspension` (routes to Ops).
- **Components:** `AC-TABLE`, checklist card, `AC-DRAWER` (metadata preview), `AC-BADGE`, `AC-MODAL`.
- **Permissions:** `QA_COMPLIANCE` sign-off separates verification duty from commercial `OPS_NETWORK` onboarding!
- **Loading State:** Table & checklist skeletons.
- **Empty State:** `"No lab verification reviews pending."`
- **Error State:** Prevents approval if mandatory expiry date or reference document missing.
- **Mobile Behaviour:** Verification cards with clear status pills.

### `SCR-QA-05` — Evidence Packets & Policy Sign-Off Register
- **Name:** Compliance & Evidence Packets
- **Route:** `/qa/evidence`
- **User Role:** QA / Legal Liaison / Auditor
- **Purpose:** Maintain and generate watermarked, timestamped audit/compliance packets (consent policy versions, DPA checklist status, sample anonymised workflow traces, lab verification snapshot, NDPA readiness checklist).
- **Key Information:** Packet builder checklist, live policy version register (`Consent v[x]`, `Privacy Notice v[x]`, `DPIA Status`, `Clinical Sign-Off Status`), generated packet archive with SHA-256 checksum & expiration date, explicit disclaimer (`"Engineering pack — not legal certification"`).
- **Primary Actions:** `Generate Watermarked Evidence Packet (PDF / ZIP)` / `Download`.
- **Secondary Actions:** `View Version History`, `Verify Checksum`.
- **Components:** Checklist panel, `AC-TABLE`, `AC-BADGE`, `AC-ALERT`.
- **Permissions:** `QA_LEAD` / `AUDITOR`; all exports logged immutably to `SCR-QA-03`.
- **Loading State:** Packet build progress bar (`"Assembling immutable snapshot…"`).
- **Empty State:** `"No evidence packets generated yet."`
- **Error State:** Failed generation note with retry + partial-exclusion transparency.
- **Mobile Behaviour:** Download list & checksums responsive; packet builder comfortable on tablet/desktop.

### `SCR-QA-06` — Incidents, Appeals & Corrective Actions (CAPA)
- **Name:** Incidents & CAPA Register
- **Route:** `/qa/capa`
- **User Role:** QA Lead / Compliance / Clinical Governance Liaison
- **Purpose:** Track quality incidents, escalated student result appeals, privacy near-misses, root-cause analyses, corrective/preventive action owners, and verified closures.
- **Key Information:** CAPA ID (`--font-mono`), Source (`Appeal`, `Audit Flag`, `Lab Incident`, `Privacy Report`, `Payment Variance`), Severity (`Low`, `Medium`, `High`, `Critical`), Root Cause, Owner, Due Date (`WAT`), Status (`Open`, `In Remediation`, `Awaiting Verification`, `Closed`), evidence links.
- **Primary Actions:** `Open New CAPA / Incident` / `Verify & Close CAPA`.
- **Secondary Actions:** `Reassign Owner`, `Link Audit Event ID`, `Export Register`.
- **Components:** `AC-TABLE`, `AC-DRAWER` (CAPA detail + timeline), `AC-BADGE`, `AC-INPUT`.
- **Permissions:** `QA_LEAD` closes CAPAs (owner cannot self-verify closure!).
- **Loading State:** Table & drawer skeletons.
- **Empty State:** `"No open incidents or CAPA items."`
- **Error State:** Prevents closing CAPA without root-cause note and verification evidence ref.
- **Mobile Behaviour:** Stacked CAPA summary cards grouped by severity/due date.

### `SCR-QA-07` — Retention, Deletion & Data-Subject Rights Oversight
- **Name:** Retention & Privacy Rights Queue
- **Route:** `/qa/privacy-rights`
- **User Role:** DPO / Privacy Officer / Authorised QA
- **Purpose:** Oversee NDPA data-subject access/correction/erasure requests, legal-hold flags, and configurable record-retention schedules across tenants (once legally approved).
- **Key Information:** Request ID (`--font-mono`), Tenant, Request Type (`Access`, `Correction`, `Objection`, `Retention Review`), Statutory SLA Countdown (`WAT`), Legal-Hold Status (`Active` / `None`), Retention Policy Matrix (**placeholder-free, marked `PENDING LEGAL APPROVAL` until qualified sign-off**), execution audit link.
- **Primary Actions:** `Review Request Eligibility` / `Record Legal Hold` / `Approve Authorised Fulfilment`.
- **Secondary Actions:** `View Retention Schedule`, `Export Privacy Compliance Log`.
- **Components:** `AC-TABLE`, `AC-BADGE`, `AC-MODAL` (confirm hold/fulfilment), `AC-ALERT`.
- **Permissions:** Strictly `DPO` / `QA_PRIVACY`; automated silent deletion of clinical/audit/financial records is blocked where statutory retention applies.
- **Loading State:** Table skeletons.
- **Empty State:** `"No active data-subject requests in queue."`
- **Error State:** Blocks erasure workflow if active `Legal Hold` or immutable ledger constraint applies — displays exact reason.
- **Mobile Behaviour:** Cards highlighting statutory SLA countdown prominently.

---

## 8. Inventory Completeness Verification

| Category | IDs Covered | Count |
|---|---|---:|
| Public & Authentication | `SCR-PUB-01` .. `SCR-PUB-06` | `6` |
| Student Portal | `SCR-STU-01` .. `SCR-STU-10` | `10` |
| Laboratory Portal | `SCR-LAB-01` .. `SCR-LAB-09` | `9` |
| University Dashboard | `SCR-UNI-01` .. `SCR-UNI-08` | `8` |
| Ally Care Operations Console | `SCR-OPS-01` .. `SCR-OPS-10` | `10` |
| Quality & Audit Workspace | `SCR-QA-01` .. `SCR-QA-07` | `7` |
| **Total MVP Screens** | — | **`50`** |

All 50 screens enforce: metadata alignment, non-punitive presumptive-positive wording, server-side RBAC/tenancy, explicit empty/loading/error states, WCAG 2.2 AA compliance, and responsive degradation rules.
