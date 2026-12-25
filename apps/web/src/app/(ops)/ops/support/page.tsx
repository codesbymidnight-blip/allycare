"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { OPS_NAV } from "@/lib/synthetic-fixtures";

const SUPPORT_QUEUE = [
  { id: "tk-1", code: "SUP-SYN-301", category: "Appointment Reschedule", sla: "2h remaining", status: "Open" },
  { id: "tk-2", code: "SUP-SYN-302", category: "Payment Receipt Inquiry", sla: "4h remaining", status: "In Review" }
] as const;

const DLQ_ITEMS = [
  { id: "dlq-1", code: "NTF-SYN-884", channel: "SMS (DND Safe)", attempts: 3, lastError: "Sandbox timeout", status: "Retry Eligible" }
] as const;

export default function OpsSupportPage() {
  const [bgOpen, setBgOpen] = useState(false);

  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Support & DLQ"
      description="Resolve non-clinical support tickets, retry privacy-safe dead-letter notifications, and submit expiring Break-Glass requests for QA approval."
      navItems={OPS_NAV}
    >
      <DataTable
        caption="Synthetic Support Ticket Queue (M12)"
        rows={SUPPORT_QUEUE}
        searchPlaceholder="Filter ticket ID or category..."
        searchText={(t) => `${t.code} ${t.category} ${t.status}`}
        columns={[
          { key: "code", header: "Ticket", render: (t) => <span className="font-mono font-semibold text-[#272968]">{t.code}</span> },
          { key: "cat", header: "Category", render: (t) => t.category },
          { key: "sla", header: "SLA Window", render: (t) => <span className="text-xs text-[#1D6F77]">{t.sla}</span> },
          { key: "st", header: "Status", render: (t) => <StatusChip label={t.status} tone="teal" /> }
        ]}
      />

      <DataTable
        caption="Communications Dead-Letter Queue (M10 — Privacy-Safe Payloads)"
        rows={DLQ_ITEMS}
        columns={[
          { key: "code", header: "Message ID", render: (d) => <span className="font-mono font-semibold text-[#272968]">{d.code}</span> },
          { key: "ch", header: "Channel", render: (d) => d.channel },
          { key: "att", header: "Attempts", render: (d) => <span className="font-mono">{d.attempts}</span> },
          { key: "err", header: "Last Error", render: (d) => <span className="text-xs">{d.lastError}</span> },
          { key: "st", header: "Action State", render: (d) => <StatusChip label={d.status} tone="purple" /> }
        ]}
      />

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#C8B2E6] bg-[#F3EEFA] p-5">
        <div>
          <h2 className="text-base font-semibold text-[#272968]">Break-Glass Access Request (FR-055)</h2>
          <p className="mt-1 text-sm text-[#333333]">
            Operations holds zero blanket access to clinical records. Emergency access requires a
            time-bounded request independently approved by QA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setBgOpen(true)}
          className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
        >
          Preview Break-Glass Form
        </button>
      </section>

      <ModalDrawer
        open={bgOpen}
        title="Submit Break-Glass Request (Preview)"
        variant="drawer"
        onClose={() => setBgOpen(false)}
      >
        <div className="space-y-4 text-sm text-[#333333]">
          <p className="rounded-lg border border-[#C8B2E6] bg-[#F3EEFA] p-3 text-xs text-[#6B3FA0]">
            Preview only — live Break-Glass workflows require MFA and independent QA approval
            (`Checker != Requester`).
          </p>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Requested Window</span>
            <select className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm">
              <option>15 minutes (Emergency triage)</option>
              <option>30 minutes (Audit incident)</option>
              <option>60 minutes (Max permitted)</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Clinical Incident Reference</span>
            <input
              type="text"
              placeholder="e.g. CAPA-SYN-2026-01"
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Justification</span>
            <textarea
              rows={4}
              placeholder="Explain why non-clinical metadata is insufficient..."
              className="w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm"
            />
          </label>
          <button
            type="button"
            onClick={() => setBgOpen(false)}
            className="min-h-[44px] w-full rounded-lg border border-[#DCE2EC] px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-[#F4F7FB]"
          >
            Close Preview
          </button>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
