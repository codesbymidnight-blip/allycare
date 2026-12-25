"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { OPS_NAV, SYN_FEE_SCHEDULES } from "@/lib/synthetic-fixtures";

export default function OpsFinancePage() {
  const [refundOpen, setRefundOpen] = useState(false);

  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Finance & Ledger"
      description="Inspect configurable basis-point fee schedules (sum = 10,000 bps), balanced immutable double-entry ledger status, and dual-control Maker/Checker refunds."
      navItems={OPS_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Ledger Balance" value="0 kobo" hint="DEBIT == CREDIT verified" badge="Immutable" badgeTone="success" />
        <MetricCard label="Currency Precision" value="BIGINT" hint="Integer kobo (zero floats)" badge="NGN" badgeTone="teal" />
        <MetricCard label="Outcome Dependency" value="NONE" hint="Rule 11: Outcome-independent fees" badge="Locked" badgeTone="purple" />
        <MetricCard label="Live PSP Keys" value="0" hint="Sandbox adapter only pre-Gate B" badge="Safe" badgeTone="neutral" />
      </div>

      <DataTable
        caption="Configurable Outcome-Independent Fee Schedules (M09)"
        rows={SYN_FEE_SCHEDULES}
        columns={[
          { key: "code", header: "Schedule Code", render: (f) => <span className="font-mono font-semibold text-[#272968]">{f.code}</span> },
          { key: "prog", header: "Programme", render: (f) => <span className="font-mono">{f.programme}</span> },
          { key: "gross", header: "Synthetic Gross (NGN)", render: (f) => <span className="font-mono">{f.grossNgn}</span> },
          { key: "lab", header: "Lab (bps)", render: (f) => <span className="font-mono">{f.labBps}</span> },
          { key: "inst", header: "Institution (bps)", render: (f) => <span className="font-mono">{f.instBps}</span> },
          { key: "ap", header: "AP Care (bps)", render: (f) => <span className="font-mono">{f.apCareBps}</span> },
          { key: "tax", header: "Tax/Fee (bps)", render: (f) => <span className="font-mono">{f.taxBps}</span> },
          { key: "check", header: "Total Check", render: (f) => <StatusChip label={f.sumCheck} tone="success" /> }
        ]}
      />

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#DCE2EC] bg-white p-5">
        <div>
          <h2 className="text-base font-semibold text-[#272968]">Dual-Control Maker/Checker Refunds</h2>
          <p className="mt-1 text-sm text-[#333333]">
            Completed ledger entries are never edited or deleted. Refunds post reversing balanced
            entries after an independent Checker approves the Maker&apos;s request.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setRefundOpen(true)}
          className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
        >
          Preview Refund Workflow
        </button>
      </section>

      <ModalDrawer
        open={refundOpen}
        title="Maker/Checker Refund Preview (Synthetic)"
        variant="modal"
        onClose={() => setRefundOpen(false)}
      >
        <div className="space-y-3 text-sm text-[#333333]">
          <p className="rounded-lg border border-[#99DADF] bg-[#E6F6F7] p-3 text-xs text-[#1D6F77]">
            Synthetic preview only — no live payment gateway call or ledger posting is executed.
          </p>
          <p><strong>Step 1 (Maker):</strong> Submits refund reason and kobo amount against a verified sandbox receipt.</p>
          <p><strong>Step 2 (Checker != Maker):</strong> Independently approves or rejects; self-approval is rejected by API and DB constraint.</p>
          <p><strong>Step 3 (Ledger):</strong> Posts immutable reversing entries preserving original transaction history.</p>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={() => setRefundOpen(false)}
              className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968]"
            >
              Done
            </button>
          </div>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
