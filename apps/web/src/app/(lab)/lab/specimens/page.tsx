"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiPatch, apiPost, formatApiError } from "@/lib/api-client";
import { LAB_NAV, SYN_SPECIMENS } from "@/lib/synthetic-fixtures";

export default function LabSpecimensPage() {
  const [specimenId, setSpecimenId] = useState("");
  const [eventType, setEventType] = useState("received");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function updateCollection() {
    if (!specimenId.trim()) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await apiPatch(`/api/v1/lab/specimens/${encodeURIComponent(specimenId.trim())}/collection`, {
        status: "collected"
      });
      setMessage("Specimen collection state updated.");
    } catch (err) {
      setError(formatApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function appendCustody() {
    if (!specimenId.trim()) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await apiPost(`/api/v1/lab/specimens/${encodeURIComponent(specimenId.trim())}/custody-events`, {
        eventType
      });
      setMessage(`Append-only CoC event (${eventType}) recorded.`);
    } catch (err) {
      setError(formatApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Specimens & CoC"
      description="Manage pseudonymised specimen intake, rejection/recollection workflows, and append-only Chain-of-Custody (CoC) handoffs."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <h2 className="text-sm font-semibold text-[#272968]">Synthetic Collection &amp; CoC Actions</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={specimenId}
            onChange={(e) => setSpecimenId(e.target.value)}
            placeholder="Synthetic specimen UUID"
            className="min-h-[44px] min-w-[200px] flex-1 rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          />
          <select
            aria-label="Chain-of-custody event type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          >
            <option value="received">received</option>
            <option value="in_transit">in_transit</option>
            <option value="rejected">rejected</option>
          </select>
          <button
            type="button"
            disabled={busy || !specimenId.trim()}
            onClick={() => void updateCollection()}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-3 text-xs font-semibold text-[#3B3E95] disabled:opacity-50"
          >
            Mark Collected
          </button>
          <button
            type="button"
            disabled={busy || !specimenId.trim()}
            onClick={() => void appendCustody()}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            Append CoC Event
          </button>
        </div>
        {message ? <p role="status" className="text-xs font-semibold text-[#166534]">{message}</p> : null}
        {error ? <p role="alert" className="text-xs font-semibold text-[#991B1B]">{error}</p> : null}
      </section>

      <DataTable
        caption="Synthetic Pseudonymised Specimens & Chain-of-Custody Log"
        rows={SYN_SPECIMENS}
        searchPlaceholder="Filter specimen code or state..."
        searchText={(r) => `${r.code} ${r.custodyState} ${r.handler}`}
        columns={[
          { key: "code", header: "Specimen Code", sortValue: (r) => r.code, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.code}</span> },
          { key: "prog", header: "Programme", render: (r) => <span className="font-mono text-xs">{r.programme}</span> },
          {
            key: "state",
            header: "Custody State",
            render: (r) => (
              <StatusChip
                label={r.custodyState}
                tone={
                  r.custodyState.includes("Rejected")
                    ? "warning"
                    : r.custodyState.includes("Confirmatory")
                      ? "presumptive"
                      : "teal"
                }
              />
            )
          },
          { key: "handler", header: "Handler / Note", render: (r) => r.handler },
          { key: "ts", header: "Updated (UTC)", sortValue: (r) => r.updatedAt, render: (r) => <span className="font-mono text-xs text-[#5E5399]">{r.updatedAt}</span> }
        ]}
      />
    </WorkspaceShell>
  );
}
