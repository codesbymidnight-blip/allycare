"use client";

import Link from "next/link";
import { useState } from "react";
import { StepProgress } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { STUDENT_NAV } from "@/lib/synthetic-fixtures";

export default function StudentOnboardingPage() {
  const [noticeRead, setNoticeRead] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Onboarding & Consent"
      description="Confirm your synthetic profile details, review the institution's privacy notice, and record your voluntary authorisation before booking an appointment."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <StepProgress
        steps={[
          { label: "Profile Claim", state: "completed" },
          { label: "Privacy Notice", state: noticeRead ? "completed" : "current" },
          { label: "Authorisation", state: submitted ? "completed" : noticeRead ? "current" : "upcoming" },
          { label: "Hosted Payment", state: "upcoming" },
          { label: "Booking", state: "upcoming" }
        ]}
      />

      <section className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Synthetic Student Profile</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-3 text-sm">
          <div className="rounded-lg bg-[#F4F7FB] p-3">
            <dt className="text-xs font-semibold text-[#5E5399]">Institutional Ref</dt>
            <dd className="mt-1 font-mono font-semibold text-[#272968]">SYN-STU-A-001</dd>
          </div>
          <div className="rounded-lg bg-[#F4F7FB] p-3">
            <dt className="text-xs font-semibold text-[#5E5399]">Institution</dt>
            <dd className="mt-1 text-[#272968]">Synthetic Federal University Alpha</dd>
          </div>
          <div className="rounded-lg bg-[#F4F7FB] p-3">
            <dt className="text-xs font-semibold text-[#5E5399]">Eligibility</dt>
            <dd className="mt-1 font-semibold text-[#166534]">Eligible (Synthetic)</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-4 rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">
          Privacy Notice &amp; Voluntary Authorisation (Preview)
        </h2>
        <p className="text-sm leading-6 text-[#333333]">
          Independent partner laboratories collect, process, test, and professionally validate
          specimens. University dashboards default to aggregate small-group-suppressed reporting.
          Full legal privacy notice text remains subject to qualified NDPA counsel sign-off
          (`DEC-019`) prior to Gate B live processing.
        </p>

        <label className="flex min-h-[48px] items-start gap-3 rounded-lg border border-[#DCE2EC] p-3 text-sm">
          <input
            type="checkbox"
            checked={noticeRead}
            onChange={(e) => setNoticeRead(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#3B3E95]"
          />
          <span>I have read the synthetic privacy notice summary and data-handling rights.</span>
        </label>

        <label className="flex min-h-[48px] items-start gap-3 rounded-lg border border-[#DCE2EC] p-3 text-sm">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#3B3E95]"
          />
          <span>
            I acknowledge this is a synthetic UI preview (zero real clinical consent or data is
            transmitted in Phase 8).
          </span>
        </label>

        {submitted ? (
          <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm text-[#166534]">
            <p className="font-semibold">Synthetic authorisation preview recorded locally.</p>
            <Link
              href="/student/appointments"
              className="mt-2 inline-flex min-h-[44px] items-center font-semibold text-[#1D6F77] underline"
            >
              Proceed to Appointment Selection →
            </Link>
          </div>
        ) : (
          <button
            type="button"
            disabled={!noticeRead || !consentChecked}
            onClick={() => setSubmitted(true)}
            className="min-h-[48px] rounded-lg bg-[#3B3E95] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#333333]"
          >
            Confirm Synthetic Authorisation
          </button>
        )}
      </section>
    </WorkspaceShell>
  );
}
