import { describe, it, expect } from "vitest";
import { parseCsvFile } from "../src/lib/csv";

/** Minimal File polyfill for node: papaparse reads .text() / stream. */
function csvFile(content: string, name = "test.csv"): File {
  return new File([content], name, { type: "text/csv" });
}

describe("parseCsvFile", () => {
  it("reads headers and rows without assuming column names", async () => {
    const { headers, rows } = await parseCsvFile(
      csvFile("Full Name,E-mail\nJohn,john@x.com\n")
    );
    expect(headers).toEqual(["Full Name", "E-mail"]);
    expect(rows).toHaveLength(1);
    expect(rows[0]["Full Name"]).toBe("John");
  });

  it("names blank headers and stringifies values", async () => {
    const { headers, rows } = await parseCsvFile(
      csvFile("a,,c\n1,2,3\n")
    );
    expect(headers).toContain("column_2");
    expect(rows[0].a).toBe("1");
  });
});
