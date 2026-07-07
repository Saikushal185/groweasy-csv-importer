import { buildBatchMessage } from "../prompts/extractionPrompt";
import { normalizeRecord } from "../lib/validate";
import { extractBatch } from "./geminiClient";
import type { CrmRecord } from "../lib/crmSchema";
import type { ImportResult, ProgressEvent, RawRecord, SkippedRecord } from "../types";

const BATCH_SIZE = Number(process.env.BATCH_SIZE ?? 20);
const MAX_RETRIES = Number(process.env.MAX_RETRIES ?? 2);

export type ProgressCallback = (event: ProgressEvent) => void;

interface ExtractOptions {
  /** Injectable for tests; defaults to the real Gemini call. */
  runBatch?: (message: string) => Promise<unknown[]>;
  onProgress?: ProgressCallback;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Call the model for one batch, retrying with exponential backoff. */
async function runBatchWithRetry(
  message: string,
  runBatch: (m: string) => Promise<unknown[]>
): Promise<unknown[]> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await runBatch(message);
    } catch (err) {
      lastError = err;
      if (attempt < MAX_RETRIES) await sleep(500 * 2 ** attempt);
    }
  }
  throw lastError;
}

/**
 * Extract CRM records from raw CSV rows: batch → Gemini → normalize → apply skip
 * rule. Emits progress after each batch so the SSE endpoint can stream it.
 */
export async function extractRecords(
  rows: RawRecord[],
  options: ExtractOptions = {}
): Promise<ImportResult> {
  const runBatch = options.runBatch ?? extractBatch;
  const batches = chunk(rows, BATCH_SIZE);

  const records: CrmRecord[] = [];
  const skipped: SkippedRecord[] = [];
  let processedRows = 0;

  for (let b = 0; b < batches.length; b++) {
    const batch = batches[b];
    const baseIndex = b * BATCH_SIZE;

    let aiRecords: unknown[];
    try {
      aiRecords = await runBatchWithRetry(buildBatchMessage(batch), runBatch);
    } catch (err) {
      // Whole batch failed after retries — skip its rows rather than fail the import.
      const reason = `AI batch failed: ${(err as Error).message}`;
      batch.forEach((raw, i) =>
        skipped.push({ rowIndex: baseIndex + i, reason, raw })
      );
      processedRows += batch.length;
      options.onProgress?.(progress(b + 1, batches.length, processedRows, rows.length));
      continue;
    }

    // Align AI output back to the input rows by position.
    batch.forEach((raw, i) => {
      const outcome = normalizeRecord(aiRecords[i]);
      if (outcome.kind === "record") {
        records.push(outcome.record);
      } else {
        skipped.push({ rowIndex: baseIndex + i, reason: outcome.reason, raw });
      }
    });

    processedRows += batch.length;
    options.onProgress?.(progress(b + 1, batches.length, processedRows, rows.length));
  }

  return {
    records,
    totalImported: records.length,
    totalSkipped: skipped.length,
    skipped,
  };
}

function progress(
  processedBatches: number,
  totalBatches: number,
  processedRows: number,
  totalRows: number
): ProgressEvent {
  return { type: "progress", processedBatches, totalBatches, processedRows, totalRows };
}
