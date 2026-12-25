"use client";

import { useCallback, useEffect, useState } from "react";
import { apiGet, formatApiError } from "@/lib/api-client";
import { StatusChip } from "./status-chip";
import { ErrorBanner, LoadingSkeleton } from "./ui/states";

interface BootstrapResponse {
  readonly workspace: string;
  readonly brandName: string;
  readonly syntheticBanner: boolean;
  readonly lastUpdatedAtUtc: string;
  readonly summary: Record<string, unknown>;
}

export function WorkspaceBootstrapView({
  workspaceKey,
  emptyHint
}: {
  readonly workspaceKey: "student" | "lab" | "institution" | "ops" | "qa";
  readonly emptyHint: string;
}) {
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [error, setError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const json = await apiGet<BootstrapResponse>(
        `/api/v1/workspaces/${workspaceKey}/bootstrap`
      );
      setData(json);
    } catch (err) {
      const formatted = formatApiError(err);
      setError({ message: formatted.message, correlationId: formatted.correlationId });
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [workspaceKey]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <LoadingSkeleton rows={3} />;
  }

  if (error) {
    return (
      <ErrorBanner
        message={error.message}
        correlationId={error.correlationId}
        onRetry={() => void load()}
      />
    );
  }

  const entries = data ? Object.entries(data.summary) : [];
  if (!data || entries.length === 0) {
    return (
      <div className="rounded-xl border border-[#DCE2EC] bg-white p-4 text-sm text-[#333333]">
        {emptyHint}
      </div>
    );
  }

  return (
    <section
      aria-label="Live workspace metrics"
      className="rounded-xl border border-[#DCE2EC] bg-white p-4 shadow-xs"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-[#272968]">Live API Bootstrap</h2>
          <StatusChip label={data.workspace} tone="purple" />
        </div>
        <span className="text-xs text-[#5E5399]">
          Last updated: {new Date(data.lastUpdatedAtUtc).toLocaleString()}
        </span>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {entries
          .filter(([, v]) => typeof v !== "object" || v === null)
          .map(([key, val]) => (
            <div key={key} className="rounded-lg border border-[#E5E9F0] bg-[#F4F7FB] p-3">
              <dt className="text-xs font-medium text-[#5E5399]">{key}</dt>
              <dd className="mt-1 font-mono text-base font-bold text-[#272968]">
                {String(val ?? "Suppressed")}
              </dd>
            </div>
          ))}
      </dl>
    </section>
  );
}
