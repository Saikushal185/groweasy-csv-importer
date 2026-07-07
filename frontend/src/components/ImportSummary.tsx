"use client";

import type { ImportResult } from "@/lib/types";
import { CheckCircleIcon, MinusCircleIcon, TableIcon } from "./icons";

/** Summary cards: total records / imported / skipped, with skip reasons. */
export function ImportSummary({ result }: { result: ImportResult }) {
  const total = result.totalImported + result.totalSkipped;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Total records"
          value={total}
          tone="neutral"
          icon={<TableIcon className="h-5 w-5" />}
        />
        <StatCard
          label="Imported"
          value={result.totalImported}
          tone="success"
          icon={<CheckCircleIcon className="h-5 w-5" />}
        />
        <StatCard
          label="Skipped"
          value={result.totalSkipped}
          tone="muted"
          icon={<MinusCircleIcon className="h-5 w-5" />}
        />
      </div>

      {result.skipped.length > 0 && (
        <details className="group rounded-2xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-slate-700 dark:text-slate-200">
            <span>
              {result.skipped.length} skipped record
              {result.skipped.length === 1 ? "" : "s"} — view reasons
            </span>
            <span className="text-slate-400 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-3 space-y-1.5 text-slate-600 dark:text-slate-400">
            {result.skipped.map((s) => (
              <li key={s.rowIndex} className="flex gap-2">
                <span className="shrink-0 rounded bg-slate-100 px-1.5 font-mono text-xs text-slate-500 dark:bg-slate-800">
                  row {s.rowIndex + 1}
                </span>
                <span>{s.reason}</span>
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
  icon,
}: {
  label: string;
  value: number;
  tone: "success" | "muted" | "neutral";
  icon: React.ReactNode;
}) {
  const toneClasses: Record<typeof tone, string> = {
    success:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300",
    muted:
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300",
    neutral:
      "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200",
  };
  return (
    <div className={`flex items-center gap-3 rounded-2xl border p-4 ${toneClasses[tone]}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/60 dark:bg-white/5">
        {icon}
      </div>
      <div>
        <div className="text-2xl font-bold tabular-nums leading-none">{value}</div>
        <div className="mt-1 text-xs font-medium uppercase tracking-wide opacity-80">
          {label}
        </div>
      </div>
    </div>
  );
}
