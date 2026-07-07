"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { DropZone } from "@/components/DropZone";
import { DataTable } from "@/components/DataTable";
import { ProgressBar } from "@/components/ProgressBar";
import { ImportSummary } from "@/components/ImportSummary";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AlertIcon, DownloadIcon, SpinnerIcon } from "@/components/icons";
import { parseCsvFile } from "@/lib/csv";
import { importRowsStream } from "@/lib/api";
import { downloadRecordsAsCsv } from "@/lib/exportCsv";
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
        setError("This CSV has no data rows to import.");
        return;
      }
      setParsed({ fileName: file.name, headers, rows });
      setStep("preview");
    } catch (e) {
      setError(`Could not parse this CSV: ${(e as Error).message}`);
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
      // Surface a friendly error and let the user retry from the preview.
      setError(
        `Import failed: ${(e as Error).message}. Please check the backend is reachable and try again.`
      );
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
    <div className="flex min-h-screen flex-col">
      {/* Sticky top bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/70 backdrop-blur-md dark:border-slate-800/70 dark:bg-slate-950/60">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-orange-500 text-lg font-black text-white shadow-sm">
              G
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-bold sm:text-base">
                GrowEasy CSV Importer
              </h1>
              <p className="hidden text-xs text-slate-500 dark:text-slate-400 sm:block">
                Upload any CSV — AI maps it into CRM format
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:py-10">
        <Stepper step={step} />

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              onClick={() => setError(null)}
              aria-label="Dismiss error"
              className="shrink-0 rounded-md px-1 text-red-400 hover:text-red-600 dark:hover:text-red-200"
            >
              ✕
            </button>
          </div>
        )}

        <section className="animate-fade-in-up rounded-3xl border border-slate-200 bg-white/80 p-5 shadow-sm backdrop-blur-sm sm:p-7 dark:border-slate-800 dark:bg-slate-900/70">
          {step === "upload" && (
            <div className="space-y-4">
              <PanelHeading
                step="Step 1"
                title="Upload CSV"
                subtitle="Drag & drop a file or click to browse. Any layout works — the AI maps it later."
              />
              <DropZone onFile={handleFile} />
            </div>
          )}

          {step === "preview" && parsed && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PanelHeading
                  step="Step 2"
                  title="Preview"
                  subtitle={`${parsed.fileName} · ${parsed.rows.length} rows · ${parsed.headers.length} columns. No AI has run yet.`}
                />
                <button
                  onClick={reset}
                  className="self-start text-sm font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline dark:hover:text-slate-200"
                >
                  Choose a different file
                </button>
              </div>
              <DataTable columns={previewColumns} rows={parsed.rows} />
              <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
                <button
                  onClick={reset}
                  className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirm}
                  className="rounded-xl bg-gradient-to-r from-brand to-orange-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 active:brightness-95"
                >
                  Confirm &amp; Import →
                </button>
              </div>
            </div>
          )}

          {step === "processing" && (
            <div className="space-y-5 py-4">
              <PanelHeading
                step="Step 3"
                title="Importing"
                subtitle="Sending records to AI in batches and mapping them into CRM format."
              />
              <ProgressBar processed={progress.processed} total={progress.total} />
              <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                <SpinnerIcon className="h-4 w-4 animate-spin text-brand" />
                Please keep this tab open…
              </div>
            </div>
          )}

          {step === "result" && result && (
            <div className="space-y-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PanelHeading
                  step="Step 4"
                  title="Parsed Result"
                  subtitle="AI-extracted CRM records, ready to review or export."
                />
                <div className="flex flex-wrap gap-2">
                  {result.records.length > 0 && (
                    <button
                      onClick={() => downloadRecordsAsCsv(result.records)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-medium transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                      <DownloadIcon className="h-4 w-4" />
                      Export CSV
                    </button>
                  )}
                  <button
                    onClick={reset}
                    className="rounded-xl bg-gradient-to-r from-brand to-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
                  >
                    Import another
                  </button>
                </div>
              </div>
              <ImportSummary result={result} />
              {result.records.length > 0 ? (
                <DataTable
                  columns={CRM_FIELDS as unknown as string[]}
                  rows={result.records}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No records were successfully imported. Every row was missing both
                  an email and a mobile number.
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      <footer className="mx-auto w-full max-w-5xl px-4 pb-8 pt-2 text-center text-xs text-slate-400">
        GrowEasy AI CSV Importer · Next.js + Express + Gemini
      </footer>
    </div>
  );
}

function PanelHeading({
  step,
  title,
  subtitle,
}: {
  step: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="rounded-full bg-brand/10 px-2 py-0.5 text-xs font-semibold text-brand">
          {step}
        </span>
        <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
      </div>
      <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
        {subtitle}
      </p>
    </div>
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
    <ol className="mb-6 flex items-center gap-1 overflow-x-auto pb-1 text-sm sm:gap-2">
      {steps.map((s, i) => {
        const state =
          i < activeIndex ? "done" : i === activeIndex ? "active" : "todo";
        return (
          <li key={s.key} className="flex shrink-0 items-center gap-2">
            <span
              className={[
                "flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                state === "active"
                  ? "bg-brand text-white shadow-sm shadow-brand/30"
                  : state === "done"
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
              ].join(" ")}
            >
              {state === "done" ? "✓" : i + 1}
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
              <span className="mx-1 h-px w-5 bg-slate-300 dark:bg-slate-700 sm:w-8" />
            )}
          </li>
        );
      })}
    </ol>
  );
}
