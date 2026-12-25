"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { QA_NAV, SYN_PARTNERS } from "@/lib/synthetic-fixtures";

export default function QaCredentialsPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="MLSCN Credentials"
      description="Verify partner laboratory licensing, external quality assessment (EQA) evidence, and confirmatory accreditation expiry dates. Expired credentials fail closed."
      navItems={QA_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Current Credentials" value={2} hint="Verified synthetic evidence" badge="Valid" badgeTone="success" />
        <MetricCard label="Expired / Blocked" value={1} hint="Cannot accept new assignments" badge="Gate Active" badgeTone="presumptive" />
        <MetricCard label="Live Regulator Link" value="NONE" hint="Manual verification pre-Gate B" badge="WNT-004" badgeTone="neutral" />
      </div>

      <DataTable
        caption="Synthetic MLSCN Verification Queue (M05)"
        rows={SYN_PARTNERS}
        searchPlaceholder="Filter lab code or capability..."
        searchText={(p) => `${p.code} ${p.name} ${p.capability} ${p.credential}`}
        columns={[
          { key: "code", header: "Lab Code", render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "name", header: "Facility", render: (p) => p.name },
          { key: "cap", header: "Scope", render: (p) => p.capability },
          { key: "cred", header: "Licence / EQA", render: (p) => p.credential },
          {
            key: "st",
            header: "Verification",
            render: (p) => (
              <StatusChip
                label={p.status}
                tone={p.status === "Active" ? "success" : "presumptive"}
              />
            )
          }
        ]}
      />
    </WorkspaceShell>
  );
}
