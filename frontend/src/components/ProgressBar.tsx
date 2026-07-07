"use client";

interface ProgressBarProps {
  processed: number;
  total: number;
  label?: string;
}

/** Determinate progress bar for AI batch processing. */
export function ProgressBar({ processed, total, label }: ProgressBarProps) {
  const pct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="mb-1 flex items-center justify-between text-sm text-slate-600 dark:text-slate-300">
        <span>{label ?? "Extracting with AI…"}</span>
        <span className="tabular-nums">
          {processed}/{total} rows · {pct}%
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-brand transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
