"use client";

interface ProgressBarProps {
  processed: number;
  total: number;
  label?: string;
}

/** Determinate progress bar with an animated shimmer overlay. */
export function ProgressBar({ processed, total, label }: ProgressBarProps) {
  const pct = total > 0 ? Math.min(100, Math.round((processed / total) * 100)) : 0;
  return (
    <div className="w-full">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-medium text-slate-700 dark:text-slate-200">
          {label ?? "Extracting with AI…"}
        </span>
        <span className="tabular-nums text-slate-500 dark:text-slate-400">
          {processed}/{total} rows · {pct}%
        </span>
      </div>
      <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-brand to-orange-400 transition-all duration-500 ease-out"
          style={{ width: `${Math.max(pct, 4)}%` }}
        />
        {/* Shimmer only while in flight */}
        {pct < 100 && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="animate-shimmer h-full w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent dark:via-white/20" />
          </div>
        )}
      </div>
    </div>
  );
}
