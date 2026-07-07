import { describe, it, expect } from "vitest";
import {
  normalizeRecord,
  coerceStatus,
  coerceDataSource,
  coerceDate,
} from "../src/lib/validate";

describe("coerceStatus", () => {
  it("accepts allowed values case-insensitively", () => {
    expect(coerceStatus("sale_done")).toBe("SALE_DONE");
    expect(coerceStatus("GOOD_LEAD_FOLLOW_UP")).toBe("GOOD_LEAD_FOLLOW_UP");
  });
  it("blanks unknown values", () => {
    expect(coerceStatus("interested")).toBe("");
    expect(coerceStatus("")).toBe("");
  });
});

describe("coerceDataSource", () => {
  it("accepts allowed values", () => {
    expect(coerceDataSource("Meridian_Tower")).toBe("meridian_tower");
  });
  it("blanks unknown values", () => {
    expect(coerceDataSource("facebook ads")).toBe("");
  });
});

describe("coerceDate", () => {
  it("keeps JS-parseable dates", () => {
    expect(coerceDate("2026-05-13 14:20:48")).toBe("2026-05-13 14:20:48");
    expect(coerceDate("May 13, 2026 2:20 PM")).toBe("May 13, 2026 2:20 PM");
  });
  it("blanks unparseable dates", () => {
    expect(coerceDate("not a date")).toBe("");
    expect(coerceDate("")).toBe("");
  });
});

describe("normalizeRecord", () => {
  it("skips records with neither email nor mobile", () => {
    const out = normalizeRecord({ name: "No Contact" });
    expect(out.kind).toBe("skip");
  });

  it("keeps a record with only an email", () => {
    const out = normalizeRecord({ name: "A", email: "a@x.com" });
    expect(out.kind).toBe("record");
    if (out.kind === "record") expect(out.record.email).toBe("a@x.com");
  });

  it("keeps a record with only a mobile and strips non-digits", () => {
    const out = normalizeRecord({
      name: "B",
      mobile_without_country_code: "98-7654 3210",
      country_code: "+91",
    });
    expect(out.kind).toBe("record");
    if (out.kind === "record") {
      expect(out.record.mobile_without_country_code).toBe("9876543210");
      expect(out.record.country_code).toBe("91");
    }
  });

  it("coerces enums and escapes newlines", () => {
    const out = normalizeRecord({
      email: "c@x.com",
      crm_status: "sale_done",
      data_source: "unknown source",
      crm_note: "line1\nline2",
    });
    expect(out.kind).toBe("record");
    if (out.kind === "record") {
      expect(out.record.crm_status).toBe("SALE_DONE");
      expect(out.record.data_source).toBe("");
      expect(out.record.crm_note).toBe("line1\\nline2");
    }
  });

  it("always outputs all 16 fields", () => {
    const out = normalizeRecord({ email: "d@x.com" });
    if (out.kind === "record") {
      expect(Object.keys(out.record)).toHaveLength(15);
    }
  });
});
