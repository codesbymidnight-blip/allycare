/**
 * 100% SYNTHETIC UI PREVIEW FIXTURES (WNT-006).
 * Strictly fabricated codes (`TEN-SYN-*`, `LAB-SYN-*`, `SYN-SPEC-*`, `.invalid` emails).
 * Zero real student data, zero hardcoded legacy institutional prices or split defaults.
 */

export const STUDENT_NAV = [
  { label: "Home", href: "/student/home" },
  { label: "Programmes", href: "/student/programmes" },
  { label: "Onboarding", href: "/student/onboarding" },
  { label: "Appointments", href: "/student/appointments" },
  { label: "Updates", href: "/student/updates" }
] as const;

export const LAB_NAV = [
  { label: "Workbench", href: "/lab/dashboard" },
  { label: "Check-In", href: "/lab/check-in" },
  { label: "Specimens", href: "/lab/specimens" },
  { label: "Results", href: "/lab/results" },
  { label: "Referrals", href: "/lab/referrals" }
] as const;

export const INSTITUTION_NAV = [
  { label: "Overview", href: "/institution/dashboard" },
  { label: "Programmes", href: "/institution/programmes" },
  { label: "Cohort", href: "/institution/cohort" },
  { label: "Reports", href: "/institution/reports" }
] as const;

export const OPS_NAV = [
  { label: "Control Plane", href: "/ops/dashboard" },
  { label: "Institutions", href: "/ops/institutions" },
  { label: "Partners", href: "/ops/partners" },
  { label: "Finance", href: "/ops/finance" },
  { label: "Support & DLQ", href: "/ops/support" }
] as const;

export const QA_NAV = [
  { label: "Overview", href: "/qa/dashboard" },
  { label: "Audit Trail", href: "/qa/audit" },
  { label: "Credentials", href: "/qa/credentials" },
  { label: "CAPA", href: "/qa/incidents" },
  { label: "Break-Glass", href: "/qa/break-glass" }
] as const;

export const SYN_PROGRAMMES = [
  {
    id: "prog-syn-1",
    code: "PRG-SYN-2026-A",
    title: "2026 Freshers Wellness & Screening Programme (Synthetic)",
    type: "Screening Coordination",
    status: "Active",
    feeSummary: "Configured per contract (outcome-independent)",
    labPartner: "LAB-SYN-PRI (Primary) + LAB-SYN-CONF (Confirmatory)"
  },
  {
    id: "prog-syn-2",
    code: "PRG-SYN-2026-B",
    title: "General Campus Health Check-Up (Synthetic)",
    type: "General Wellness",
    status: "Draft",
    feeSummary: "Pending institutional schedule",
    labPartner: "To be assigned"
  }
] as const;

export const SYN_SLOTS = [
  { id: "slot-1", date: "Mon 12 Jan 2027", window: "09:00–10:00 WAT", lab: "Alpha Main Collection Centre (Synthetic)", seatsLeft: 4 },
  { id: "slot-2", date: "Mon 12 Jan 2027", window: "11:00–12:00 WAT", lab: "Alpha Main Collection Centre (Synthetic)", seatsLeft: 1 },
  { id: "slot-3", date: "Tue 13 Jan 2027", window: "09:00–10:00 WAT", lab: "Alpha Main Collection Centre (Synthetic)", seatsLeft: 6 }
] as const;

export const SYN_SPECIMENS = [
  { id: "sp-1", code: "SYN-SPEC-1041", programme: "PRG-SYN-2026-A", custodyState: "Collected", updatedAt: "2026-12-25 09:10 UTC", handler: "LAB-SYN-PRI Reception" },
  { id: "sp-2", code: "SYN-SPEC-1042", programme: "PRG-SYN-2026-A", custodyState: "In Transit (Confirmatory)", updatedAt: "2026-12-25 09:45 UTC", handler: "Courier Seal #SYN-88" },
  { id: "sp-3", code: "SYN-SPEC-1043", programme: "PRG-SYN-2026-A", custodyState: "Rejected — Recollection", updatedAt: "2026-12-25 10:05 UTC", handler: "Insufficient volume" }
] as const;

