import { StatusChip } from "@/components/status-chip";
import { WorkspaceBootstrapView } from "@/components/workspace-bootstrap-view";
import { WorkspaceShell } from "@/components/workspace-shell";

const QA_PANELS = [
  { title: "MLSCN Provider Verification", detail: "Dual-control verification of facility licences, EQA certificates, and confirmatory accreditation.", badge: "M05" },
  { title: "Quality Incidents & CAPA", detail: "Owner != Verifier separation of duties enforced at both API and PostgreSQL trigger layers.", badge: "FR-054" },
  { title: "Break-Glass Approvals", detail: "Review time-bounded emergency clinical access requests from Operations (Checker != Requester).", badge: "FR-055" },
  { title: "Immutable Audit Trail", detail: "Append-only security, access, clinical release, and financial audit evidence.", badge: "M12" }
] as const;

export default function QaDashboardPage() {
  return (
    <WorkspaceShell
      workspaceTitle="Quality & Audit Workspace"
      workspaceBadge="Traceability & SoD"
      description="Oversee provider credential verification, confidential clinical appeals, quality incidents/CAPAs, expiring Break-Glass approvals, and immutable audit evidence."
      navItems={[
        { label: "Oversight", href: "/qa/dashboard" },
        { label: "Controls", href: "/qa/dashboard#controls" }
      ]}
    >
      <WorkspaceBootstrapView
        workspaceKey="qa"
        emptyHint="No open quality incidents or pending Break-Glass approvals."
      />
      <section id="controls" className="grid gap-4 md:grid-cols-2">
        {QA_PANELS.map((p) => (
          <article key={p.title} className="rounded-xl border border-[#DCE2EC] bg-white p-5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[#272968]">{p.title}</h2>
              <StatusChip label={p.badge} tone="purple" />
            </div>
            <p className="text-sm leading-6 text-[#333333]">{p.detail}</p>
          </article>
        ))}
      </section>
    </WorkspaceShell>
  );
}
