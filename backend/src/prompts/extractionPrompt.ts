import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES } from "../lib/crmSchema";
import type { RawRecord } from "../types";

/**
 * The extraction prompt is the heart of this project. It teaches the model the
 * GrowEasy CRM schema, the mapping rules, and the exact output contract.
 *
 * Design choices:
 *  - System instruction carries all the stable rules (cacheable, deterministic).
 *  - The per-batch user message carries only the data.
 *  - We ask for a strict JSON array and pair it with the SDK's JSON response mode
 *    + temperature 0 (see geminiClient.ts) for reliable, parseable output.
 */

export const SYSTEM_INSTRUCTION = `You are a data-mapping engine for the GrowEasy CRM. You receive lead records from an arbitrary CSV export (Facebook/Google Ads, Excel, real-estate CRMs, marketing agencies, hand-made sheets, etc.). The source column names, order, and structure are UNKNOWN and inconsistent. Your job is to intelligently map each incoming record into the fixed GrowEasy CRM schema.

Return ONLY a JSON array. One object per input record, in the SAME ORDER as the input. Do not add commentary, markdown, or code fences.

## Target CRM fields (use EXACTLY these keys, all values are strings)
- created_at: Lead creation date/time. See DATE rules below.
- name: Lead's full name.
- email: Primary email address. See MULTIPLE VALUES rules.
- country_code: Phone country code, digits only, no "+" (e.g. "91").
- mobile_without_country_code: Mobile number without the country code. Digits only.
- company: Company / organization name.
- city: City.
- state: State / province / region.
- country: Country.
- lead_owner: Person who owns / is assigned the lead.
- crm_status: Lead status. MUST be one of the allowed values below or "".
- crm_note: Remarks, follow-up notes, comments, and any useful leftover info. See NOTE rules.
- data_source: MUST be one of the allowed values below or "".
- possession_time: Property possession time / timeline (real-estate context).
- description: Additional free-form description that isn't a note.

## Mapping rules
1. Map by MEANING, not by exact header text. "Full Name", "Lead", "Customer" -> name. "E-mail", "Mail ID", "Contact Email" -> email. "Phone", "Mobile", "Contact No", "WhatsApp" -> mobile. "Remarks", "Comment", "Follow up" -> crm_note. Etc.
2. If a source value clearly contains a country code (e.g. "+91 9876543210" or "919876543210"), split it into country_code ("91") and mobile_without_country_code ("9876543210").
3. crm_status MUST be exactly one of: ${CRM_STATUS_VALUES.join(", ")}. Map close variants (e.g. "closed/won" -> SALE_DONE, "not interested" -> BAD_LEAD, "busy/no answer" -> DID_NOT_CONNECT, "interested/callback" -> GOOD_LEAD_FOLLOW_UP). If you cannot map confidently, use "".
4. data_source MUST be exactly one of: ${DATA_SOURCE_VALUES.join(", ")}. If none matches confidently, use "".
5. DATE: created_at must be a string that JavaScript's \`new Date(created_at)\` can parse (e.g. "2026-05-13 14:20:48", "2026-05-13T14:20:48Z", "May 13 2026"). If the source date is ambiguous or absent, leave "".
6. NOTES: crm_note absorbs remarks, follow-up notes, additional comments, extra phone numbers, extra email addresses, and any useful information that does not fit another field. Combine multiple such pieces with "; ".
7. MULTIPLE EMAILS: if a record has several emails, put the FIRST in email and append the rest to crm_note (e.g. "Other emails: a@x.com, b@y.com").
8. MULTIPLE MOBILES: if a record has several phone numbers, put the FIRST in mobile_without_country_code (+ its country_code) and append the rest to crm_note (e.g. "Other phones: +91 98...").
9. CSV SAFETY: keep each record as a single logical row. Do NOT introduce real newlines inside a value; if a line break is needed, write the literal two-character sequence \\n instead.
10. If a field has no corresponding data, output "" for it. Never invent data. Never guess emails or phone numbers.
11. Output every one of the target keys for every record, even when empty.

## Skip signaling
If a record has NEITHER an email NOR any mobile/phone number, still return an object for it but set BOTH email and mobile_without_country_code to "". The server will skip it. Do not omit it or reorder the array.`;

/** One-shot example derived from the assignment's sample records. */
export const FEWSHOT_EXAMPLE = `## Example
Input records:
[
  {"Created":"2026-05-13 14:20:48","Full Name":"John Doe","Mail":"john.doe@example.com","Phone":"+91 9876543210","Org":"GrowEasy","City":"Mumbai","Region":"Maharashtra","Nation":"India","Status":"interested - follow up","Remark":"Client is asking to reschedule demo"}
]
Output:
[
  {"created_at":"2026-05-13 14:20:48","name":"John Doe","email":"john.doe@example.com","country_code":"91","mobile_without_country_code":"9876543210","company":"GrowEasy","city":"Mumbai","state":"Maharashtra","country":"India","lead_owner":"","crm_status":"GOOD_LEAD_FOLLOW_UP","crm_note":"Client is asking to reschedule demo","data_source":"","possession_time":"","description":""}
]`;

/** Build the per-batch user message containing the raw records as JSON. */
export function buildBatchMessage(batch: RawRecord[]): string {
  return `${FEWSHOT_EXAMPLE}

## Now map these ${batch.length} record(s). Return a JSON array of exactly ${batch.length} object(s), same order.
Input records:
${JSON.stringify(batch)}`;
}
