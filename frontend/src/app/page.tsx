"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { DropZone } from "@/components/DropZone";
import { DataTable } from "@/components/DataTable";
import { ProgressBar } from "@/components/ProgressBar";
import { ImportSummary } from "@/components/ImportSummary";
import { ThemeToggle } from "@/components/ThemeToggle";
import { parseCsvFile } from "@/lib/csv";
import { importRowsStream } from "@/lib/api";
import { CRM_FIELDS } from "@/lib/types";
import type { ImportResult, RawRow } from "@/lib/types";

type Step = "upload" | "preview" | "processing" | "result";

interface Parsed {
  fileName: string;
  headers: string[];
  rows: RawRow[];
}

export default function Home() {
  const [step, setStep] = useState<Step>("upload");
  const [parsed, setParsed] = useState<Parsed | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ processed: 0, total: 0 });
  const abortRef = useRef<AbortController | null>(null);

  const handleFile = useCallback(async (file: File) => {
    setError(null);
    try {
      const { headers, rows } = await parseCsvFile(file);
      if (rows.length === 0) {
        setError("The CSV has no data rows.");
        return;
      }
      setParsed({ fileName: file.name, headers, rows });
      setStep("preview");
    } catch (e) {
      setError(`Could not parse CSV: ${(e as Error).message}`);
    }
  }, []);

  const handleConfirm = useCallback(async () => {
    if (!parsed) return;
    setError(null);
    setResult(null);
    setProgress({ processed: 0, total: parsed.rows.length });
    setStep("processing");

    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await importRowsStream(
        parsed.rows,
        (event) => {
          if (event.type === "progress") {
            setProgress({
              processed: event.processedRows ?? 0,
              total: event.totalRows ?? parsed.rows.length,
            });
          }
        },
        controller.signal
      );
      setResult(res);
      setStep("result");
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      setError((e as Error).message);
      setStep("preview");
    }
  }, [parsed]);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    setParsed(null);
    setResult(null);
    setError(null);
    setStep("upload");
  }, []);

  const previewColumns = useMemo(() => parsed?.headers ?? [], [parsed]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <header className="mb-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-bold text-white">
            G
          </div>
          <div>
            <h1 className="text-xl font-bold">GrowEasy CSV Importer</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Upload any CSV — AI maps it into CRM format.
            </p>
          </div>
        </div>
        <ThemeToggle />
      </header>

      <Stepper step={step} />

      {error && (
        <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {step === "upload" && (
          <div className="space-y-2">
            <h2 className="text-lg font-semibold">Step 1 — Upload CSV</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Drag &amp; drop a file or click to browse.
            </p>
            <div className="pt-3">
              <DropZone onFile={handleFile} />
            </div>
          </div>
        )}

        {step === "preview" && parsed && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold">Step 2 — Preview</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {parsed.fileName} · {parsed.rows.length} rows ·{" "}
                  {parsed.headers.length} columns. No AI has run yet.
                </p>
              </div>
              <button
                onClick={reset}
                className="text-sm font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
              >
                Choose a different file
              </button>
            </div>
            <DataTable columns={previewColumns} rows={parsed.rows} />
            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={reset}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirm}
                className="rounded-lg bg-brand px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-dark"
              >
                Confirm &amp; Import
              </button>
            </div>
          </div>
        )}

        {step === "processing" && (
          <div className="space-y-4 py-6">
            <h2 className="text-lg font-semibold">Step 3 — Importing</h2>
            <ProgressBar
              processed={progress.processed}
              total={progress.total}
            />
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Sending records to AI in batches and mapping them into CRM
              format…
            </p>
          </div>
        )}

        {step === "result" && result && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Step 4 — Parsed Result</h2>
              <button
                onClick={reset}
                className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
              >
                Import another file
              </button>
            </div>
            <ImportSummary result={result} />
            {result.records.length > 0 ? (
              <DataTable
                columns={CRM_FIELDS as unknown as string[]}
                rows={result.records}
              />
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No records were successfully imported.
              </p>
            )}
          </div>
        )}
      </section>

      <footer className="mt-8 text-center text-xs text-slate-400">
        GrowEasy AI CSV Importer · Next.js + Express + Gemini
      </footer>
    </main>
  );
}

function Stepper({ step }: { step: Step }) {
  const steps: { key: Step; label: string }[] = [
    { key: "upload", label: "Upload" },
    { key: "preview", label: "Preview" },
    { key: "processing", label: "Import" },
    { key: "result", label: "Result" },
  ];
  const activeIndex = steps.findIndex((s) => s.key === step);
  return (
    <ol className="mb-6 flex items-center gap-2 text-sm">
      {steps.map((s, i) => {
        const state =
          i < activeIndex ? "done" : i === activeIndex ? "active" : "todo";
        return (
          <li key={s.key} className="flex items-center gap-2">
            <span
              className={[
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold",
                state === "active"
                  ? "bg-brand text-white"
                  : state === "done"
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500 dark:bg-slate-800",
              ].join(" ")}
            >
              {i + 1}
            </span>
            <span
              className={
                state === "todo"
                  ? "text-slate-400"
                  : "font-medium text-slate-700 dark:text-slate-200"
              }
            >
              {s.label}
            </span>
            {i < steps.length - 1 && (
              <span className="mx-1 h-px w-6 bg-slate-300 dark:bg-slate-700" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
