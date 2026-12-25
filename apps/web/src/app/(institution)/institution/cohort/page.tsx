"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { StepProgress } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { INSTITUTION_NAV, SYN_COHORT_ROWS } from "@/lib/synthetic-fixtures";

export default function InstitutionCohortPage() {
  const [step, setStep] = useState<"upload" | "dry-run" | "preview">("upload");

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Cohort Coordination"
      description="Coordinate student onboarding via validated CSV dry-run imports and track aggregate completion by academic unit with small-group suppression."
      navItems={INSTITUTION_NAV}
    >
      <section className="space-y-4 rounded-xl border border-[#DCE2EC] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#272968]">Synthetic CSV Roster Import Wizard (M04)</h2>
            <p className="mt-0.5 text-sm text-[#333333]">
              Preview-only workflow: dry-run validates headers, duplicates, and matric format without
              writing real student records.
            </p>
          </div>
          <StatusChip label="Dry-Run Only" tone="teal" />
        </div>

        <StepProgress
          steps={[
            { label: "Upload CSV", state: step === "upload" ? "current" : "completed" },
            { label: "Dry-Run Validate", state: step === "dry-run" ? "current" : step === "preview" ? "completed" : "upcoming" },
            { label: "Resolve Duplicates", state: step === "preview" ? "current" : "upcoming" },
            { label: "Commit (Gate B)", state: "upcoming" },
            { label: "Audit Receipt", state: "upcoming" }
          ]}
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => setStep("dry-run")}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            Simulate Dry-Run Validation
          </button>
          <button
            type="button"
            onClick={() => setStep("preview")}
            disabled={step === "upload"}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Inspect Diff Summary
          </button>
          <button
            type="button"
            onClick={() => setStep("upload")}
            className="min-h-[44px] rounded-lg border border-[#DCE2EC] px-4 py-2 text-sm font-semibold text-[#333333] hover:bg-[#F4F7FB] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            Reset Preview
          </button>
        </div>

        {step !== "upload" ? (
          <div className="rounded-lg border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]">
            {step === "dry-run" ? (
              <p>
                <strong>Dry-Run Result (Synthetic):</strong> 209 rows parsed, 206 valid, 2
                duplicate matric codes flagged, 1 malformed email (<code>.invalid</code> format
                required in staging). Zero database mutations committed.
              </p>
            ) : (
              <p>
                <strong>Diff Summary (Synthetic):</strong> 206 new onboarding stubs ready once Gate
                B opens; 3 rows quarantined for institutional administrator review.
              </p>
            )}
          </div>
        ) : null}
      </section>

      <DataTable
        caption="Aggregate Cohort Breakdown (k >= 5 Suppression Enforced)"
        rows={SYN_COHORT_ROWS}
        searchPlaceholder="Filter academic unit..."
        searchText={(r) => `${r.faculty} ${r.status}`}
        columns={[
          { key: "faculty", header: "Academic Unit", sortValue: (r) => r.faculty, render: (r) => <span className="font-medium text-[#272968]">{r.faculty}</span> },
          { key: "enrolled", header: "Enrolled", sortValue: (r) => r.enrolled, render: (r) => <span className="font-mono">{r.enrolled}</span> },
          {
            key: "completed",
            header: "Completed",
            render: (r) => (
              <span className="font-mono text-[#1D6F77]">
                {r.completed === null ? "Suppressed (< 5)" : r.completed}
              </span>
            )
          },
          {
            key: "pending",
            header: "Pending",
            render: (r) => (
              <span className="font-mono">
                {r.pending === null ? "Suppressed (< 5)" : r.pending}
              </span>
            )
          },
          {
            key: "status",
            header: "Privacy Status",
            render: (r) => (
              <StatusChip
                label={r.status}
                tone={r.completed === null ? "purple" : "success"}
              />
            )
          }
        ]}
      />
    </WorkspaceShell>
  );
}
