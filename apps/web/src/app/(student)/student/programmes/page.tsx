"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "@/components/status-chip";
import { DataSourceBar, type ApiDataMode } from "@/components/ui/data-source-banner";
import { WorkspaceShell } from "@/components/workspace-shell";
import { apiGet, formatApiError } from "@/lib/api-client";
import { STUDENT_NAV, SYN_PROGRAMMES } from "@/lib/synthetic-fixtures";

interface ProgrammeCard {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly type: string;
  readonly status: string;
  readonly feeSummary: string;
  readonly labPartner: string;
}

interface RawProgramme {
  readonly id?: string;
  readonly code?: string;
  readonly title?: string;
  readonly name?: string;
  readonly programmeType?: string;
  readonly status?: string;
}

export default function StudentProgrammesPage() {
  const [programmes, setProgrammes] = useState<readonly ProgrammeCard[]>(SYN_PROGRAMMES);
  const [mode, setMode] = useState<ApiDataMode>("loading");
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);

  const load = useCallback(async () => {
    setMode("loading");
    setError(null);
    try {
      const payload = await apiGet<RawProgramme[] | { items?: RawProgramme[] }>("/api/v1/programmes");
      const list = Array.isArray(payload) ? payload : (payload.items ?? []);
      if (list.length > 0) {
        setProgrammes(
          list.map((p, i) => ({
            id: p.id ?? `prog-live-${i}`,
            code: p.code ?? `PRG-${i + 1}`,
            title: p.title ?? p.name ?? "Institutional Programme",
            type: p.programmeType ?? "Screening Coordination",
            status: p.status ?? "Active",
            feeSummary: "Configured per contract (outcome-independent)",
            labPartner: "Assigned verified independent partner lab"
          }))
        );
      } else {
        setProgrammes([]);
      }
      setMode("live");
    } catch (err) {
      const formatted = formatApiError(err);
      setError({ message: formatted.message, correlationId: formatted.correlationId });
      setProgrammes(SYN_PROGRAMMES);
      setMode("preview");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <WorkspaceShell
      workspaceTitle="Student Portal"
      workspaceBadge="Programmes"
      description="Browse institution-approved healthcare and screening programmes. Participation rules, lawful basis, and independent partner laboratories are clearly displayed before registration."
      mobileBottomNav
      navItems={STUDENT_NAV}
    >
      <DataSourceBar
        mode={mode}
        errorMessage={error?.message}
        correlationId={error?.correlationId}
        onRetry={() => void load()}
      />

      <section className="grid gap-4 md:grid-cols-2">
        {programmes.map((prog) => {
          const isActive = prog.status.toLowerCase() === "active" || prog.status.toLowerCase() === "published";
          return (
            <article key={prog.id} className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold text-[#5E5399]">{prog.code}</span>
                <StatusChip label={prog.status} tone={isActive ? "success" : "neutral"} />
              </div>
              <h2 className="mt-2 text-base font-semibold text-[#272968]">{prog.title}</h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div>
                  <dt className="inline font-semibold text-[#5E5399]">Type: </dt>
                  <dd className="inline text-[#333333]">{prog.type}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-[#5E5399]">Fee Model: </dt>
                  <dd className="inline text-[#333333]">{prog.feeSummary}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold text-[#5E5399]">Independent Labs: </dt>
                  <dd className="inline text-[#333333]">{prog.labPartner}</dd>
                </div>
              </dl>
              <div className="mt-4">
                {isActive ? (
                  <Link
                    href="/student/onboarding"
                    className="inline-flex min-h-[44px] items-center rounded-lg bg-[#3B3E95] px-4 py-2 text-sm font-semibold text-white hover:bg-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95] focus:ring-offset-2"
                  >
                    Continue to Onboarding
                  </Link>
                ) : (
                  <StatusChip label="Not open for registration" tone="neutral" />
                )}
              </div>
            </article>
          );
        })}
      </section>
      <section className="rounded-xl border border-[#99DADF] bg-[#E6F6F7] p-4 text-sm text-[#1D6F77]">
        <strong>Non-Punitive Commitment:</strong> AP Care is a healthcare coordination platform
        only. Preliminary screening outcomes never trigger automatic admission denial, expulsion, or
        disciplinary action.
      </section>
    </WorkspaceShell>
  );
}
