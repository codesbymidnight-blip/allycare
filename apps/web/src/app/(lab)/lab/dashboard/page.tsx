import { StatusChip } from "@/components/status-chip";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";

const QUEUES = [
  { title: "Arrival Check-In Queue", detail: "Verify student identity and specimen booking before intake.", badge: "Reception" },
  { title: "Specimen Custody (CoC)", detail: "Record pseudonymised specimen barcodes and append-only custody handoffs.", badge: "Chain of Custody" },
  { title: "MLS Authorisation Queue", detail: "Credentialed Medical Laboratory Scientists authorise preliminary and confirmatory outcomes.", badge: "Dual-Control" },
  { title: "Confirmatory Referrals", detail: "Track GC-MS / LC-MS/MS referrals triggered by presumptive positive screens.", badge: "Reference Lab" }
] as const;

export default function LabDashboardPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Laboratory Portal"
      workspaceBadge="Assigned Work Only"
      description="Partner laboratories retain clinical responsibility for specimen collection, chain-of-custody, testing, professional validation, and release of results. Access is strictly scoped to assigned institutions and programmes."
      navItems={[
        { label: "Workbench", href: "/lab/dashboard" },
        { label: "Queues", href: "/lab/dashboard#queues" }
      ]}
    >
      <WorkspaceBootstrapView
        workspaceKey="lab"
        emptyHint="No assigned screening orders in your queue right now."
      />
      <section id="queues" className="grid gap-4 md:grid-cols-2">
        {QUEUES.map((q) => (
          <article key={q.title} className="rounded-xl border border-[#DCE2EC] bg-white p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#272968]">{q.title}</h2>
              <StatusChip label={q.badge} tone="purple" />
            </div>
            <p className="text-sm leading-6 text-[#333333]">{q.detail}</p>
          </article>
        ))}
      </section>
    </WorkspaceShell>
  );
}
