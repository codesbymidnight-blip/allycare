"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { LAB_NAV } from "@/lib/synthetic-fixtures";

interface ReferralRow {
  readonly id: string;
  readonly refCode: string;
  readonly specimen: string;
  readonly method: string;
  readonly targetLab: string;
  readonly status: string;
}

const PREVIEW_REFERRALS: readonly ReferralRow[] = [
  { id: "ref-1", refCode: "SYN-REF-401", specimen: "SYN-SPEC-1042", method: "GC-MS", targetLab: "LAB-SYN-CONF", status: "In Transit" },
  { id: "ref-2", refCode: "SYN-REF-402", specimen: "SYN-SPEC-1033", method: "LC-MS/MS", targetLab: "LAB-SYN-CONF", status: "Pending Verification" }
];

interface RawReferral {
  readonly id?: string;
  readonly orderId?: string;
  readonly specimenCode?: string;
  readonly method?: string;
  readonly status?: string;
}

export default function LabReferralsPage() {
  const [rows, setRows] = useState<readonly ReferralRow[]>(PREVIEW_REFERRALS);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [orderId, setOrderId] = useState("");
  const [confOutcome, setConfOutcome] = useState("negative");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawReferral[] | { items?: RawReferral[] }>("/api/v1/lab/referrals");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      setRows(
        list.map((r, i) => ({
          id: r.id ?? r.orderId ?? `ref-live-${i}`,
          refCode: r.id ?? `REF-${i + 1}`,
          specimen: r.specimenCode ?? r.orderId ?? "—",
          method: r.method ?? "GC-MS / LC-MS/MS",
          targetLab: "Confirmatory Reference Lab",
          status: r.status ?? "Pending"
        }))
      );
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setRows(PREVIEW_REFERRALS);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function submitConfirmatoryDraft() {
    if (!orderId.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost(`/api/v1/lab/referrals/${encodeURIComponent(orderId.trim())}/results/draft`, {
        outcome: confOutcome
      });
      setFeedback("Confirmatory draft result saved for reference lab MLS review.");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Confirmatory Referrals"
      description="Track presumptive positive screens referred to accredited independent confirmatory reference laboratories (GC-MS / LC-MS/MS)."
      navItems={LAB_NAV}
    >
      <SyntheticClinicalNotice />
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void load()}
      />

      <section className="space-y-2 rounded-xl border border-[#DCE2EC] bg-white p-4">
        <h2 className="text-sm font-semibold text-[#272968]">Record Confirmatory Draft Result</h2>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={orderId}
            onChange={(e) => setOrderId(e.target.value)}
            placeholder="Referral order UUID"
            className="min-h-[44px] min-w-[200px] flex-1 rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          />
          <select
            aria-label="Confirmatory result outcome"
            value={confOutcome}
            onChange={(e) => setConfOutcome(e.target.value)}
            className="min-h-[44px] rounded-lg border border-[#6E7C91] bg-white px-3 text-sm"
          >
            <option value="negative">negative</option>
            <option value="confirmed_positive">confirmed_positive</option>
            <option value="inconclusive">inconclusive</option>
          </select>
          <button
            type="button"
            disabled={busy || !orderId.trim()}
            onClick={() => void submitConfirmatoryDraft()}
            className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 text-xs font-semibold text-white disabled:opacity-50"
          >
            Save Confirmatory Draft
          </button>
        </div>
        {feedback ? <p role="status" className="text-xs font-semibold text-[#166534]">{feedback}</p> : null}
      </section>

      <DataTable
        caption="Confirmatory Referral Tracking"
        rows={rows}
        columns={[
          { key: "ref", header: "Referral ID", render: (r) => <span className="font-mono font-semibold text-[#272968]">{r.refCode}</span> },
          { key: "sp", header: "Specimen", render: (r) => <span className="font-mono">{r.specimen}</span> },
          { key: "method", header: "Method", render: (r) => <StatusChip label={r.method} tone="purple" /> },
          { key: "lab", header: "Reference Lab", render: (r) => r.targetLab },
          { key: "st", header: "Status", render: (r) => <StatusChip label={r.status} tone="presumptive" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
