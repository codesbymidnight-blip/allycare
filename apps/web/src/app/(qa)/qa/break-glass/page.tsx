"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { SyntheticClinicalNotice } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { QA_NAV } from "@/lib/synthetic-fixtures";

const BREAK_GLASS_QUEUE = [
  { id: "bg-1", code: "BG-SYN-104", requester: "syn.ops.support@example.invalid", window: "30 min", ref: "CAPA-SYN-2026-01", status: "Pending QA Review" },
  { id: "bg-2", code: "BG-SYN-103", requester: "syn.ops.lead@example.invalid", window: "15 min", ref: "SUP-SYN-290", status: "Expired (Auto-Revoked)" }
] as const;

const APPEALS_QUEUE = [
  { id: "ap-1", code: "APL-SYN-012", topic: "Confirmatory Retest Request", handler: "Independent QA + Partner MLS", status: "In Confidential Review" }
] as const;

export default function QaBreakGlassPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Break-Glass & Appeals"
      description="Independently approve or reject time-bounded emergency access requests (Checker != Requester) and oversee confidential clinical appeals."
      navItems={QA_NAV}
    >
      <SyntheticClinicalNotice />

      <DataTable
        caption="Break-Glass Dual-Approval Queue (FR-055)"
        rows={BREAK_GLASS_QUEUE}
        searchPlaceholder="Filter request code or reference..."
        searchText={(b) => `${b.code} ${b.requester} ${b.ref} ${b.status}`}
        columns={[
          { key: "code", header: "Request ID", render: (b) => <span className="font-mono font-semibold text-[#272968]">{b.code}</span> },
          { key: "req", header: "Requester", render: (b) => <span className="font-mono text-xs">{b.requester}</span> },
          { key: "win", header: "TTL Window", render: (b) => <span className="font-mono">{b.window}</span> },
          { key: "ref", header: "Incident Ref", render: (b) => <span className="font-mono text-xs">{b.ref}</span> },
          {
            key: "st",
            header: "Status",
            render: (b) => (
              <StatusChip
                label={b.status}
                tone={b.status.startsWith("Pending") ? "presumptive" : "neutral"}
              />
            )
          }
        ]}
      />

      <DataTable
        caption="Confidential Clinical Appeals Queue (Non-Punitive Review)"
        rows={APPEALS_QUEUE}
        columns={[
          { key: "code", header: "Appeal ID", render: (a) => <span className="font-mono font-semibold text-[#272968]">{a.code}</span> },
          { key: "topic", header: "Topic", render: (a) => a.topic },
          { key: "handler", header: "Review Authority", render: (a) => a.handler },
          { key: "st", header: "Status", render: (a) => <StatusChip label={a.status} tone="purple" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
