"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiPost, formatApiError } from "@/lib/api-client";
import { LAB_NAV } from "@/lib/synthetic-fixtures";

const CHECKIN_ROWS = [
  { id: "ci-1", pass: "SYN-PASS-101", studentRef: "SYN-STU-A-001", window: "09:00–10:00 WAT", status: "Expected" },
  { id: "ci-2", pass: "SYN-PASS-102", studentRef: "SYN-STU-A-002", window: "10:00–11:00 WAT", status: "Checked In" }
];

export default function LabCheckInPage() {
  const [targetId, setTargetId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function recordCheckIn() {
    if (!targetId.trim()) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await apiPost(`/api/v1/lab/orders/${encodeURIComponent(targetId.trim())}/check-in`, {
        identityVerified: true
      });
      setMessage("Order check-in verified via server API.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function recordAttendance() {
    if (!targetId.trim()) return;
    setBusy(true);
    setMessage(null);
    setError(null);
    try {
      await apiPost(`/api/v1/lab/appointments/${encodeURIComponent(targetId.trim())}/attendance`, {
        status: "attended"
      });
      setMessage("Appointment attendance recorded.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Check-In Queue"
      description="Verify arrival identity strictly against assigned institutional appointments before issuing pseudonymised specimen codes."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />

      <section className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <h2 className="text-sm font-semibold text-[#272968]">Order Check-In / Attendance Action</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={targetId}
            onChange={(e) => setTargetId(e.target.value)}
            placeholder="Synthetic order or appointment UUID"
            className="min-h-[44px] min-w-[220px] flex-1 rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          />
          <button
            type="button"
            disabled={busy || !targetId.trim()}
            onClick={() => void recordCheckIn()}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white disabled:opacity-50"
          >
            Check In Order
          </button>
          <button
            type="button"
            disabled={busy || !targetId.trim()}
            onClick={() => void recordAttendance()}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 text-xs font-semibold text-[#3B3E95] disabled:opacity-50"
          >
            Mark Attended
          </button>
        </div>
        {message ? <p role="status" className="text-xs font-semibold text-[#166534]">{message}</p> : null}
        {error ? <p role="alert" className="text-xs font-semibold text-[#991B1B]">{error.message}</p> : null}
      </section>

      <DataTable
        caption="Synthetic Arrival & Identity Verification Queue"
        rows={CHECKIN_ROWS}
        searchPlaceholder="Filter pass or ref..."
        searchText={(r) => `${r.pass} ${r.studentRef} ${r.status}`}
        columns={[
          { key: "pass", header: "Pass", sortValue: (r) => r.pass, render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.pass}</span> },
          { key: "ref", header: "Synthetic Ref", render: (r) => <span className="font-mono">{r.studentRef}</span> },
          { key: "window", header: "Slot Window", render: (r) => r.window },
          { key: "status", header: "Status", render: (r) => <StatusChip label={r.status} tone={r.status === "Checked In" ? "success" : "teal"} /> }
        ]}
      />
    </WorkspaceShell>
  );
}
