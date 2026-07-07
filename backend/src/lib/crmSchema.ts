import { z } from "zod";

/**
 * GrowEasy CRM target schema.
 *
 * These are the ONLY fields the importer produces. Column names in the source
 * CSV are never assumed — the AI maps whatever it receives into this shape.
 */

export const CRM_STATUS_VALUES = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;

export const DATA_SOURCE_VALUES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;

export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];
export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

/**
 * The 16 CRM fields in canonical order. Used both for validation and to render
 * a stable column order in the frontend result table / CSV export.
 */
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

/**
 * Lenient schema for what the AI returns. Every field is an optional string so a
 * malformed / partial batch never throws — `validate.ts` normalizes afterwards.
 * Enums are validated (not coerced) here; coercion to the allowed set happens in
 * validate.ts so we can record when a value was dropped.
 */
export const RawCrmRecordSchema = z
  .object({
    created_at: z.string().optional(),
    name: z.string().optional(),
    email: z.string().optional(),
    country_code: z.string().optional(),
    mobile_without_country_code: z.string().optional(),
    company: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    lead_owner: z.string().optional(),
    crm_status: z.string().optional(),
    crm_note: z.string().optional(),
    data_source: z.string().optional(),
    possession_time: z.string().optional(),
    description: z.string().optional(),
  })
  .passthrough();

export type RawCrmRecord = z.infer<typeof RawCrmRecordSchema>;

/** Fully normalized CRM record — every field present as a string. */
export type CrmRecord = Record<CrmField, string>;

export function emptyCrmRecord(): CrmRecord {
  return CRM_FIELDS.reduce((acc, field) => {
    acc[field] = "";
    return acc;
  }, {} as CrmRecord);
}
