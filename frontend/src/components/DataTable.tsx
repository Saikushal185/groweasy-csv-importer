"use client";

import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

interface DataTableProps {
  columns: string[];
  rows: Record<string, string>[];
  /** Per-column width in px (also the min width before horizontal scroll). */
  colWidth?: number;
  /** Max height of the scroll area. */
  maxHeight?: number;
}

const ROW_HEIGHT = 46;

/**
 * Responsive, virtualized table with sticky headers and both horizontal and
 * vertical scrolling. Row virtualization keeps large CSVs fast and smooth.
 */
export function DataTable({
  columns,
  rows,
  colWidth = 170,
  maxHeight = 440,
}: DataTableProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const items = virtualizer.getVirtualItems();
  const totalWidth = columns.length * colWidth;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div ref={scrollRef} className="nice-scroll overflow-auto" style={{ maxHeight }}>
        <div style={{ width: Math.max(totalWidth, 0), minWidth: "100%" }}>
          {/* Sticky header */}
          <div
            className="sticky top-0 z-10 flex bg-slate-50/95 text-[11px] font-semibold uppercase tracking-wider text-slate-500 backdrop-blur supports-[backdrop-filter]:bg-slate-50/80 dark:bg-slate-800/95 dark:text-slate-400 dark:supports-[backdrop-filter]:bg-slate-800/80"
            style={{ height: ROW_HEIGHT }}
          >
            {columns.map((col) => (
              <div
                key={col}
                className="flex shrink-0 items-center truncate border-b border-slate-200 px-4 dark:border-slate-700"
                style={{ width: colWidth }}
                title={col}
              >
                {col}
              </div>
            ))}
          </div>

          {/* Virtualized rows */}
          <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
            {items.map((item) => {
              const row = rows[item.index];
              return (
                <div
                  key={item.key}
                  className={[
                    "absolute left-0 flex w-full text-sm transition-colors hover:bg-brand/[0.04] dark:hover:bg-brand/[0.08]",
                    item.index % 2 === 0
                      ? "bg-white dark:bg-slate-900"
                      : "bg-slate-50/50 dark:bg-slate-900/40",
                  ].join(" ")}
                  style={{
                    height: ROW_HEIGHT,
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  {columns.map((col) => {
                    const value = row[col] ?? "";
                    return (
                      <div
                        key={col}
                        className="flex shrink-0 items-center truncate border-b border-slate-100 px-4 text-slate-700 dark:border-slate-800 dark:text-slate-200"
                        style={{ width: colWidth }}
                        title={value}
                      >
                        {value === "" ? (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        ) : (
                          value
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
