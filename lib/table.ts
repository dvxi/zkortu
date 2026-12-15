/**
 * Article tables are typed or pasted as text: one row per line, cells separated by a tab
 * (copying from a web page, Excel or Google Sheets gives tabs), "|" or ";".
 * Markdown separator rows ("|---|---|") are skipped.
 */
export function parseTable(text: string | undefined | null): string[][] {
  const lines = (text ?? "").replace(/\r\n?/g, "\n").split("\n").filter((l) => l.trim() !== "");
  if (lines.length === 0) return [];
  const delimiter = lines.some((l) => l.includes("\t")) ? "\t" : lines.some((l) => l.includes("|")) ? "|" : lines.some((l) => l.includes(";")) ? ";" : null;
  const rows = lines
    .filter((l) => !(delimiter === "|" && /^\s*\|?\s*:?-{2,}/.test(l)))
    .map((l) => {
      if (!delimiter) return [l.trim()];
      let cells = l.split(delimiter);
      if (delimiter === "|") {
        if (cells[0]?.trim() === "") cells = cells.slice(1);
        if (cells.length && cells[cells.length - 1]?.trim() === "") cells = cells.slice(0, -1);
      }
      return cells.map((c) => c.trim());
    });
  const width = Math.max(...rows.map((r) => r.length));
  return rows.map((r) => [...r, ...Array(width - r.length).fill("")]);
}
