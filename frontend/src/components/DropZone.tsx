"use client";

import { useCallback, useRef, useState } from "react";
import { UploadCloudIcon, AlertIcon } from "./icons";

interface DropZoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

/** Drag & drop + click-to-browse CSV upload zone. */
export function DropZone({ onFile, disabled }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      setError(null);
      const file = files?.[0];
      if (!file) return;
      const isCsv =
        file.type === "text/csv" || file.name.toLowerCase().endsWith(".csv");
      if (!isCsv) {
        setError("That doesn't look like a .csv file. Please choose a CSV.");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError("File is larger than 5 MB. Please upload a smaller CSV.");
        return;
      }
      onFile(file);
    },
    [onFile]
  );

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        aria-disabled={disabled}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !disabled) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) handleFiles(e.dataTransfer.files);
        }}
        className={[
          "group relative flex flex-col items-center justify-center gap-4 overflow-hidden rounded-2xl border-2 border-dashed px-6 py-12 text-center outline-none transition-all duration-200 sm:py-16",
          disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer",
          dragging
            ? "scale-[1.01] border-brand bg-brand/10"
            : "border-slate-300 hover:border-brand hover:bg-brand/[0.04] focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand/20 dark:border-slate-700 dark:hover:bg-brand/[0.06]",
        ].join(" ")}
      >
        <div
          className={[
            "flex h-14 w-14 items-center justify-center rounded-2xl bg-brand/10 text-brand transition-transform duration-200",
            dragging ? "scale-110" : "group-hover:scale-105",
          ].join(" ")}
        >
          <UploadCloudIcon className="h-7 w-7" />
        </div>
        <div className="space-y-1">
          <p className="text-base font-semibold sm:text-lg">
            {dragging ? "Drop it right here" : "Drop your CSV file here"}
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            or{" "}
            <span className="font-medium text-brand underline-offset-2 group-hover:underline">
              click to browse
            </span>
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          Any CSV layout · .csv · max 5 MB
        </span>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          disabled={disabled}
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>
      {error && (
        <p className="mt-3 flex items-center gap-1.5 text-sm text-red-600 dark:text-red-400">
          <AlertIcon className="h-4 w-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}
