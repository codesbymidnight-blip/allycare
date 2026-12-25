# AP Care — Manual Assistive-Technology Sign-Off Workbook (NVDA & Android TalkBack)

| Field | Value |
|---|---|
| **Document ID** | `QA-AT-WB-001` |
| **Phase** | Phase 10 — Option A / Track C (`Visual QA, Playwright E2E & Accessibility Hardening`) |
| **Target Standard** | **WCAG 2.2 AA** (`TC-ACC-03`, `TC-ACC-04`, `TC-ACC-05`) |
| **Data Policy (`WNT-006`)** | **100% synthetic data ONLY** (`SYNTHETIC DEMO DATA` banner must be visible) |
| **Overall Manual Status** | **`PENDING HUMAN EXECUTION`** *(automated Playwright + `axe-core` checks pass independently; human AT tests cannot be claimed as executed by automation)* |

---

## 1. Test Environment Checklist

| Item | Requirement | Recorded Value |
|---|---|---|
| **Desktop Screen Reader** | NVDA (latest stable) + Chrome/Edge on Windows 10/11 | `PENDING` |
| **Mobile Screen Reader** | Android TalkBack (mid-range Android 11+) + Chrome | `PENDING` |
| **App Build / Commit** | Staging synthetic preview or local `pnpm --filter @ap-care/web start` | `PENDING` |
| **Viewport / Text Zoom** | `1280×800` at `100%` & `200%` zoom; `360×800` mobile | `PENDING` |
| **Tester Name & Date** | Human QA reviewer | `PENDING` |

---

## 2. NVDA Desktop Verification Matrix (`Windows`)

| ID | Route & Component | Steps (Keyboard + NVDA) | Expected Announcement / Behaviour | Result | Notes |
|---|---|---|---|---|---|
| `AT-NVDA-01` | `/` (Skip link & landmarks) | Press `Tab` once from top, press `Enter` | Announces `"Skip to main content, link"`, moves focus to `#main-content` landmark; `D` cycles landmarks cleanly | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-02` | `/auth/sign-in` & `/auth/mfa` | Navigate form, paste synthetic email/password/6-digit code, trigger invalid submit | Labels announced clearly (`Email address`, `Password`, `6-digit verification code`); paste works (`SC 3.3.8`); error announced via `role="alert"` | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-03` | `/student/updates` (`PresumptivePositiveCard`) | Read card with NVDA browse mode | Announces calm, non-diagnostic wording (`"not a definitive diagnosis"`, `"GC-MS / LC-MS/MS"`, zero automatic disciplinary action); zero alarm-red reliance | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-04` | `/institution/dashboard` (`AccessibleChartWithTable`) | Focus `"View as Table"`, press `Enter`, navigate table with `Ctrl+Alt+Arrows` | Announces pressed state (`"pressed"`), table caption, column headers (`Category`, `Value`, `Privacy Status`), and `< 5 (Suppressed)` cell clearly | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-05` | `/institution/reports` (`NotificationCenter` & `FR-050` modal) | Open `Alerts` button, read items, press `Esc`; repeat for `Open FR-050 Unlock Form` | Announces `"dialog"`, dialog title, focus stays understandable, `Esc` dismisses modal | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-06` | `/lab/results` (`DataTable` & `SyntheticClinicalNotice`) | Read notice, sort column header button, filter search input | Announces `SYNTHETIC PREVIEW ONLY` note, column `aria-sort` (`ascending`/`descending`), and row count summary | `PENDING HUMAN EXECUTION` | |
| `AT-NVDA-07` | `/ops/dashboard` & `/qa/audit` | Traverse navigation links & inspect `aria-current="page"` | Current route announced as `"current page"`; `200%` browser zoom causes zero clipped text or overlapped controls | `PENDING HUMAN EXECUTION` | |

---

## 3. Android TalkBack Verification Matrix (`360px` Mobile)

| ID | Route & Component | Steps (Touch / Swipe Gestures) | Expected Announcement / Behaviour | Result | Notes |
|---|---|---|---|---|---|
| `AT-TB-01` | `/student/home` (`Bottom Nav`) | Swipe right across 4 bottom-nav tabs (`Home`, `Programmes`, `Onboarding`, `Appointments`) | Each tab is cleanly selectable (`>= 48px` height), announces label + `"current page"` on active tab, zero horizontal scrolling | `PENDING HUMAN EXECUTION` | |
| `AT-TB-02` | `/student/onboarding` | Step through progress list, checkboxes & submit button | Progress steps announce `current step` / `Completed` / `Upcoming`; checkboxes announce label + checked state | `PENDING HUMAN EXECUTION` | |
| `AT-TB-03` | `/student/appointments` | Tap slot card → modal opens → double-tap Close | Modal dialog focus moves cleanly; buttons comfortably tappable (`>= 44×44px`) | `PENDING HUMAN EXECUTION` | |
| `AT-TB-04` | `/lab/specimens` (`DataTable`) | Horizontal swipe inside table wrapper | Table scrolls cleanly inside its own container without forcing entire page horizontally wider than `360px` | `PENDING HUMAN EXECUTION` | |
| `AT-TB-05` | Workspace Drawer Menu (`☰`) | Double-tap menu button on `360px` viewport | Opens `role="dialog"` mobile menu, all nav links `>= 48px` tall, closes cleanly on Close button | `PENDING HUMAN EXECUTION` | |

---

## 4. Defect Log Template

| Defect ID | AT Tool | Route | WCAG SC | Severity | Description | Status |
|---|---|---|---|---|---|---|
| *(none logged yet)* | — | — | — | — | Log any real human-discovered findings here during execution | `OPEN` |

---

## 5. Human Sign-Off (Required Prior to Gate B Production Launch)

- **NVDA Desktop Reviewer:** `______________________` · Date: `__________` · Status: `PENDING HUMAN EXECUTION`
- **Android TalkBack Reviewer:** `______________________` · Date: `__________` · Status: `PENDING HUMAN EXECUTION`
- **Product / Accessibility Owner:** `______________________` · Date: `__________` · Status: `PENDING HUMAN EXECUTION`
