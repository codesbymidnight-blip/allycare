"use client";

import { StatusChip } from "@/components/status-chip";
import { DataTable } from "@/components/ui/data-table";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceShell } from "@/components/workspace-shell";
import { INSTITUTION_NAV, SYN_PROGRAMMES } from "@/lib/synthetic-fixtures";

export default function InstitutionProgrammesPage() {
  return (
    <WorkspaceShell
      workspaceTitle="University Dashboard"
      workspaceBadge="Institutional Programmes"
      description="Review institution-approved healthcare and screening coordination programmes, configured partner assignments, and governance approval state."
      navItems={INSTITUTION_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Active Programmes" value={1} hint="Synthetic preview schedule" badge="Live Preview" badgeTone="success" />
        <MetricCard label="Draft Programmes" value={1} hint="Awaiting institutional sign-off" badge="Draft" badgeTone="purple" />
        <MetricCard label="Adverse Action Hooks" value={0} hint="Blocked permanently by policy" badge="Rule 8" badgeTone="teal" />
      </div>

      <DataTable
        caption="Synthetic Institution Programmes (M03)"
        rows={SYN_PROGRAMMES}
        searchPlaceholder="Filter programme code or type..."
        searchText={(p) => `${p.code} ${p.title} ${p.type} ${p.status}`}
        columns={[
          { key: "code", header: "Code", sortValue: (p) => p.code, render: (p) => <span className="font-mono font-semibold text-[#272968]">{p.code}</span> },
          { key: "title", header: "Programme Title", render: (p) => p.title },
          { key: "type", header: "Category", render: (p) => p.type },
          { key: "lab", header: "Assigned Labs", render: (p) => <span className="text-xs">{p.labPartner}</span> },
          { key: "fee", header: "Fee Model", render: (p) => <span className="text-xs text-[#5E5399]">{p.feeSummary}</span> },
          {
            key: "status",
            header: "Status",
            render: (p) => (
              <StatusChip label={p.status} tone={p.status === "Active" ? "success" : "neutral"} />
            )
          }
        ]}
      />

      <section className="rounded-xl border border-[#DCE2EC] bg-white p-5 text-sm text-[#333333]">
        <h2 className="text-base font-semibold text-[#272968]">Configurable Programme Architecture</h2>
        <p className="mt-1 leading-6">
          New institutional offerings — general wellness, infectious disease screening, or
          occupational clearance — are activated as configurable programme types rather than
          hardcoded workflows. Live student enrolment remains disabled until Gate B sign-off.
        </p>
      </section>
    </WorkspaceShell>
  );
}
