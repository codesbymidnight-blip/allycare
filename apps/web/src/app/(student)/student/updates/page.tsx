"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { STUDENT_NAV } from "@/lib/synthetic-fixtures";

interface ReleasedResult {
  readonly id?: string;
  readonly stage?: string;
  readonly outcome?: string;
  readonly releasedAtUtc?: string;
}

export default function StudentUpdatesPage() {
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [results, setResults] = useState<ReleasedResult[]>([]);
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [ticketCategory, setTicketCategory] = useState<"general_support" | "clinical_appeal">("general_support");
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketStatus, setTicketStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<ReleasedResult[] | { items?: ReleasedResult[] }>(
        "/api/v1/student/results"
      );
      setResults(Array.isArray(payload) ? payload : (payload.items ?? []));
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setResults([]);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitTicket(e: FormEvent) {
    e.preventDefault();
    if (!ticketMessage.trim()) return;
    setBusy(true);
    setTicketStatus(null);
    setError(null);
    try {
      await apiPost("/api/v1/support/tickets", {
        category: ticketCategory,
        subject: ticketCategory === "clinical_appeal" ? "Confidential review request" : "Student support inquiry",
        description: ticketMessage.trim()
      });
      setTicketMessage("");
      setTicketStatus("Request submitted securely. Clinical appeals route exclusively to QA/clinical reviewers.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Updates & Appeals"
      description="Track programme status milestones, review non-stigmatising clinical guidance, and submit confidential support or confirmatory review requests."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void load()}
      />

      <section className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Status Timeline &amp; Released Updates</h2>
        {results.length > 0 ? (
          <ul className="mt-4 space-y-3 text-sm">
            {results.map((r, i) => (
              <li key={r.id ?? i} className="rounded-lg border border-[#DCE2EC] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#272968]">{r.stage ?? "Screening Update"}</span>
                  <StatusChip
                    label={r.outcome ?? "Released"}
                    tone={r.outcome === "presumptive_positive" ? "presumptive" : "success"}
                  />
                </div>
                {r.releasedAtUtc ? (
                  <p className="mt-1 text-xs text-[#5E5399]">
                    Released: {new Date(r.releasedAtUtc).toLocaleString()}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <ol className="mt-4 space-y-3 border-l-2 border-[#C9C2E6] pl-4 text-sm">
            <li>
              <StatusChip label="Completed" tone="success" />{" "}
              <strong className="ml-2 text-[#272968]">Cohort Record Matched</strong>
              <p className="mt-1 text-xs text-[#5E5399]">Synthetic fixture · 2026-12-24</p>
            </li>
            <li>
              <StatusChip label="In Progress" tone="purple" />{" "}
              <strong className="ml-2 text-[#272968]">Authorisation &amp; Slot Selection</strong>
              <p className="mt-1 text-xs text-[#5E5399]">Complete onboarding before collection</p>
            </li>
            <li>
              <StatusChip label="Upcoming" tone="neutral" />{" "}
              <strong className="ml-2 text-[#272968]">Laboratory Review &amp; Release</strong>
              <p className="mt-1 text-xs text-[#5E5399]">Managed independently by partner lab</p>
            </li>
          </ol>
        )}
      </section>

      <PresumptivePositiveCard />

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
        <h2 className="text-base font-semibold text-[#272968]">Confidential Support &amp; Appeals</h2>
        <p className="text-sm leading-6 text-[#333333]">
          Result dispute appeals are strictly hidden from general operations support desks at both
          API and database RLS layers and routed exclusively to authorised QA / clinical reviewers.
        </p>
        {ticketStatus ? (
          <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#166534]">
            {ticketStatus}
          </p>
        ) : null}
        <form className="space-y-3" onSubmit={submitTicket}>
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-[#272968]">Request Type</span>
            <select
              value={ticketCategory}
              onChange={(e) => setTicketCategory(e.target.value as "general_support" | "clinical_appeal")}
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
            >
              <option value="general_support">General support / appointment inquiry</option>
              <option value="clinical_appeal">Confidential clinical review / appeal</option>
            </select>
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-semibold text-[#272968]">Message</span>
            <textarea
              rows={3}
              required
              value={ticketMessage}
              onChange={(e) => setTicketMessage(e.target.value)}
              placeholder="Do not include real personal health information in synthetic mode..."
              className="w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !ticketMessage.trim()}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] disabled:opacity-50"
          >
            {busy ? "Submitting..." : "Submit Request"}
          </button>
        </form>
      </section>
    </WorkspaceShell>
  );
}
