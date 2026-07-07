import Papa from "papaparse";
import { CRM_FIELDS, type CrmRecord } from "./types";

/**
 * Serialize the extracted CRM records to a CSV string in canonical field order
 * and trigger a browser download. Uses PapaParse for correct quoting/escaping.
 */
export function downloadRecordsAsCsv(
  records: CrmRecord[],
  fileName = "groweasy_crm_export.csv"
): void {
  const csv = Papa.unparse(
    { fields: [...CRM_FIELDS], data: records.map((r) => CRM_FIELDS.map((f) => r[f] ?? "")) },
    { quotes: true }
  );

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
