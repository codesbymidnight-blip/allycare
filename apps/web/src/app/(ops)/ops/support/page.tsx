"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { DataTable } from "@/components/ui/data-table";
import { ModalDrawer } from "@/components/ui/modal-drawer";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, apiPost, formatApiError } from "@/lib/api-client";
import { OPS_NAV } from "@/lib/synthetic-fixtures";

interface TicketRow {
  readonly id: string;
  readonly code: string;
  readonly category: string;
  readonly sla: string;
  readonly status: string;
}

interface DlqRow {
  readonly id: string;
  readonly code: string;
  readonly channel: string;
  readonly attempts: number;
  readonly lastError: string;
  readonly status: string;
}

const PREVIEW_TICKETS: readonly TicketRow[] = [
  { id: "tk-1", code: "SUP-SYN-301", category: "Appointment Reschedule", sla: "2h remaining", status: "Open" },
  { id: "tk-2", code: "SUP-SYN-302", category: "Payment Receipt Inquiry", sla: "4h remaining", status: "In Review" }
];

const PREVIEW_DLQ: readonly DlqRow[] = [
  { id: "dlq-1", code: "NTF-SYN-884", channel: "SMS (DND Safe)", attempts: 3, lastError: "Sandbox timeout", status: "Retry Eligible" }
];

export default function OpsSupportPage() {
  const [tickets, setTickets] = useState<readonly TicketRow[]>(PREVIEW_TICKETS);
  const [dlqItems, setDlqItems] = useState<readonly DlqRow[]>(PREVIEW_DLQ);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [bgOpen, setBgOpen] = useState(false);
  const [incidentRef, setIncidentRef] = useState("");
  const [justification, setJustification] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const [tPayload, dPayload] = await Promise.all([
        apiGet<{ id?: string; category?: string; status?: string }[] | { items?: { id?: string; category?: string; status?: string }[] }>("/api/v1/support/tickets"),
        apiGet<{ id?: string; channel?: string; attempts?: number; lastError?: string; status?: string }[] | { items?: { id?: string; channel?: string; attempts?: number; lastError?: string; status?: string }[] }>("/api/v1/ops/comms/dlq")
      ]);
      const tList = Array.isArray(tPayload) ? tPayload : (tPayload.items ?? []);
      const dList = Array.isArray(dPayload) ? dPayload : (dPayload.items ?? []);
      setTickets(tList.map((t, i) => ({ id: t.id ?? `tk-${i}`, code: t.id ?? `SUP-${i + 1}`, category: t.category ?? "General", sla: "Active SLA", status: t.status ?? "Open" })));
      setDlqItems(dList.map((d, i) => ({ id: d.id ?? `dlq-${i}`, code: d.id ?? `NTF-${i + 1}`, channel: d.channel ?? "SMS", attempts: d.attempts ?? 1, lastError: d.lastError ?? "Delivery failed", status: d.status ?? "DLQ" })));
      setMode("live");
    } catch (err) {
      setError(formatApiError(err));
      setTickets(PREVIEW_TICKETS);
      setDlqItems(PREVIEW_DLQ);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function retryDlq(id: string) {
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost(`/api/v1/ops/comms/dlq/${encodeURIComponent(id)}/retry`, {});
      setFeedback(`DLQ item ${id} queued for bounded retry.`);
      await load();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitBreakGlass() {
    if (!incidentRef.trim() || !justification.trim()) return;
    setBusy(true);
    setFeedback(null);
    setError(null);
    try {
      await apiPost("/api/v1/ops/break-glass/requests", {
        incidentRef: incidentRef.trim(),
        justification: justification.trim(),
        ttlMinutes: 30
      });
      setIncidentRef("");
      setJustification("");
      setBgOpen(false);
      setFeedback("Break-Glass request submitted for independent QA approval (Checker != Requester).");
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Support & DLQ"
      description="Resolve non-clinical support tickets, retry privacy-safe dead-letter notifications, and submit expiring Break-Glass requests for QA approval."
      navItems={OPS_NAV}
    >
      <DataSourceBar mode={mode} errorMessage={error?.message} correlationId={error?.correlationId} onRetry={() => void load()} />
      {feedback ? <p role="status" className="rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs font-semibold text-[#166534]">{feedback}</p> : null}

      <DataTable
        caption="Support Ticket Queue (M12 — Confidential Appeals Hidden)"
        rows={tickets}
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
        rows={dlqItems}
        columns={[
          { key: "code", header: "Message ID", render: (d) => <span className="font-mono font-semibold text-[#272968]">{d.code}</span> },
          { key: "ch", header: "Channel", render: (d) => d.channel },
          { key: "att", header: "Attempts", render: (d) => <span className="font-mono">{d.attempts}</span> },
          { key: "err", header: "Last Error", render: (d) => <span className="text-xs">{d.lastError}</span> },
          {
            key: "st",
            header: "Action",
            render: (d) => (
              <div className="flex items-center gap-2">
                <StatusChip label={d.status} tone="purple" />
                {mode === "live" ? (
                  <button type="button" disabled={busy} onClick={() => void retryDlq(d.id)} className="text-xs font-semibold text-[#1D6F77] underline disabled:opacity-50">
                    Retry
                  </button>
                ) : null}
              </div>
            )
          }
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
        <button type="button" onClick={() => setBgOpen(true)} className="min-h-[44px] rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968]">
          Submit Break-Glass Request
        </button>
      </section>

      <ModalDrawer open={bgOpen} title="Submit Break-Glass Request (FR-055)" variant="drawer" onClose={() => setBgOpen(false)}>
        <div className="space-y-4 text-sm text-[#333333]">
          <p className="rounded-lg border border-[#C8B2E6] bg-[#F3EEFA] p-3 text-xs text-[#6B3FA0]">
            Dual-approval enforced server-side (`Checker != Requester`). Time-bounded TTL expires automatically.
          </p>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Clinical Incident Reference</span>
            <input type="text" value={incidentRef} onChange={(e) => setIncidentRef(e.target.value)} placeholder="e.g. CAPA-SYN-2026-01" className="min-h-[44px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 text-sm" />
          </label>
          <label className="block space-y-1">
            <span className="font-semibold text-[#272968]">Justification</span>
            <textarea rows={4} value={justification} onChange={(e) => setJustification(e.target.value)} placeholder="Explain why non-clinical metadata is insufficient..." className="w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-2 text-sm" />
          </label>
          <button type="button" disabled={busy || !incidentRef.trim() || !justification.trim()} onClick={() => void submitBreakGlass()} className="min-h-[44px] w-full rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
            Submit Request
          </button>
        </div>
      </ModalDrawer>
    </WorkspaceShell>
  );
}
