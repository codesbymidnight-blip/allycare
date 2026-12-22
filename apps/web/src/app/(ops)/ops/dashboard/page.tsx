import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Operations Console — AP Care"
};

export default function OpsDashboardPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D6F77]">
            Workspace 4 · AP Care Operations Console
          </p>
          <h1 className="text-2xl font-bold text-[#3B3E95]">Operations Control Tower</h1>
        </div>
        <Link href="/" className="text-sm font-medium text-[#1D6F77] underline">
          Overview
        </Link>
      </header>
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-base font-semibold text-[#272968]">
          Zero Blanket Clinical-Record Access
        </h2>
        <p className="text-sm text-[#333333]">
          Internal operations staff manage tenant onboarding, provider readiness, scheduling
          exceptions, and immutable ledger reconciliation without automatic access to student
          clinical results.
        </p>
      </section>
    </main>
  );
}
