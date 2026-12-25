"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { OPS_NAV, SYN_INSTITUTIONS } from "@/lib/synthetic-fixtures";

export default function OpsInstitutionsPage() {
  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="Institution Tenants"
      description="Manage institution tenant records, privacy suppression floors (k), and onboarding readiness. Operational roles never receive automatic clinical access."
      navItems={OPS_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Active Tenants" value={SYN_INSTITUTIONS.length} hint="100% synthetic institutions" badge="FORCE RLS" badgeTone="teal" />
        <MetricCard label="Default k Floor" value="k >= 5" hint="Server-side suppression enforced" badge="Privacy" badgeTone="purple" />
        <MetricCard label="Live Pilot MOUs" value={0} hint="Blocked pending Gate B" badge="NO-GO" badgeTone="neutral" />
      </div>

      <DataTable
        caption="Synthetic Institution Directory (M02)"
        rows={SYN_INSTITUTIONS}
        searchPlaceholder="Filter tenant code or name..."
        searchText={(t) => `${t.code} ${t.name} ${t.type}`}
        columns={[
          { key: "code", header: "Tenant Code", sortValue: (t) => t.code, render: (t) => <span className="font-mono font-semibold text-[#272968]">{t.code}</span> },
          { key: "name", header: "Institution Name", sortValue: (t) => t.name, render: (t) => t.name },
          { key: "type", header: "Type", render: (t) => t.type },
          { key: "k", header: "Suppression Floor", render: (t) => <span className="font-mono text-[#1D6F77]">k &ge; {t.kFloor}</span> },
          { key: "status", header: "Status", render: (t) => <StatusChip label={t.status} tone="success" /> }
        ]}
      />
    </WorkspaceShell>
  );
}
