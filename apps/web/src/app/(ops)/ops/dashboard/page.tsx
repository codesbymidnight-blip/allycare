import { StatusChip } from "@/components/status-chip";
import { MetricCard } from "@/components/ui/states";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";
import { OPS_NAV } from "@/lib/synthetic-fixtures";

const OPS_MODULES = [
  { title: "Tenants & Programmes", detail: "Onboard tertiary institutions and manage programme lifecycles without accessing clinical results.", badge: "M02 / M03" },
  { title: "Communications DLQ", detail: "Inspect failed delivery items and perform bounded retries (privacy-safe payloads enforced).", badge: "M10" },
  { title: "Reconciliation & Refunds", detail: "Monitor payment verification, 3-way reconciliation exceptions, and dual-control Maker/Checker refunds.", badge: "M09" },
  { title: "Break-Glass Requests", detail: "Internal Ops holds zero blanket clinical access. Submit justified, expiring requests for independent QA approval.", badge: "FR-055" }
] as const;

export default function OpsDashboardPage() {
  return (
    <WorkspaceShell
      workspaceTitle="AP Care Operations Console"
      workspaceBadge="No Blanket Clinical Access"
      description="Coordinate institution onboarding, provider onboarding, finance reconciliation, support queues, and operational performance under least-privilege boundaries."
      navItems={OPS_NAV}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label="Synthetic Tenants" value={2} hint="Alpha Univ & Beta Poly" badge="M02" badgeTone="teal" />
        <MetricCard label="Verified Labs" value={2} hint="1 expired blocked by gate" badge="M05" badgeTone="success" />
        <MetricCard label="Ledger Variance" value="0 kobo" hint="DEBIT == CREDIT enforced" badge="M09" badgeTone="teal" />
        <MetricCard label="Clinical Blanket Access" value="OFF" hint="Break-Glass only (FR-055)" badge="Locked" badgeTone="purple" />
      </div>

      <WorkspaceBootstrapView
        workspaceKey="ops"
        emptyHint="No active operational queues pending right now."
      />

      <section id="modules" className="grid gap-4 md:grid-cols-2">
        {OPS_MODULES.map((m) => (
          <article key={m.title} className="rounded-xl border border-[#DCE2EC] bg-white p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#272968]">{m.title}</h2>
              <StatusChip label={m.badge} tone="teal" />
            </div>
            <p className="text-sm leading-6 text-[#333333]">{m.detail}</p>
          </article>
        ))}
      </section>
    </WorkspaceShell>
  );
}
