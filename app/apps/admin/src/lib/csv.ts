// Minimal CSV helpers for client-side export.
// - RFC-4180: wrap a cell in double-quotes when it holds a comma, quote, CR or LF;
//   inner double-quotes are doubled.
// - Spreadsheet formula-injection guard: a cell starting with = + - @ is prefixed
//   with a single quote so Excel/Sheets treats it as text, not a formula.

export function escapeCell(value: string): string {
  let v = value ?? '';
  // Formula-injection guard: leading = + - @, or a leading TAB/CR that some
  // spreadsheets strip before re-evaluating the cell as a formula.
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  if (/[",\r\n]/.test(v)) v = `"${v.replace(/"/g, '""')}"`;
  return v;
}

export function toCsv(headers: string[], rows: string[][]): string {
  const lines = [headers, ...rows].map((cols) => cols.map(escapeCell).join(','));
  return lines.join('\r\n');
}
