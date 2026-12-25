"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { INSTITUTION_NAV } from "@/lib/synthetic-fixtures";

const EXPORT_JOBS = [
  { id: "exp-1", code: "EXP-SYN-901", report: "Cohort Completion Summary (Aggregate)", format: "CSV", watermark: "SYNTHETIC DEMO", status: "Ready (Expires 15m)" },
  { id: "exp-2", code: "EXP-SYN-902", report: "Fee Allocation Summary (Outcome-Independent)", format: "CSV", watermark: "SYNTHETIC DEMO", status: "Re-Auth Verified" }
] as const;

export default function InstitutionReportsPage() {
  const [unlockOpen, setUnlockOpen] = useState(false);

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Reports & Exports"
      description="Request dual-checked aggregate exports and review governance requirements for exceptional purpose-declared student-level access (FR-050)."
      navItems={INSTITUTION_NAV}
    >
      <DataTable
        caption="Dual-Checked Async Export Center (FR-051)"
        rows={EXPORT_JOBS}
        searchPlaceholder="Filter export code or report..."
        searchText={(e) => `${e.code} ${e.report} ${e.status}`}
        columns={[
          { key: "code", header: "Export ID", render: (e) => <span className="font-mono font-semibold text-[#272968]">{e.code}</span> },
          { key: "report", header: "Report", render: (e) => e.report },
          { key: "format", header: "Format", render: (e) => <StatusChip label={e.format} tone="teal" /> },
          { key: "wm", header: "Watermark", render: (e) => <span className="font-mono text-xs text-[#5E5399]">{e.watermark}</span> },
          { key: "st", header: "Status", render: (e) => <StatusChip label={e.status} tone="success" /> }
        ]}
      />

      <section className="rounded-xl border border-[#C8B2E6] bg-[#F3EEFA] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#272968]">
                Student-Level Access Gate (FR-050)
              </h2>
              <StatusChip label="Purpose Required" tone="purple" />
            </div>
            <p className="mt-1 text-sm leading-6 text-[#333333]">
              Aggregate reporting is the permanent default. Viewing an individual record requires an
              authorised institutional role, step-up MFA, and a documented lawful purpose recorded in
              the immutable audit log. Disciplinary or adverse action purposes are prohibited.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUnlockOpen(true)}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            Preview FR-050 Unlock Form
          </button>
        </div>
      </section>

      <ModalDrawer
        open={unlockOpen}
        title="FR-050 Purpose-Declared Access (Preview Only)"
        variant="modal"
        onClose={() => setUnlockOpen(false)}
      >
        <div className="space-y-4 text-sm text-[#333333]">
          <p className="rounded-lg border border-[#C8B2E6] bg-[#F3EEFA] p-3 text-xs text-[#6B3FA0]">
            Preview shell only — live student-level unlock requests require active MFA step-up and
            server-side policy checks in Phase 9 / post-Gate B.
          </p>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Documented Lawful Purpose</span>
            <select
              defaultValue=""
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm text-[#333333]"
            >
              <option value="" disabled>
                Select permitted purpose...
              </option>
              <option value="student_support_followup">Student welfare support follow-up</option>
              <option value="scheduling_reconciliation">Appointment attendance reconciliation</option>
              <option value="authorised_appeal">Authorised appeal review</option>
            </select>
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Case Reference &amp; Justification</span>
            <textarea
              rows={3}
              placeholder="Do not enter real student names or identifiers in synthetic preview..."
              className="w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm text-[#333333]"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUnlockOpen(false)}
              className="min-h-[44px] rounded-lg border border-[#DCE2EC] px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-[#F4F7FB]"
            >
              Close Preview
            </button>
          </div>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
