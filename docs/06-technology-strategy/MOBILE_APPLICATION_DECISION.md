# Ally Care — Mobile Application Strategy & Platform Delivery Decision

| Field | Value |
|---|---|
| **Document ID** | `TEC-001` |
| **Status** | `PROPOSED` (`DEC-012` — Pending Founder & Tech Lead Approval) |
| **Version** | `1.0.0` |
| **Last Updated** | `2026-12-21` |
| **Owner** | Ally Partners — Architecture & Product Lead |
| **Source References** | `SRC-001` (Sections 1–2, 4, 11–12, 15, 18), `SRC-002` |
| **Dependencies** | [`../03-product/PRODUCT_REQUIREMENTS.md`](../03-product/PRODUCT_REQUIREMENTS.md), [`../04-user-experience/USER_PERSONAS.md`](../04-user-experience/USER_PERSONAS.md), [`../05-brand-and-design/RESPONSIVE_DESIGN.md`](../05-brand-and-design/RESPONSIVE_DESIGN.md) |

> **Verification & Decision Framing:** Platform facts and constraints derive from `SRC-001` (**VERIFIED FROM SOURCE**). Delivery rankings, weights, and PWA thresholds are **`PROPOSED`** engineering recommendations tailored to a bootstrapped Nigerian team launching a single-institution tertiary pilot (`DEC-012`). No native mobile build is authorised until the re-evaluation triggers in Section 7 fire.

---

## 1. Executive Decision Summary (`DEC-012`)

**Recommended Path (`PROPOSED`):** Build **Ally Care** as a **Mobile-First Responsive Web Platform with Selective Progressive Web App (PWA) Enhancements** (Option 2), sharing one versioned REST API (`/api/v1`) and one TypeScript codebase across all **5 workspaces**:

1. **Student Portal** — Mobile-first (`360px` baseline), fast low-bandwidth web UI with optional *"Add to Home Screen"* shortcut and offline-resilient read caching of **non-sensitive** static assets and appointment pass metadata only.
2. **Laboratory Portal** — Desktop/tablet-first responsive web workbench with optional camera-API barcode/QR lookup on tablets where supported.
3. **University Dashboard** — Desktop/tablet responsive web executive reporting suite (aggregate + `k`-suppressed).
4. **Ally Care Operations Console** — Desktop-first responsive control tower.
5. **Quality & Audit Workspace** — Desktop-first read/oversight evidence ledger with printable views.

**Why NOT Native or Cross-Platform Apps at Launch:** Students interact with Ally Care *episodically* (typically 1–4 screening coordination sessions per academic year), operate predominantly on mid-range/entry-level Android phones with limited storage and metered data, and face strong friction against downloading a single-purpose app store binary. Building, signing, reviewing, and maintaining Android + iOS apps triples release overhead for a bootstrapped team while adding zero clinical safety or operational advantage over a hardened responsive web platform.

---

## 2. Candidate Options Evaluated

| Option | Description | Stack Example (Conceptual) |
|---|---|---|
| **Option 1: Mobile-First Responsive Web App** | Single browser-delivered web app tailored to `360px–1920px` viewports. Zero install, standard HTTPS caching, SMS/email notifications. | Next.js App Router + React + Tailwind CSS |
| **Option 2: Responsive Web App + Selective PWA (`RECOMMENDED`)** | Option 1 enhanced with web app manifest (`Add to Home Screen`), service worker caching **strictly non-sensitive shell/static/reference assets**, offline connectivity banner, optional camera QR scan, and privacy-safe opt-in Web Push where browser-supported. | Next.js + Service Worker + Web App Manifest |
| **Option 3: Cross-Platform Mobile App** | Single mobile codebase compiling to Android & iOS store binaries *in addition to* web portals for Lab, University, Ops, and QA staff. | React Native / Expo or Flutter + Separate Web Admin |
| **Option 4: Separate Native Android + iOS Apps** | Dedicated Kotlin (Android) and Swift (iOS) apps *in addition to* a web platform for the four institutional/staff workspaces. | Kotlin + Swift + Web Frontend |

