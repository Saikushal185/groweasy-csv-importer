import { parse } from "csv-parse/sync";
import type { RawRecord } from "../types";

/**
 * Parse a CSV buffer/string into raw records. Column names are NOT assumed — we
 * simply return each row keyed by whatever headers the file provides.
 *
 * Uses csv-parse with tolerant options so real-world exports (quoted fields,
 * embedded newlines, ragged columns, BOMs) parse without throwing.
 */
export function parseCsv(input: string | Buffer): RawRecord[] {
  const text = typeof input === "string" ? input : input.toString("utf-8");

  const records = parse(text, {
    columns: (header: string[]) => normalizeHeaders(header),
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    relax_quotes: true,
    trim: true,
  }) as RawRecord[];

  // Drop rows where every value is empty (blank lines, trailing commas).
  return records.filter((row) =>
    Object.values(row).some((v) => v != null && String(v).trim() !== "")
  );
}

/**
 * Make headers safe and unique. Blank headers become `column_N`; duplicates get
 * a numeric suffix so no data is silently overwritten.
 */
function normalizeHeaders(header: string[]): string[] {
  const seen = new Map<string, number>();
  return header.map((raw, index) => {
    let name = (raw ?? "").trim();
    if (name === "") name = `column_${index + 1}`;
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    return count === 0 ? name : `${name}_${count + 1}`;
  });
}
