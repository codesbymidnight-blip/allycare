"use client";

import { useCallback, useEffect, useState } from "react";
import { StatusChip } from "./status-chip";

interface BootstrapResponse {
  readonly workspace: string;
  readonly brandName: string;
  readonly syntheticBanner: boolean;
  readonly lastUpdatedAtUtc: string;
  readonly summary: Record<string, unknown>;
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

export function WorkspaceBootstrapView({
  workspaceKey,
  emptyHint
}: {
  readonly workspaceKey: "student" | "lab" | "institution" | "ops" | "qa";
  readonly emptyHint: string;
}) {
  const [data, setData] = useState<BootstrapResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/v1/workspaces/${workspaceKey}/bootstrap`, {
        method: "GET",
        credentials: "include",
        headers: { Accept: "application/json" }
      });
      if (res.status === 401) {
        setError("Authentication required. Please sign in to load live workspace metrics.");
        setData(null);
        return;
      }
      if (res.status === 403) {
        setError("Access denied. Your active role does not have permission for this workspace.");
        setData(null);
        return;
      }
      if (!res.ok) {
        setError(`Unable to load workspace summary (HTTP ${res.status}).`);
        setData(null);
        return;
      }
      const json = (await res.json()) as BootstrapResponse;
      setData(json);
    } catch {
      setError("Network unavailable. Verify the AP Care API is running and retry.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [workspaceKey]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div
        aria-busy="true"
        className="rounded-xl border border-[#DCE2EC] bg-white p-4 text-sm text-[#5E5399]"
      >
        Loading live workspace status…
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
      >
        <span>{error}</span>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-md border border-[#991B1B] bg-white px-3 py-1 text-xs font-semibold text-[#991B1B]"
        >
          Retry
        </button>
      </div>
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
