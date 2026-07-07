import Papa from "papaparse";
import type { RawRow } from "./types";

export interface ParsedCsv {
  headers: string[];
  rows: RawRow[];
}

/**
 * Parse a CSV File in the browser for the preview step. Column names are read
 * straight from the file — never assumed. Values are coerced to strings so the
 * preview table and the backend payload stay consistent.
 */
export function parseCsvFile(file: File): Promise<ParsedCsv> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, unknown>>(file, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h, i) => (h?.trim() ? h.trim() : `column_${i + 1}`),
      complete: (results) => {
        const headers = (results.meta.fields ?? []).filter(Boolean);
        const rows: RawRow[] = results.data.map((row) => {
          const out: RawRow = {};
          for (const h of headers) {
            const v = row[h];
            out[h] = v == null ? "" : String(v);
          }
          return out;
        });
        resolve({ headers, rows });
      },
      error: (err) => reject(err),
    });
  });
}
