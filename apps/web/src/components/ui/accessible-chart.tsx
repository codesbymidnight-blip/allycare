"use client";

import { useState } from "react";

export interface ChartDatum {
  readonly key: string;
  readonly label: string;
  readonly value: number | null;
  readonly suppressed?: boolean;
  readonly note?: string;
}

/**
 * WCAG 2.2 AA Accessible Chart with Table Toggle (TC-ACC-05, TC-ACC-07).
 * Suppressed small-group cells (< k) render hatched stripes + explicit text (never hue-only).
 */
export function AccessibleChartWithTable({
  title,
  description,
  unitLabel = "count",
  floorK = 5,
  data
}: {
  readonly title: string;
  readonly description: string;
  readonly unitLabel?: string;
  readonly floorK?: number;
  readonly data: readonly ChartDatum[];
}) {
  const [showTable, setShowTable] = useState(false);
  const maxValue = Math.max(
    1,
    ...data.map((d) => (d.suppressed || d.value === null ? 0 : d.value))
  );

  return (
    <figure className="rounded-xl border border-[#DCE2EC] bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <figcaption className="text-sm font-semibold text-[#272968]">{title}</figcaption>
          <p className="mt-0.5 text-xs text-[#5E5399]">{description}</p>
        </div>
        <button
          type="button"
          aria-pressed={showTable}
          onClick={() => setShowTable((prev) => !prev)}
          className="min-h-[36px] rounded-lg border border-[#3B3E95] px-3 py-1.5 text-xs font-semibold text-[#3B3E95] hover:bg-[#F1EFFA] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
        >
          {showTable ? "View as Chart" : "View as Table"}
        </button>
      </div>

      {showTable ? (
        <div
          className="overflow-x-auto focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          tabIndex={0}
          role="region"
          aria-label={`${title} data table`}
        >
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#DCE2EC] bg-[#F4F7FB] text-xs font-semibold uppercase text-[#5E5399]">
                <th scope="col" className="px-3 py-2">Category</th>
                <th scope="col" className="px-3 py-2">Value ({unitLabel})</th>
                <th scope="col" className="px-3 py-2">Privacy Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9F0]">
              {data.map((d) => (
                <tr key={d.key}>
                  <td className="px-3 py-2 font-medium text-[#272968]">{d.label}</td>
                  <td className="px-3 py-2 font-mono text-[#333333]">
                    {d.suppressed || d.value === null ? `< ${floorK} (Suppressed)` : d.value}
                  </td>
                  <td className="px-3 py-2 text-xs text-[#5E5399]">
                    {d.suppressed ? `Masked (k = ${floorK} rule)` : d.note ?? "Aggregate visible"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <ul className="space-y-3" aria-label={title}>
          {data.map((d) => {
            const isSuppressed = Boolean(d.suppressed || d.value === null);
            const widthPct = isSuppressed
              ? 18
              : Math.max(4, Math.round(((d.value ?? 0) / maxValue) * 100));
            return (
              <li key={d.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#272968]">{d.label}</span>
                  <span className="font-mono font-semibold text-[#1D6F77]">
                    {isSuppressed ? `Suppressed (< ${floorK})` : `${d.value} ${unitLabel}`}
                  </span>
                </div>
                <div className="h-5 w-full overflow-hidden rounded-md border border-[#DCE2EC] bg-[#F4F7FB]">
                  <div
                    className="h-full rounded-sm"
                    style={
                      isSuppressed
                        ? {
                            width: `${widthPct}%`,
                            backgroundImage:
                              "repeating-linear-gradient(-45deg, #E2E8F0, #E2E8F0 6px, #CBD5E1 6px, #CBD5E1 12px)"
                          }
                        : {
                            width: `${widthPct}%`,
                            backgroundColor: "#3B3E95"
                          }
                    }
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </figure>
  );
}