*(Note: Because Lab, University, Ops, and QA workflows remain web/desktop-first in all real-world operational scenarios, Options 3 and 4 **do not replace** the web platform—they add 1–2 extra client platforms to maintain alongside it.)*

---

## 3. Evaluation Across All Required Dimensions

### 3.1 Student Usage Patterns (`SCR-STU-01..10`)
- **Reality (`PROPOSED` assessment):** Tertiary students interact episodically during matriculation, semester wellness checks, or clearance windows: register → verify eligibility → acknowledge notice/consent → pay via hosted PSP → book slot → show digital pass → view result → optional confirmatory/support flow.
- **Implication:** High-frequency native retention loops (daily feeds, streaks) do not exist. Fast mobile web links delivered via official university email/SMS/portal outperform app store installs dramatically in completion rate and student accessibility.

### 3.2 Laboratory Staff Workflows (`SCR-LAB-01..09`)
- **Reality:** High-density desktop/bench-tablet queues, specimen intake, pseudonymised barcode/ID entry, result entry, dual-control MLS authorisation (`FR-036`), confirmatory referrals, and amendment diff views.
- **Implication:** Shared institutional PCs (`1280×720+`) and occasional `1024×768` reception tablets are ideal for browser delivery—no MDM app deployment needed across independent partner labs.

### 3.3 University Administrators (`SCR-UNI-01..08`)
- **Reality:** Bulk CSV/XLSX roster imports, programme approval gates, aggregate charts with `k`-suppression, async report downloads, bursary summaries, and MFA-gated clinical support view (`SCR-UNI-06`).
- **Implication:** Exclusively desktop/laptop and occasional tablet use. Zero appetite for installing third-party mobile apps on university IT hardware.

### 3.4 Provider Field Operations
- **Reality:** Independent partner labs operate at fixed accredited collection sites or approved campus pop-up desks. Ally Care itself **does not** run mobile phlebotomy fleets or specimen collection crews (`SRC-001` §3).
- **Implication:** Check-in staff at a pop-up campus desk can operate smoothly on a standard Android tablet or phone browser with HTTPS, MFA, and camera/manual code entry.

### 3.5 Offline Access & Unstable Connectivity (`NFR-015`)
- **Reality:** Nigerian campuses experience intermittent 3G/4G drops and peak registration congestion.
- **Safety Boundary:** **Clinical screening records, payment verification, slot reservation, and result release MUST NEVER be treated as final offline or stored persistently unencrypted on shared/lost devices.**
- **How Option 2 Handles It:** Service worker caches *only* static app shell assets (JS/CSS/icons/fonts/prep guide) and renders crisp offline/reconnecting banners + safe retry cues. Idempotency keys (`FR-041`, `FR-025`) prevent duplicate charges or bookings when connectivity flaps.

### 3.6 Push Notifications (`FR-045`, `NFR-004`)
- **Reality:** Privacy-safe alerts (*"An update is available in your Ally Care portal"*) must reach students reliably across budget Android devices and iPhones.
- **Evaluation:** Native APNs/FCM push is slightly more reliable on iOS than Web Push, **but** Web Push requires zero app download and works on modern Android Chrome and iOS 16.4+ when installed to Home Screen. Regardless, **SMS + email** remain mandatory primary channels in Nigeria for critical appointment/payment/result-available notices because students frequently restrict data or silence app notifications.

### 3.7 Device Capabilities
- **Required MVP capabilities:** Viewport responsiveness, clipboard/OTP paste, `inputmode="numeric"`, standard camera access (`MediaDevices` API / `<input type="file" capture>`) for optional QR/code scanning or credential document upload, and `window.print()` for receipts/passes.
- **Not required:** Bluetooth thermal/lab analyser pairing, NFC tags, Apple Health / Google Fit, continuous biometrics (WebAuthn/passkeys work natively in modern browsers as future optional MFA!).

### 3.8 Background Processing
- **Reality:** All durable heavy work (payment verification, webhook processing, notifications, exports, analytics refresh, credential expiry alerts) runs **server-side** in BullMQ background workers (`NFR-012`, `NFR-018`).
- **Implication:** Zero client-side background execution is needed or safe for clinical/financial workflows.

