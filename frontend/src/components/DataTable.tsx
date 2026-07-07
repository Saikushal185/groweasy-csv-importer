"use client";

import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

interface DataTableProps {
  columns: string[];
  rows: Record<string, string>[];
  /** Optional per-column min width in px. */
  minColWidth?: number;
  /** Max height of the scroll area. */
  maxHeight?: number;
}

const ROW_HEIGHT = 44;

/**
 * Responsive, virtualized table with sticky headers and both horizontal and
 * vertical scrolling. Row virtualization keeps large CSVs fast.
 */
export function DataTable({
  columns,
  rows,
  minColWidth = 150,
  maxHeight = 420,
}: DataTableProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
  });

  const items = virtualizer.getVirtualItems();
  const totalWidth = columns.length * minColWidth;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
      <div
        ref={scrollRef}
        className="nice-scroll overflow-auto"
        style={{ maxHeight }}
      >
        <div style={{ width: Math.max(totalWidth, 0), minWidth: "100%" }}>
          {/* Sticky header */}
          <div
            className="sticky top-0 z-10 flex bg-slate-100 text-xs font-semibold uppercase tracking-wide text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300"
            style={{ height: ROW_HEIGHT }}
          >
            {columns.map((col) => (
              <div
                key={col}
                className="flex shrink-0 items-center truncate px-4"
                style={{ width: minColWidth }}
                title={col}
              >
                {col}
              </div>
            ))}
          </div>

          {/* Virtualized rows */}
          <div
            style={{ height: virtualizer.getTotalSize(), position: "relative" }}
          >
            {items.map((item) => {
              const row = rows[item.index];
              return (
                <div
                  key={item.key}
                  className={[
                    "absolute left-0 flex w-full border-t border-slate-100 text-sm dark:border-slate-800",
                    item.index % 2 === 0
                      ? "bg-white dark:bg-slate-900"
                      : "bg-slate-50/60 dark:bg-slate-900/40",
                  ].join(" ")}
                  style={{
                    height: ROW_HEIGHT,
                    transform: `translateY(${item.start}px)`,
                  }}
                >
                  {columns.map((col) => (
                    <div
                      key={col}
                      className="flex shrink-0 items-center truncate px-4 text-slate-700 dark:text-slate-200"
                      style={{ width: minColWidth }}
                      title={row[col] ?? ""}
                    >
                      {row[col] ?? ""}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
