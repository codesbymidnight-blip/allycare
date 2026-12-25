"use client";

import { useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { API_BASE, apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { INSTITUTION_NAV } from "@/lib/synthetic-fixtures";

interface ExportJobRow {
  readonly id: string;
  readonly code: string;
  readonly report: string;
  readonly format: string;
  readonly watermark: string;
  readonly status: string;
}

const INITIAL_EXPORTS: readonly ExportJobRow[] = [
  { id: "exp-1", code: "EXP-SYN-901", report: "Cohort Completion Summary (Aggregate)", format: "CSV", watermark: "SYNTHETIC DEMO", status: "Ready (Expires 15m)" },
  { id: "exp-2", code: "EXP-SYN-902", report: "Fee Allocation Summary (Outcome-Independent)", format: "CSV", watermark: "SYNTHETIC DEMO", status: "Re-Auth Verified" }
];

export default function InstitutionReportsPage() {
  const [exportsList, setExportsList] = useState<ExportJobRow[]>([...INITIAL_EXPORTS]);
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [studentId, setStudentId] = useState("");
  const [purpose, setPurpose] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function requestExport() {
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await apiPost<{ jobId?: string; id?: string; status?: string }>("/api/v1/exports", {
        reportType: "cohort_aggregate_csv"
      });
      const jobId = res?.jobId ?? res?.id ?? `EXP-${Date.now()}`;
      setExportsList((prev) => [
        {
          id: jobId,
          code: jobId,
          report: "Cohort Completion Summary (Aggregate)",
          format: "CSV",
          watermark: "SYNTHETIC DEMO",
          status: res?.status ?? "Queued"
        },
        ...prev
      ]);
      setFeedback(`Export job ${jobId} requested (dual-point AuthZ enforced on download).`);
    } catch (err) {
      setError(formatApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  async function requestClinicalView() {
    if (!studentId.trim() || !purpose) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiGet(
        `/api/v1/institution/students/${encodeURIComponent(studentId.trim())}/clinical-view?purpose=${encodeURIComponent(purpose)}`
      );
      setFeedback("FR-050 purpose-declared view authorised and audited.");
      setUnlockOpen(false);
    } catch (err) {
      setError(formatApiError(err).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Reports & Exports"
      description="Request dual-checked aggregate exports and review governance requirements for exceptional purpose-declared student-level access (FR-050)."
      navItems={INSTITUTION_NAV}
    >
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <div className="text-sm text-[#333333]">
          <strong className="text-[#272968]">Request Watermarked Aggregate Export (FR-051):</strong>{" "}
          Download re-verifies your live role and membership before releasing CSV bytes.
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void requestExport()}
          className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-xs font-semibold text-white hover:bg-[#272968] disabled:opacity-50"
        >
          {busy ? "Requesting..." : "Request Cohort CSV"}
        </button>
      </section>

      {feedback ? <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      {error ? <p role="alert" className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-semibold text-[#991B1B]">{error}</p> : null}

      <DataTable
        caption="Dual-Checked Async Export Center (FR-051)"
        rows={exportsList}
        searchPlaceholder="Filter export code or report..."
        searchText={(e) => `${e.code} ${e.report} ${e.status}`}
        columns={[
          { key: "code", header: "Export ID", render: (e) => <span className="font-mono font-semibold text-[#272968]">{e.code}</span> },
          { key: "report", header: "Report", render: (e) => e.report },
          { key: "format", header: "Format", render: (e) => <StatusChip label={e.format} tone="teal" /> },
          { key: "wm", header: "Watermark", render: (e) => <span className="font-mono text-xs text-[#5E5399]">{e.watermark}</span> },
          {
            key: "st",
            header: "Status / Action",
            render: (e) => (
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip label={e.status} tone="success" />
                {!e.id.startsWith("exp-") ? (
                  <a
                    href={`${API_BASE}/api/v1/exports/${encodeURIComponent(e.id)}/download`}
                    className="text-xs font-semibold text-[#1D6F77] underline"
                  >
                    Download
                  </a>
                ) : null}
              </div>
            )
          }
        ]}
      />

      <section className="rounded-xl border border-[#C8B2E6] bg-[#F3EEFA] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-[#272968]">Student-Level Access Gate (FR-050)</h2>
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
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968]"
          >
            Open FR-050 Unlock Form
          </button>
        </div>
      </section>

      <ModalDrawer
        open={unlockOpen}
        title="FR-050 Purpose-Declared Access"
        variant="modal"
        onClose={() => setUnlockOpen(false)}
      >
        <div className="space-y-4 text-sm text-[#333333]">
          <p className="rounded-lg border border-[#C8B2E6] bg-[#F3EEFA] p-3 text-xs text-[#6B3FA0]">
            Server enforces UNI_CLINICAL_AUTH_VIEWER + MFA + append-only audit log entry.
          </p>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Synthetic Student UUID</span>
            <input
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="01950000-0000-7000-8000-..."
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Documented Lawful Purpose</span>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm text-[#333333]"
            >
              <option value="">Select permitted purpose...</option>
              <option value="student_support_followup">Student welfare support follow-up</option>
              <option value="scheduling_reconciliation">Appointment attendance reconciliation</option>
              <option value="authorised_appeal">Authorised appeal review</option>
            </select>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setUnlockOpen(false)}
              className="min-h-[44px] rounded-lg border border-[#DCE2EC] px-4 py-2 text-sm font-semibold text-[#333333]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy || !studentId.trim() || !purpose}
              onClick={() => void requestClinicalView()}
              className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              Request Access
            </button>
          </div>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