### 3.9 GPS / Geolocation Requirements
- **Reality:** Students select a **partner lab location from a server-supplied institutional directory** with static addresses, directions, and operating hours. Ally Care performs **zero continuous location tracking** (tracking students to clinics would violate data-minimisation principles under NDPA 2023 / `NFR-004`).
- **Implication:** Simple optional deep links to standard map coordinates (`geo:` / Maps URL) cover student wayfinding without runtime GPS permissions.

### 3.10 Installation Barriers (Nigerian Tertiary Context)
- **Key friction points for app stores:** Limited free phone storage on budget Android handsets, metered cellular data costs for 30–80 MB APK/IPA downloads, Apple/Google account password hurdles, slower App Store/Play Store medical-category review cycles (especially for healthcare/drug-screening terminology!), and app-impersonation risk during trademark clearance (`DEC-001`).
- **Web / PWA advantage:** Instant zero-install load (< 300 KB compressed initial route target) via HTTPS URL, instant server-side bug/security fixes with zero user update lag, and trivial rollback if a copy/compliance defect is discovered.

### 3.11 Development, Security & Maintenance Cost (Bootstrapped Team)
- **Option 1 / 2:** **1 shared codebase** (API + web), 1 CI/CD pipeline, 1 security review surface, instant hotfixes. Estimated effort factor: **1.0× / 1.15×**.
- **Option 3 (Cross-Platform):** Separate mobile UI, store certificates, Play/App Store health-policy compliance, push certs, OTA update hygiene, dual regression suite + web admin. Estimated effort factor: **~2.2×–2.6×** ongoing maintenance.
- **Option 4 (Native Android + iOS):** Three separate UI engineering tracks (Kotlin + Swift + Web), triple QA matrix, slowest time-to-pilot. Estimated effort factor: **~3.2×–4.0×** ongoing maintenance.

*(Note: Relative effort multipliers are engineering planning estimates, not vendor quotes.)*

---

## 4. Weighted Decision Matrix (`PROPOSED`)

Scale: **1** (Poor fit) to **5** (Excellent fit). Weights sum strictly to **100%**.

| Evaluation Criterion | Weight | Opt 1: Responsive Web | Opt 2: Web + Selective PWA | Opt 3: Cross-Platform Mobile | Opt 4: Native Android + iOS |
|---|---:|---:|---:|---:|---:|
| **Zero Install Barrier & Student Completion** | 18% | 5 (0.90) | 5 (0.90) | 2 (0.36) | 2 (0.36) |
| **Bootstrapped Build & Maintenance Cost** | 18% | 5 (0.90) | 4 (0.72) | 2 (0.36) | 1 (0.18) |
| **Cross-Workspace Fit (5 Workspaces)** | 14% | 5 (0.70) | 5 (0.70) | 3 (0.42) | 3 (0.42) |
| **Low-Bandwidth & Mid-Range Android Perf** | 12% | 4 (0.48) | 5 (0.60) | 3 (0.36) | 4 (0.48) |
| **Instant Security / Compliance Updates** | 10% | 5 (0.50) | 4 (0.40) | 3 (0.30) | 2 (0.20) |
| **Safe Offline Resilience (Shell/Static)** | 8% | 2 (0.16) | 4 (0.32) | 5 (0.40) | 5 (0.40) |
| **Notification Reach (Privacy-Safe)** | 6% | 3 (0.18) | 4 (0.24) | 5 (0.30) | 5 (0.30) |
| **Device Capabilities (Camera / Print / Pass)** | 5% | 3 (0.15) | 4 (0.20) | 5 (0.25) | 5 (0.25) |
| **App Store Policy & Trademark Exposure** | 5% | 5 (0.25) | 5 (0.25) | 2 (0.10) | 2 (0.10) |
| **Background Execution / GPS Fit (Low Need)** | 4% | 4 (0.16) | 4 (0.16) | 5 (0.20) | 5 (0.20) |
| **TOTAL WEIGHTED SCORE (Max 5.00)** | **100%** | **4.38** | **4.49** | **3.05** | **2.89** |