export const SYN_LAB_RESULTS = [
  { id: "res-1", specimenCode: "SYN-SPEC-1039", stage: "Preliminary", outcome: "negative", status: "Authorised", dualControl: "Single MLS" },
  { id: "res-2", specimenCode: "SYN-SPEC-1040", stage: "Preliminary", outcome: "presumptive_positive", status: "Awaiting 2nd MLS", dualControl: "Dual-Control Required" },
  { id: "res-3", specimenCode: "SYN-SPEC-1042", stage: "Confirmatory", outcome: "pending_gcms", status: "In Reference Lab", dualControl: "GC-MS / LC-MS/MS" }
] as const;

export const SYN_COHORT_ROWS = [
  { id: "c-1", faculty: "Faculty of Sciences (Synthetic)", enrolled: 120, completed: 94, pending: 26, status: "On Track" },
  { id: "c-2", faculty: "Faculty of Engineering (Synthetic)", enrolled: 85, completed: 62, pending: 23, status: "On Track" },
  { id: "c-3", faculty: "School of Law (Synthetic)", enrolled: 4, completed: null, pending: null, status: "Suppressed (< 5)" }
] as const;

export const SYN_INSTITUTIONS = [
  { id: "ten-a", code: "TEN-SYN-A", name: "Synthetic Federal University Alpha", type: "University", status: "Active", kFloor: 5 },
  { id: "ten-b", code: "TEN-SYN-B", name: "Synthetic State Polytechnic Beta", type: "Polytechnic", status: "Active", kFloor: 5 }
] as const;

export const SYN_PARTNERS = [
  { id: "lab-1", code: "LAB-SYN-PRI", name: "Alpha Primary Lab (Synthetic)", capability: "Primary Screening", credential: "Verified (2028-12-31)", status: "Active" },
  { id: "lab-2", code: "LAB-SYN-CONF", name: "Beta Confirmatory Reference Lab (Synthetic)", capability: "Confirmatory GC-MS / LC-MS/MS", credential: "Verified (2028-12-31)", status: "Active" },
  { id: "lab-3", code: "LAB-SYN-EXP", name: "Expired Credential Lab (Synthetic)", capability: "Primary Screening", credential: "Expired (2025-01-01)", status: "Blocked by Gate" }
] as const;

export const SYN_FEE_SCHEDULES = [
  { id: "fee-1", code: "FS-SYN-A-V1", programme: "PRG-SYN-2026-A", grossNgn: "20,000.00", labBps: 6000, instBps: 1500, apCareBps: 2000, taxBps: 500, sumCheck: "10,000 bps" }
] as const;

export const SYN_AUDIT_EVENTS = [
  { id: "aud-1", action: "QA_CAPA_VERIFIED_CLOSED", actorRole: "QA_AUDITOR", resource: "quality_incident_capa", recordedAt: "2026-12-25 10:12:04 UTC" },
  { id: "aud-2", action: "BREAK_GLASS_APPROVED", actorRole: "QA_AUDITOR", resource: "break_glass_request", recordedAt: "2026-12-25 10:08:51 UTC" },
  { id: "aud-3", action: "EXPORT_DOWNLOAD_REVOKED", actorRole: "UNI_PROG_ADMIN", resource: "async_export", recordedAt: "2026-12-25 09:55:19 UTC" },
  { id: "aud-4", action: "COMMS_DLQ_RETRY", actorRole: "OPS_SUPPORT", resource: "notification", recordedAt: "2026-12-25 09:41:02 UTC" }
] as const;

export const SYN_CAPAS = [
  { id: "capa-1", title: "Synthetic TAT breach drill", lab: "LAB-SYN-PRI", severity: "Medium", owner: "syn.qa.auditor@example.invalid", verifier: "syn.qa.verifier@example.invalid", status: "Verified Closed" },
  { id: "capa-2", title: "Specimen volume rejection review", lab: "LAB-SYN-PRI", severity: "Low", owner: "syn.qa.auditor@example.invalid", verifier: "Pending independent verifier", status: "Open" }
] as const;
