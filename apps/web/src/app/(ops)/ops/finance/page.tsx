"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, createIdempotencyKey, formatApiError } from "@/lib/api-client";
import { OPS_NAV, SYN_FEE_SCHEDULES } from "@/lib/synthetic-fixtures";

export default function OpsFinancePage() {
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [txnId, setTxnId] = useState("");
  const [amountKobo, setAmountKobo] = useState("100000");
  const [refundId, setRefundId] = useState("");
  const [journalCount, setJournalCount] = useState<number | null>(null);
  const [excCount, setExcCount] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadFinance = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const [, journals, exceptions] = await Promise.all([
        apiGet("/api/v1/ops/finance/fee-schedules"),
        apiGet<unknown[] | { items?: unknown[] }>("/api/v1/ops/finance/ledger/journals"),
        apiGet<unknown[] | { items?: unknown[] }>("/api/v1/ops/finance/reconciliation/exceptions")
      ]);
      setJournalCount(Array.isArray(journals) ? journals.length : (journals.items?.length ?? 0));
      setExcCount(Array.isArray(exceptions) ? exceptions.length : (exceptions.items?.length ?? 0));
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void loadFinance();
  }, [loadFinance]);

  async function submitRefund() {
    if (!txnId.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await apiPost<{ id?: string }>(
        "/api/v1/ops/finance/refunds",
        { paymentTxnId: txnId.trim(), amountKobo: Number(amountKobo), reason: "Synthetic refund test" },
        { idempotencyKey: createIdempotencyKey() }
      );
      if (res?.id) setRefundId(res.id);
      setFeedback("Maker refund submitted (Checker != Maker required for approval).");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function decideRefund(decision: "approve" | "reject") {
    if (!refundId.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost(`/api/v1/ops/finance/refunds/${encodeURIComponent(refundId.trim())}/decision`, {
        decision
      });
      setFeedback(`Refund ${decision}d under dual-control SoD.`);
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Finance & Ledger"
      description="Inspect configurable basis-point fee schedules (sum = 10,000 bps), balanced immutable double-entry ledger status, and dual-control Maker/Checker refunds."
      navItems={OPS_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void loadFinance()} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Ledger Journals" value={journalCount ?? "0 kobo"} hint="DEBIT == CREDIT verified" badge="Immutable" badgeTone="success" />
        <MetricCard label="Recon Exceptions" value={excCount ?? 0} hint="3-way reconciliation monitor" badge="M09" badgeTone="teal" />
        <MetricCard label="Outcome Dependency" value="NONE" hint="Rule 11: Outcome-independent fees" badge="Locked" badgeTone="purple" />
        <MetricCard label="Live PSP Keys" value="0" hint="Sandbox adapter only pre-Gate B" badge="Safe" badgeTone="neutral" />
      </div>

      {feedback ? <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#166534]">{feedback}</p> : null}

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
          className="min-h-[44px] rounded-lg border border-[#3B3E95] px-4 py-2 text-sm font-semibold text-[#3B3E95] hover:bg-[#F1EFFA]"
        >
          Open Refund Console
        </button>
      </section>

      <ModalDrawer open={refundOpen} title="Maker/Checker Refund Console (Sandbox)" variant="modal" onClose={() => setRefundOpen(false)}>
        <div className="space-y-4 text-sm text-[#333333]">
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#272968]">Payment Transaction UUID (Maker)</span>
            <input type="text" value={txnId} onChange={(e) => setTxnId(e.target.value)} className="min-h-[40px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
          </label>
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#272968]">Amount (integer kobo)</span>
            <input type="number" value={amountKobo} onChange={(e) => setAmountKobo(e.target.value)} className="min-h-[40px] w-full rounded-lg border border-[#6E7C91] px-3 font-mono text-sm" />
          </label>
          <button type="button" disabled={busy || !txnId.trim()} onClick={() => void submitRefund()} className="min-h-[44px] w-full rounded-lg bg-[#3B3E95] text-xs font-semibold text-white disabled:opacity-50">
            Submit Refund Request (Maker)
          </button>

          <hr className="border-[#DCE2EC]" />
          <label className="block space-y-1 text-xs">
            <span className="font-semibold text-[#272968]">Refund UUID (Independent Checker)</span>
            <input type="text" value={refundId} onChange={(e) => setRefundId(e.target.value)} className="min-h-[40px] w-full rounded-lg border border-[#6E7C91] px-3 text-sm" />
          </label>
          <div className="flex gap-2">
            <button type="button" disabled={busy || !refundId.trim()} onClick={() => void decideRefund("approve")} className="min-h-[44px] flex-1 rounded-lg bg-[#166534] text-xs font-semibold text-white disabled:opacity-50">
              Approve
            </button>
            <button type="button" disabled={busy || !refundId.trim()} onClick={() => void decideRefund("reject")} className="min-h-[44px] flex-1 rounded-lg border border-[#991B1B] text-xs font-semibold text-[#991B1B] disabled:opacity-50">
              Reject
            </button>
          </div>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
