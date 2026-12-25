import type { ReactNode } from "react";
import { StatusChip, type StatusTone } from "../status-chip";

export function MetricCard({
  label,
  value,
  hint,
  badge,
  badgeTone = "teal"
}: {
  readonly label: string;
  readonly value: string | number;
  readonly hint?: string;
  readonly badge?: string;
  readonly badgeTone?: StatusTone;
}) {
  return (
    <article className="rounded-xl border border-[#DCE2EC] bg-white p-4 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#5E5399]">{label}</p>
        {badge ? <StatusChip label={badge} tone={badgeTone} /> : null}
      </div>
      <p className="mt-2 font-mono text-2xl font-bold text-[#272968]">{value}</p>
      {hint ? <p className="mt-1 text-xs leading-5 text-[#333333]">{hint}</p> : null}
    </article>
  );
}

export function EmptyState({
  title,
  description,
  action
}: {
  readonly title: string;
  readonly description: string;
  readonly action?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
      <h3 className="text-base font-semibold text-[#272968]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#333333]">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function LoadingSkeleton({ rows = 3 }: { readonly rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading content" className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-5 w-full rounded bg-[#E6ECF5]" />
      ))}
    </div>
  );
}

export function ErrorBanner({
  message,
  correlationId,
  onRetry
}: {
  readonly message: string;
  readonly correlationId?: string;
  readonly onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
    >
      <div>
        <p className="font-semibold">{message}</p>
        {correlationId ? (
          <p className="mt-0.5 font-mono text-xs">Reference ID: {correlationId}</p>
        ) : null}
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="min-h-[44px] rounded-lg border border-[#991B1B] bg-white px-4 py-2 text-xs font-semibold text-[#991B1B] hover:bg-[#FEF2F2] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
        >
          Retry
        </button>
      ) : null}
    </div>
  );
}

export interface ProgressStep {
  readonly label: string;
  readonly state: "completed" | "current" | "upcoming";
}

export function StepProgress({ steps }: { readonly steps: readonly ProgressStep[] }) {
  return (
    <ol aria-label="Workflow progress" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
      {steps.map((step, idx) => {
        const style =
          step.state === "completed"
            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#166534]"
            : step.state === "current"
              ? "border-[#3B3E95] bg-[#F1EFFA] text-[#272968]"
              : "border-[#DCE2EC] bg-white text-[#5E5399]";
        const stateText =
          step.state === "completed"
            ? "Completed"
            : step.state === "current"
              ? "In progress"
              : "Upcoming";
        return (
          <li
            key={step.label}
            aria-current={step.state === "current" ? "step" : undefined}
            className={`rounded-lg border px-3 py-2.5 text-xs ${style}`}
          >
            <div className="font-bold">
              {idx + 1}. {step.label}
            </div>
            <div className="mt-0.5 font-medium">{stateText}</div>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Mandatory Gate B synthetic preview notice rendered across ALL /lab/* and clinical review screens.
 */
export function SyntheticClinicalNotice() {
  return (
    <section
      role="note"
      aria-label="Synthetic clinical preview mode notice"
      className="rounded-xl border border-[#C8B2E6] bg-[#F3EEFA] p-4 text-sm text-[#272968]"
    >
      <p className="font-semibold text-[#6B3FA0]">
        SYNTHETIC PREVIEW ONLY — Live Specimen &amp; Result Processing Disabled (Gate B Blocked)
      </p>
      <p className="mt-1 leading-6 text-[#333333]">
        All records on this screen are fabricated synthetic fixtures. Do not enter real student
        identifiers, accept real specimens, or treat displayed outcomes as genuine clinical results.
        Partner laboratories retain independent clinical accountability once Gate B opens.
      </p>
    </section>
  );
}
