"use client";

import { StatusChip } from "../status-chip";
import { ErrorBanner } from "./states";

export type ApiDataMode = "idle" | "loading" | "live" | "preview";

export function DataSourceBar({
  mode,
  errorMessage,
  correlationId,
  onRetry,
  detail
}: {
  readonly mode: ApiDataMode;
  readonly errorMessage?: string | null;
  readonly correlationId?: string;
  readonly onRetry?: () => void;
  readonly detail?: string;
}) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE2EC] bg-white px-3 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <StatusChip
            label={
              mode === "live"
                ? "Live API (Synthetic)"
                : mode === "loading"
                  ? "Syncing API..."
                  : "Synthetic Preview"
            }
            tone={mode === "live" ? "success" : mode === "loading" ? "teal" : "purple"}
          />
          <span className="text-[#5E5399]">
            {detail ??
              (mode === "live"
                ? "Connected to authenticated AP Care API endpoint with server-side RBAC/RLS."
                : "Showing fabricated preview fixtures until signed in to the live local API.")}
          </span>
        </div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="min-h-[32px] rounded-md border border-[#3B3E95] px-2.5 py-1 text-xs font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          >
            Refresh
          </button>
        ) : null}
      </div>
      {errorMessage ? (
        <ErrorBanner message={errorMessage} correlationId={correlationId} onRetry={onRetry} />
      ) : null}
    </div>
  );
}
