import { describe, it, expect, vi } from "vitest";
import { extractRecords } from "../src/services/extractor";
import type { RawRecord } from "../src/types";

const rows: RawRecord[] = [
  { name: "A", email: "a@x.com" },
  { name: "B", mobile: "9876543210" },
  { name: "C no contact" },
];

describe("extractRecords", () => {
  it("imports valid records and skips those with no contact", async () => {
    // Fake AI: echoes rows into CRM shape by position.
    const runBatch = vi.fn(async () => [
      { name: "A", email: "a@x.com" },
      { name: "B", mobile_without_country_code: "9876543210" },
      { name: "C no contact" },
    ]);

    const result = await extractRecords(rows, { runBatch });
    expect(result.totalImported).toBe(2);
    expect(result.totalSkipped).toBe(1);
    expect(result.skipped[0].reason).toMatch(/no mobile/i);
  });

  it("retries then skips a persistently failing batch", async () => {
    const runBatch = vi.fn(async () => {
      throw new Error("boom");
    });
    const result = await extractRecords(rows, { runBatch });
    expect(result.totalImported).toBe(0);
    expect(result.totalSkipped).toBe(3);
    // 1 initial + MAX_RETRIES (default 2) = 3 attempts.
    expect(runBatch).toHaveBeenCalledTimes(3);
  });

  it("emits progress events per batch", async () => {
    const runBatch = vi.fn(async () => rows.map((r) => r));
    const events: number[] = [];
    await extractRecords(rows, {
      runBatch,
      onProgress: (e) => events.push(e.processedRows ?? 0),
    });
    expect(events.at(-1)).toBe(rows.length);
  });
});
