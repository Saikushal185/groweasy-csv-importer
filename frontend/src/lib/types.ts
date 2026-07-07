/** CRM fields in canonical display order — mirrors the backend schema. */
export const CRM_FIELDS = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
] as const;

export type CrmField = (typeof CRM_FIELDS)[number];
export type CrmRecord = Record<CrmField, string>;

export type RawRow = Record<string, string>;

export interface SkippedRecord {
  rowIndex: number;
  reason: string;
  raw: RawRow;
}

export interface ImportResult {
  records: CrmRecord[];
  totalImported: number;
  totalSkipped: number;
  skipped: SkippedRecord[];
}

export interface ProgressEvent {
  type: "progress" | "done" | "error";
  processedBatches?: number;
  totalBatches?: number;
  processedRows?: number;
  totalRows?: number;
  result?: ImportResult;
  message?: string;
}