**Winner:** **Option 2 — Mobile-First Responsive Web Platform + Selective PWA Enhancements (`4.49 / 5.00`)**.

*Sensitivity check:* Even if notification reach and offline resilience weights doubled, Option 2 still outperforms cross-platform mobile because clinical safety rules forbid offline clinical decision-making and SMS/email remain mandatory channels in Nigeria.

---

## 5. Strict PWA Caching & Privacy Rules (`NFR-004`, `NFR-015`)

Because Ally Care processes sensitive health-screening data and students may use **shared phones or campus cybercafé computers**, the service worker MUST enforce a strict **deny-by-default caching policy**:

| Asset / Endpoint Class | Service Worker Policy | Rationale |
|---|---|---|
| Static bundles (JS, CSS, SVG icons, subsetted fonts) | **Cache-First (versioned)** | Fast low-bandwidth repeat loads (`NFR-015`). |
| Public informational pages (`/`, `/how-it-works`, prep guide) | **Stale-While-Revalidate** | Instant reference even during brief drops. |
| Auth tokens, `/api/v1/*` clinical responses, results, invoices, exports | **`Network-Only` / `Cache-Control: no-store`** | **STRICTLY PROHIBITED** from Cache Storage, `localStorage`, or IndexedDB. |
| Non-sensitive active Appointment Pass card | **In-memory + optional print/save image prompt** | Never leave PII/names cached persistently after logout. |
| Logout or Tenant Context Switch (`FR-003`) | **Purge all in-memory & session caches immediately** | Prevents next user on shared device seeing prior session state. |
| Service Worker updates | **Controlled version prompt** | Avoid silent mixed-version bundle mismatches during checkout/authorisation. |

---

## 6. Architecture Compatibility for Future Mobile Clients

Choosing Option 2 **does not lock out future mobile apps**. All domain rules, validation, RBAC, tenancy, pricing, and state transitions reside strictly server-side behind a versioned OpenAPI 3.1 REST API (`/api/v1`). A future React Native / Flutter / native companion app can consume the exact same backend APIs with zero domain rewrite (`NFR-018`, `NFR-020`).

---

## 7. Explicit Triggers to Re-Evaluate a Native or Companion App

Leadership should revisit this decision (`DEC-012`) **only** when **one or more** measured triggers occur post-pilot:

1. **Multi-Programme Repeat Usage:** Expansion into ongoing chronic wellness, recurring occupational screening, or longitudinal care drives **≥ 30% of active users** returning weekly or monthly where native retention & biometrics add verified value.
2. **High-Volume Pop-Up Field Check-In:** Partner labs execute **≥ 1,000+ daily offline-intermittent campus field check-ins** requiring encrypted local queue sync, dedicated rugged Android hardware scanners, or direct Bluetooth label printers.
3. **Device-Level Security Requirement:** Major enterprise/institutional contracts mandate hardware-backed device attestation (Play Integrity / DeviceCheck) or OS-native biometric lock gates unavailable via WebAuthn/passkeys.
4. **Verified Notification Gap:** Measured SMS + email + Web Push delivery failure rates materially depress appointment attendance compared to controlled pilot benchmarks, and app-install opt-in studies prove willingness to install.
5. **Trademark & Budget Readiness:** CAC/trademark clearance (`DEC-001`) is `APPROVED` and sustained operating revenue justifies a dedicated mobile release/QA budget without starving core platform reliability.

---

## 8. Consequences & Next Steps

- **Positive:** Fastest, lowest-cost path to safe Phase 1 pilot; zero app-store review risk; instant security patching; equal experience on Android, iOS, Windows, and macOS browsers; aligns directly with [`RESPONSIVE_DESIGN.md`](../05-brand-and-design/RESPONSIVE_DESIGN.md).
- **Trade-offs Accepted:** Limited offline clinical caching (intentionally forbidden for safety); iOS Web Push requires Home Screen install (mitigated by mandatory SMS + email notifications).
- **Action Required:** Record Founder & Tech Lead approval of `DEC-012` before Phase 2 frontend scaffolding begins. Related architecture record: [`../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md`](../07-system-architecture/ARCHITECTURE_DECISION_RECORDS.md) (`ADR-004`).
