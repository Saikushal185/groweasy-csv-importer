import type { CrmRecord } from "./lib/crmSchema";

/** A raw record parsed from the uploaded CSV. Keys are the source headers. */
export type RawRecord = Record<string, string>;

/** A record that was dropped during extraction, with a human-readable reason. */
export interface SkippedRecord {
  rowIndex: number;
  reason: string;
  raw: RawRecord;
}

export interface ImportResult {
  records: CrmRecord[];
  totalImported: number;
  totalSkipped: number;
  skipped: SkippedRecord[];
}

/** Progress event emitted over SSE while batches are processed. */
export interface ProgressEvent {
  type: "progress" | "done" | "error";
  processedBatches?: number;
  totalBatches?: number;
  processedRows?: number;
  totalRows?: number;
  result?: ImportResult;
  message?: string;
}
