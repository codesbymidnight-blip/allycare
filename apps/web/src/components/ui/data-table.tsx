"use client";

import { useMemo, useState, type ReactNode } from "react";
import { EmptyState, LoadingSkeleton } from "./states";

export interface TableColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly sortValue?: (row: T) => string | number;
  readonly render: (row: T) => ReactNode;
}

export function DataTable<T extends { readonly id: string }>({
  caption,
  rows,
  columns,
  searchPlaceholder,
  searchText,
  loading = false,
  emptyTitle = "No records found",
  emptyDescription = "Adjust your filters or check back once synthetic data is available."
}: {
  readonly caption: string;
  readonly rows: readonly T[];
  readonly columns: readonly TableColumn<T>[];
  readonly searchPlaceholder?: string;
  readonly searchText?: (row: T) => string;
  readonly loading?: boolean;
  readonly emptyTitle?: string;
  readonly emptyDescription?: string;
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = [...rows];
    if (q && searchText) {
      list = list.filter((row) => searchText(row).toLowerCase().includes(q));
    }
    if (sortKey) {
      const col = columns.find((c) => c.key === sortKey);
      if (col?.sortValue) {
        const getter = col.sortValue;
        list.sort((a, b) => {
          const av = getter(a);
          const bv = getter(b);
          if (typeof av === "number" && typeof bv === "number") {
            return sortAsc ? av - bv : bv - av;
          }
          return sortAsc
            ? String(av).localeCompare(String(bv))
            : String(bv).localeCompare(String(av));
        });
      }
    }
    return list;
  }, [rows, query, searchText, sortKey, sortAsc, columns]);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  }

  if (loading) {
    return <LoadingSkeleton rows={4} />;
  }

  return (
    <div className="space-y-3 rounded-xl border border-[#DCE2EC] bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-[#272968]">{caption}</h3>
        {searchPlaceholder && searchText ? (
          <label className="block w-full sm:w-64">
            <span className="sr-only">{searchPlaceholder}</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="min-h-[40px] w-full rounded-lg border border-[#6E7C91] bg-white px-3 py-1.5 text-sm text-[#333333] focus:border-[#3B3E95] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
            />
          </label>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <div
          className="overflow-x-auto focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
          tabIndex={0}
          role="region"
          aria-label={caption}
        >
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead>
              <tr className="border-b border-[#DCE2EC] bg-[#F4F7FB] text-xs font-semibold uppercase tracking-wide text-[#5E5399]">
                {columns.map((col) => {
                  const isSorted = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={
                        isSorted ? (sortAsc ? "ascending" : "descending") : undefined
                      }
                      className="px-3 py-2.5"
                    >
                      {col.sortValue ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className="inline-flex items-center gap-1 font-semibold text-[#5E5399] hover:text-[#272968] focus:outline-none focus:ring-2 focus:ring-[#3B3E95]"
                        >
                          {col.header}
                          <span aria-hidden="true">{isSorted ? (sortAsc ? "↑" : "↓") : "↕"}</span>
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E9F0]">
              {filtered.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8FAFC]">
                  {columns.map((col) => (
                    <td key={col.key} className="px-3 py-3 align-top text-[#333333]">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-[#5E5399]">
        Showing {filtered.length} of {rows.length} synthetic record(s).
      </p>
    </div>
  );
}
