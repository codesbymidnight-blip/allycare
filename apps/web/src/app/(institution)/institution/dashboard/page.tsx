import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Institution Dashboard — AP Care"
};

export default function InstitutionDashboardPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D6F77]">
            Workspace 3 · Institution Dashboard (/institution/*)
          </p>
          <h1 className="text-2xl font-bold text-[#3B3E95]">Executive Programme Overview</h1>
        </div>
        <Link href="/" className="text-sm font-medium text-[#1D6F77] underline">
          Overview
        </Link>
      </header>
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <p className="mb-2 text-sm font-semibold text-[#272968]">
          Aggregate Reporting Default (Small-Group Suppression k &ge; 5)
        </p>
        <p className="text-sm text-[#333333]">
          Sub-cohorts smaller than the institutional suppression floor are masked to protect student
          privacy. Student-level access requires explicit authorised role, MFA, and documented
          purpose.
        </p>
        <p className="mt-4 font-mono text-xs text-[#5E5399]">
          last_updated_at: pending live API bootstrap (Phase 5)
        </p>
      </section>
    </main>
  );
}
