/**
 * Minimal CSV writing helpers (RFC 4180 style): every field is quoted and
 * embedded quotes are doubled, so descriptions containing commas, quotes, or
 * newlines can never break a row.
 */

/**
 * Spreadsheet apps execute cells starting with = + - @ (or a stray tab/CR)
 * as formulas even inside quoted CSV fields, so a description like
 * =HYPERLINK(...) would run on open. Plain numbers (e.g. -5.00) are left
 * untouched; anything else gets a leading apostrophe, which Excel and
 * Sheets treat as "display as text".
 */
export function csvEscape(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (s.length > 0 && "=+-@\t\r".includes(s[0]) && !/^-?\d+(\.\d+)?$/.test(s)) {
    s = "'" + s;
  }
  return '"' + s.replace(/"/g, '""') + '"';
}

export function csvRow(...fields: unknown[]): string {
  return fields.map(csvEscape).join(",") + "\r\n";
}
