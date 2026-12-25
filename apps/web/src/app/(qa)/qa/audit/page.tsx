"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { WorkspaceShell } from "@/components/workspace-shell";
import { QA_NAV, SYN_AUDIT_EVENTS } from "@/lib/synthetic-fixtures";

export default function QaAuditPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Immutable Audit Trail"
      description="Inspect append-only security, clinical access, Break-Glass, export, and financial audit events. Direct mutation or deletion is revoked at the database layer."
      navItems={QA_NAV}
    >
      <section className="rounded-xl border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]">
        <strong>Immutability Enforced:</strong> The <code>audit_events</code> table grants INSERT
        and restricted SELECT only. Runtime roles hold zero UPDATE or DELETE privileges, preserving
        defensible chain-of-evidence integrity.
      </section>

      <DataTable
        caption="Synthetic Append-Only Audit Events (M12)"
        rows={SYN_AUDIT_EVENTS}
        searchPlaceholder="Filter action, role, or resource..."
        searchText={(a) => `${a.action} ${a.actorRole} ${a.resource}`}
        columns={[
          { key: "action", header: "Action", sortValue: (a) => a.action, render: (a) => <span className="font-mono font-semibold text-[#272968]">{a.action}</span> },
          { key: "role", header: "Actor Role", render: (a) => <StatusChip label={a.actorRole} tone="purple" /> },
          { key: "resource", header: "Resource", render: (a) => <span className="font-mono text-xs">{a.resource}</span> },
          { key: "ts", header: "Recorded (UTC)", sortValue: (a) => a.recordedAt, render: (a) => <span className="font-mono text-xs text-[#5E5399]">{a.recordedAt}</span> }
        ]}
      />
    </WorkspaceShell>
  );
}
