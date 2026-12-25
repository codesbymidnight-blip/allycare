"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { StepProgress } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPatch, apiPost, createIdempotencyKey, formatApiError } from "@/lib/api-client";
import { STUDENT_NAV } from "@/lib/synthetic-fixtures";

interface PrivacyNotice {
  readonly id?: string;
  readonly version?: number | string;
  readonly title?: string;
  readonly summary?: string;
}

export default function StudentOnboardingPage() {
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [notice, setNotice] = useState<PrivacyNotice | null>(null);
  const [noticeRead, setNoticeRead] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [claimRef, setClaimRef] = useState("");
  const [accommodationNote, setAccommodationNote] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadNotice = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<PrivacyNotice>("/api/v1/student/privacy-notice/active");
      setNotice(payload);
      setMode("live");
    } catch (err) {
      const formatted = formatApiError(err);
      setError({ message: formatted.message, correlationId: formatted.correlationId });
      setNotice(null);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void loadNotice();
  }, [loadNotice]);

  async function handleClaim() {
    if (!claimRef.trim()) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await apiPost("/api/v1/student/claim", { institutionalRef: claimRef.trim() });
      setFeedback("Cohort record claim submitted to server.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleAuthorise() {
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      if (mode === "live" && notice?.id) {
        await apiPost(
          "/api/v1/student/authorisations",
          {
            privacyNoticeId: notice.id,
            consentGranted: true
          },
          { idempotencyKey: createIdempotencyKey() }
        );
      }
      setSubmitted(true);
      setFeedback(
        mode === "live"
          ? "Voluntary authorisation recorded with append-only audit receipt."
          : "Synthetic authorisation preview recorded locally (API offline or signed out)."
      );
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleAccommodationSave() {
    if (!accommodationNote.trim()) return;
    setBusy(true);
    setError(null);
    setFeedback(null);
    try {
      await apiPatch("/api/v1/student/accommodations", { note: accommodationNote.trim() });
      setFeedback("Accessibility/scheduling accommodation preference saved.");
      setAccommodationNote("");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Onboarding & Consent"
      description="Confirm your synthetic profile details, review the institution's privacy notice, and record your voluntary authorisation before booking an appointment."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void loadNotice()}
      />

      {feedback ? (
        <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-sm text-[#166534]">
          {feedback}
        </p>
      ) : null}

      <StepProgress
        steps={[
          { label: "Profile Claim", state: "completed" },
          { label: "Privacy Notice", state: noticeRead ? "completed" : "current" },
          { label: "Authorisation", state: submitted ? "completed" : noticeRead ? "current" : "upcoming" },
          { label: "Hosted Payment", state: "upcoming" },
          { label: "Booking", state: "upcoming" }
        ]}
      />

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Cohort Claim &amp; Profile</h2>
        <div className="flex flex-wrap gap-3">
          <label className="min-w-[240px] flex-1">
            <span className="sr-only">Institutional student reference</span>
            <input
              type="text"
              value={claimRef}
              onChange={(e) => setClaimRef(e.target.value)}
              placeholder="e.g. SYN-STU-A-001 (POST /api/v1/student/claim)"
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 text-sm text-[#333333]"
            />
          </label>
          <button
            type="button"
            disabled={busy || !claimRef.trim()}
            onClick={() => void handleClaim()}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] disabled:opacity-50"
          >
            Claim Record
          </button>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">
          {notice?.title ?? "Privacy Notice & Voluntary Authorisation"}
          {notice?.version ? ` (v${notice.version})` : ""}
        </h2>
        <p className="text-sm leading-6 text-[#333333]">
          {notice?.summary ??
            "Independent partner laboratories collect, process, test, and professionally validate specimens. University dashboards default to aggregate small-group-suppressed reporting. Full legal privacy notice text remains subject to qualified NDPA counsel sign-off (DEC-019) prior to Gate B live processing."}
        </p>

        <label className="flex min-h-[48px] items-start gap-3 rounded-lg border border-[#DCE2EC] p-3 text-sm">
          <input
            type="checkbox"
            checked={noticeRead}
            onChange={(e) => setNoticeRead(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#3B3E95]"
          />
          <span>I have read the active privacy notice summary and data-handling rights.</span>
        </label>

        <label className="flex min-h-[48px] items-start gap-3 rounded-lg border border-[#DCE2EC] p-3 text-sm">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 h-5 w-5 accent-[#3B3E95]"
          />
          <span>
            I confirm voluntary authorisation strictly within this synthetic environment (zero real
            clinical data).
          </span>
        </label>

        {submitted ? (
          <div className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-4 text-sm text-[#166534]">
            <p className="font-semibold">Authorisation step complete.</p>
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
            disabled={busy || !noticeRead || !consentChecked}
            onClick={() => void handleAuthorise()}
            className="min-h-[48px] rounded-lg bg-[#3B3E95] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#CBD5E1] disabled:text-[#333333]"
          >
            {busy ? "Submitting..." : "Confirm Authorisation"}
          </button>
        )}
      </section>

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Scheduling Accommodations</h2>
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={accommodationNote}
            onChange={(e) => setAccommodationNote(e.target.value)}
            placeholder="Optional accessibility note (PATCH /api/v1/student/accommodations)"
            className="min-h-[44px] min-w-[240px] flex-1 rounded-lg border border-[#6E7C91] bg-white px-3 text-sm text-[#333333]"
          />
          <button
            type="button"
            disabled={busy || !accommodationNote.trim()}
            onClick={() => void handleAccommodationSave()}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] disabled:opacity-50"
          >
            Save Note
          </button>
        </div>
      </section>
    </WorkspaceShell>
  );
}
