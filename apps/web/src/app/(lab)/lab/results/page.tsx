"use client";

import { useState } from "react";
import { PresumptivePositiveCard } from "@/components/presumptive-positive-card";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiPost, formatApiError } from "@/lib/api-client";
import { LAB_NAV, SYN_LAB_RESULTS } from "@/lib/synthetic-fixtures";

export default function LabResultsPage() {
  const [targetId, setTargetId] = useState("");
  const [outcome, setOutcome] = useState("negative");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function callAction(kind: "draft" | "authorise" | "amend") {
    if (!targetId.trim()) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      const id = encodeURIComponent(targetId.trim());
      if (kind === "draft") {
        await apiPost(`/api/v1/lab/orders/${id}/results/draft`, { outcome });
        setMessage(`Draft result (${outcome}) recorded for MLS review.`);
      } else if (kind === "authorise") {
        await apiPost(`/api/v1/lab/results/${id}/authorise`, { decision: "authorise" });
        setMessage("MLS authorisation submitted (server verifies credential expiry + MFA + SoD).");
      } else {
        await apiPost(`/api/v1/lab/results/${id}/amendments`, {
          outcome,
          reason: reason.trim() || "Synthetic correction test"
        });
        setMessage("Versioned amendment submitted (original result preserved immutably).");
      }
    } catch (err) {
      setError(formatApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="MLS Review Queue"
      description="Draft entry is strictly separated from MLS professional authorisation. Preliminary immunoassay positives route to confirmatory testing with calm non-punitive wording."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <h2 className="text-sm font-semibold text-[#272968]">Synthetic Draft / Authorise / Amendment Controls</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            placeholder="Order UUID (draft) or Result UUID"
            className="min-h-[44px] min-w-[200px] flex-1 rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          />
          <select
            aria-label="Result outcome taxonomy"
            value={outcome}
            onChange={(e) => setOutcome(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          >
            <option value="negative">negative</option>
            <option value="presumptive_positive">presumptive_positive</option>
            <option value="invalid">invalid</option>
            <option value="inconclusive">inconclusive</option>
          </select>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Amendment reason"
            className="min-h-[44px] min-w-[160px] rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy || !targetId.trim()} onClick={() => void callAction("draft")} className="min-h-[44px] rounded-lg border border-[#3B3E95] px-3 text-xs font-semibold text-[#3B3E95] disabled:opacity-50">
            Save Draft
          </button>
          <button type="button" disabled={busy || !targetId.trim()} onClick={() => void callAction("authorise")} className="min-h-[44px] rounded-lg bg-[#3B3E95] px-3 text-xs font-semibold text-white disabled:opacity-50">
            MLS Authorise
          </button>
          <button type="button" disabled={busy || !targetId.trim()} onClick={() => void callAction("amend")} className="min-h-[44px] rounded-lg border border-[#6B3FA0] px-3 text-xs font-semibold text-[#6B3FA0] disabled:opacity-50">
            Submit Amendment (v+1)
          </button>
        </div>
        {message ? <p role="status" className="text-xs font-semibold text-[#166534]">{message}</p> : null}
        {error ? <p role="alert" className="text-xs font-semibold text-[#991B1B]">{error}</p> : null}
      </section>

      <DataTable
        caption="Synthetic Result Entry & MLS Authorisation Queue"
        rows={SYN_LAB_RESULTS}
        searchPlaceholder="Filter specimen or outcome..."
        searchText={(r) => `${r.specimenCode} ${r.outcome} ${r.status}`}
        columns={[
          { key: "code", header: "Specimen", sortValue: (r) => r.specimenCode, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.specimenCode}</span> },
          { key: "stage", header: "Stage", render: (r) => r.stage },
          {
            key: "outcome",
            header: "Taxonomy Enum",
            render: (r) => (
              <StatusChip
                label={r.outcome}
                tone={
                  r.outcome === "presumptive_positive"
                    ? "presumptive"
                    : r.outcome === "negative"
                      ? "success"
                      : "purple"
                }
              />
            )
          },
          { key: "control", header: "Control", render: (r) => r.dualControl },
          { key: "status", header: "Queue Status", render: (r) => r.status }
        ]}
      />
      <PresumptivePositiveCard />
    </WorkspaceShell>
  );
}
