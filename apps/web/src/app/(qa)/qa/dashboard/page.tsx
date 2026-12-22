import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Quality & Audit Workspace — AP Care"
};

export default function QaDashboardPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#1D6F77]">
            Workspace 5 · Quality &amp; Audit Workspace
          </p>
          <h1 className="text-2xl font-bold text-[#3B3E95]">Quality &amp; Compliance Overview</h1>
        </div>
        <Link href="/" className="text-sm font-medium text-[#1D6F77] underline">
          Overview
        </Link>
      </header>
      <section className="rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="mb-2 text-base font-semibold text-[#272968]">
          Read-Only Traceability &amp; Governance
        </h2>
        <p className="text-sm text-[#333333]">
          Audit logs are strictly append-only. Use this workspace to verify partner laboratory
          credentials, review rejected-specimen trends, oversee CAPAs, and audit break-glass
          events.
        </p>
      </section>
    </main>
  );
}
