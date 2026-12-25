"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { StepProgress } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { INSTITUTION_NAV, SYN_COHORT_ROWS } from "@/lib/synthetic-fixtures";

export default function InstitutionCohortPage() {
  const [step, setStep] = useState<"upload" | "dry-run" | "preview">("upload");
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [csvText, setCsvText] = useState("matricNo,displayName,email\nSYN-001,Synthetic Student,syn.demo@example.invalid");
  const [resultNote, setResultNote] = useState<string | null>(null);
  const [studentCount, setStudentCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  const loadCohort = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<unknown[] | { items?: unknown[] }>("/api/v1/institution/cohorts/students");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setStudentCount(list.length);
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setStudentCount(null);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void loadCohort();
  }, [loadCohort]);

  async function runImport(importMode: "dry_run" | "commit") {
    setBusy(true);
    setError(null);
    setResultNote(null);
    try {
      if (mode === "live") {
        await apiPost("/api/v1/institution/imports", {
          mode: importMode,
          csvContent: csvText
        });
        setResultNote(`Server import (${importMode}) completed under CSV formula-injection guard.`);
      } else {
        setResultNote(
          importMode === "dry_run"
            ? "Synthetic dry-run simulated: 209 rows parsed, 206 valid, 2 duplicates flagged, 1 malformed email. Zero DB mutations."
            : "Commit mode requires live authenticated UNI_PROG_ADMIN session."
        );
      }
      setStep(importMode === "dry_run" ? "dry-run" : "preview");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Cohort Coordination"
      description="Coordinate student onboarding via validated CSV dry-run imports and track aggregate completion by academic unit with small-group suppression."
      navItems={INSTITUTION_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void loadCohort()}
        detail={
          studentCount !== null
            ? `Live API connected — ${studentCount} cohort record(s) visible in active tenant.`
            : undefined
        }
      />

      <section className="space-y-4 rounded-xl border border-[#DCE2EC] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#272968]">CSV Roster Import Wizard (M04)</h2>
            <p className="mt-0.5 text-sm text-[#333333]">
              Dry-run validates headers, duplicates, and formula-injection guards before committing
              synthetic cohort stubs.
            </p>
          </div>
          <StatusChip label={mode === "live" ? "API Wired" : "Dry-Run Preview"} tone="teal" />
        </div>

        <StepProgress
          steps={[
            { label: "Upload CSV", state: step === "upload" ? "current" : "completed" },
            { label: "Dry-Run Validate", state: step === "dry-run" ? "current" : step === "preview" ? "completed" : "upcoming" },
            { label: "Resolve Duplicates", state: step === "preview" ? "current" : "upcoming" },
            { label: "Commit (Synthetic)", state: "upcoming" },
            { label: "Audit Receipt", state: "upcoming" }
          ]}
        />

        <label className="block space-y-1 text-xs">
          <span className="font-semibold text-[#272968]">Synthetic CSV Payload</span>
          <textarea
            rows={3}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-[#6E7C91] bg-white p-2 font-mono text-xs text-[#333333]"
          />
        </label>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void runImport("dry_run")}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] disabled:opacity-50"
          >
            Run Dry-Run Validation
          </button>
          <button
            type="button"
            disabled={busy || step === "upload"}
            onClick={() => void runImport("commit")}
            className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] disabled:opacity-50"
          >
            Commit Synthetic Batch
          </button>
        </div>

        {resultNote ? (
          <div role="status" className="rounded-lg border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]">
            {resultNote}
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
          { key: "completed", header: "Completed", render: (r) => <span className="font-mono text-[#1D6F77]">{r.completed === null ? "Suppressed (< 5)" : r.completed}</span> },
          { key: "pending", header: "Pending", render: (r) => <span className="font-mono">{r.pending === null ? "Suppressed (< 5)" : r.pending}</span> },
          { key: "status", header: "Privacy Status", render: (r) => <StatusChip label={r.status} tone={r.completed === null ? "purple" : "success"} /> }
        ]}
      />
    </WorkspaceShell>
  );
}
