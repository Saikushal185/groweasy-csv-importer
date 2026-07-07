import { describe, it, expect } from "vitest";
import { parseCsv } from "../src/services/csvParser";

describe("parseCsv", () => {
  it("parses arbitrary headers without assuming names", () => {
    const rows = parseCsv("Full Name,E-mail\nJohn,john@x.com\n");
    expect(rows).toHaveLength(1);
    expect(rows[0]["Full Name"]).toBe("John");
    expect(rows[0]["E-mail"]).toBe("john@x.com");
  });

  it("handles quoted fields with embedded commas and newlines", () => {
    const csv = 'name,note\n"Jane","hello, world\nsecond line"\n';
    const rows = parseCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].note).toContain("hello, world");
  });

  it("gives blank headers stable names and dedupes duplicates", () => {
    const rows = parseCsv("email,,email\na@x.com,x,b@y.com\n");
    expect(rows[0].email).toBe("a@x.com");
    expect(rows[0].column_2).toBe("x");
    expect(rows[0].email_2).toBe("b@y.com");
  });

  it("drops fully empty rows", () => {
    const rows = parseCsv("a,b\n1,2\n,\n\n3,4\n");
    expect(rows).toHaveLength(2);
  });

  it("tolerates ragged column counts", () => {
    const rows = parseCsv("a,b,c\n1,2\n1,2,3,4\n");
    expect(rows).toHaveLength(2);
  });
});
