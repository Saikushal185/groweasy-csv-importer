import {
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
  RawCrmRecordSchema,
  emptyCrmRecord,
  type CrmRecord,
  type CrmStatus,
  type DataSource,
} from "./crmSchema";

/**
 * Deterministic post-processing of a single AI-produced record. The AI is
 * instructed to follow the CRM rules, but we ALSO enforce them here so the final
 * output is guaranteed valid regardless of model drift:
 *  - enums coerced to the allowed set (or blank)
 *  - created_at kept only if `new Date(...)` parses it
 *  - newlines escaped so each record stays one CSV row
 *  - the skip rule (no email AND no mobile) is applied by the caller
 */

export type NormalizeOutcome =
  | { kind: "record"; record: CrmRecord }
  | { kind: "skip"; reason: string };

export function normalizeRecord(input: unknown): NormalizeOutcome {
  const parsed = RawCrmRecordSchema.safeParse(input);
  if (!parsed.success) {
    return { kind: "skip", reason: "AI returned a malformed record object" };
  }

  const raw = parsed.data;
  const record = emptyCrmRecord();

  for (const key of Object.keys(record) as (keyof CrmRecord)[]) {
    const value = raw[key];
    record[key] = escapeNewlines(clean(value));
  }

  record.country_code = digitsOnly(record.country_code);
  record.mobile_without_country_code = digitsOnly(
    record.mobile_without_country_code
  );
  record.crm_status = coerceStatus(record.crm_status);
  record.data_source = coerceDataSource(record.data_source);
  record.created_at = coerceDate(record.created_at);

  // Skip rule: a record with neither email nor mobile is not importable.
  if (record.email.trim() === "" && record.mobile_without_country_code.trim() === "") {
    return { kind: "skip", reason: "No email and no mobile number" };
  }

  return { kind: "record", record };
}

function clean(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

/** Replace real newlines/CR with the literal escape so a record stays one row. */
function escapeNewlines(value: string): string {
  return value.replace(/\r\n|\r|\n/g, "\\n");
}

function digitsOnly(value: string): string {
  return value.replace(/[^\d]/g, "");
}

export function coerceStatus(value: string): CrmStatus | "" {
  const upper = value.trim().toUpperCase();
  return (CRM_STATUS_VALUES as readonly string[]).includes(upper)
    ? (upper as CrmStatus)
    : "";
}

export function coerceDataSource(value: string): DataSource | "" {
  const lower = value.trim().toLowerCase();
  return (DATA_SOURCE_VALUES as readonly string[]).includes(lower)
    ? (lower as DataSource)
    : "";
}

/** Keep created_at only if JS can parse it; otherwise blank it. */
export function coerceDate(value: string): string {
  const trimmed = value.trim();
  if (trimmed === "") return "";
  const ts = new Date(trimmed).getTime();
  return Number.isNaN(ts) ? "" : trimmed;
}
