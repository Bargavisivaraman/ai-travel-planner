import { describe, expect, it } from "vitest";
import { csvEscape, csvRow } from "@/lib/csv";

describe("csvEscape", () => {
  it("quotes every field and doubles embedded quotes", () => {
    expect(csvEscape("plain")).toBe('"plain"');
    expect(csvEscape('a "quoted" word')).toBe('"a ""quoted"" word"');
    expect(csvEscape(null)).toBe('""');
    expect(csvEscape(undefined)).toBe('""');
  });

  it("keeps commas and newlines inside the quotes", () => {
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape("line1\nline2")).toBe('"line1\nline2"');
  });

  it("neutralizes spreadsheet formula prefixes", () => {
    expect(csvEscape('=HYPERLINK("http://evil")')).toBe(
      '"\'=HYPERLINK(""http://evil"")"',
    );
    expect(csvEscape("+SUM(A1:A9)")).toBe('"\'+SUM(A1:A9)"');
    expect(csvEscape("@cmd")).toBe('"\'@cmd"');
    expect(csvEscape("-2+3")).toBe('"\'-2+3"');
  });

  it("leaves plain numbers untouched, including negatives", () => {
    expect(csvEscape("-5.00")).toBe('"-5.00"');
    expect(csvEscape(42)).toBe('"42"');
    expect(csvEscape(4.5)).toBe('"4.5"');
  });
});

describe("csvRow", () => {
  it("joins fields with commas and ends with CRLF", () => {
    expect(csvRow("a,b", "c")).toBe('"a,b","c"\r\n');
  });
});
