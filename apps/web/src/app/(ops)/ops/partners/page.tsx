"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { OPS_NAV, SYN_PARTNERS } from "@/lib/synthetic-fixtures";

export default function OpsPartnersPage() {
  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Laboratory Partners"
      description="Monitor independently operated partner laboratory onboarding and credential expiry gates. Expired labs are automatically blocked from programme assignment."
      navItems={OPS_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Verified Active" value={2} hint="Primary + Confirmatory reference" badge="M05" badgeTone="success" />
        <MetricCard label="Blocked by Expiry" value={1} hint="Assignment gate active" badge="Safety Gate" badgeTone="presumptive" />
        <MetricCard label="AP Care Owned Labs" value={0} hint="Rule 1: Independent partners only" badge="Policy" badgeTone="teal" />
      </div>

      <DataTable
        caption="Synthetic Provider Network & Credential Gates (M05)"
        rows={SYN_PARTNERS}
        searchPlaceholder="Filter lab code, name, or status..."
        searchText={(p) => `${p.code} ${p.name} ${p.capability} ${p.status}`}
        columns={[
          { key: "code", header: "Lab Code", sortValue: (p) => p.code, render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "name", header: "Partner Name", render: (p) => p.name },
          { key: "cap", header: "Capability", render: (p) => p.capability },
          { key: "cred", header: "Licence / EQA", render: (p) => <span className="text-xs">{p.credential}</span> },
          {
            key: "st",
            header: "Gate Status",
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
