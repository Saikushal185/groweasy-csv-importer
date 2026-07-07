"use client";

import type { ImportResult } from "@/lib/types";

/** Summary cards: total imported / total skipped, with skip reasons. */
export function ImportSummary({ result }: { result: ImportResult }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <StatCard
          label="Total imported"
          value={result.totalImported}
          tone="success"
        />
        <StatCard
          label="Total skipped"
          value={result.totalSkipped}
          tone="muted"
        />
      </div>

      {result.skipped.length > 0 && (
        <details className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <summary className="cursor-pointer font-medium text-slate-700 dark:text-slate-200">
            {result.skipped.length} skipped record
            {result.skipped.length === 1 ? "" : "s"} — view reasons
          </summary>
          <ul className="mt-3 space-y-1 text-slate-600 dark:text-slate-400">
            {result.skipped.map((s) => (
              <li key={s.rowIndex}>
                Row {s.rowIndex + 1}: {s.reason}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone: "success" | "muted";
}) {
  const toneClasses =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300"
      : "border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300";
  return (
    <div className={`rounded-xl border p-4 ${toneClasses}`}>
      <div className="text-3xl font-bold tabular-nums">{value}</div>
      <div className="text-sm">{label}</div>
    </div>
  );
}
