import { parseTable } from "@/lib/table";
import { cn } from "@/lib/utils";

export interface TableBlockValue {
  title?: string;
  rows?: string;
  header?: boolean;
  note?: string;
}

/** Article table from pasted text (see lib/table.ts). */
export function TableBlock({ value, className }: { value: TableBlockValue; className?: string }) {
  const rows = parseTable(value.rows);
  if (rows.length === 0) return null;
  const header = value.header !== false && rows.length > 1;
  const body = header ? rows.slice(1) : rows;
  return (
    <figure className={cn("article-widget not-prose", className)}>
      {value.title && <p className="mb-2 text-base font-bold text-ink">{value.title}</p>}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full text-left text-sm">
          {header && (
            <thead>
              <tr className="bg-ink text-ink-foreground">
                {rows[0].map((c, i) => <th key={i} scope="col" className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider">{c}</th>)}
              </tr>
            </thead>
          )}
          <tbody>
            {body.map((r, ri) => (
              <tr key={ri} className="border-t border-border first:border-t-0 even:bg-muted/40">
                {r.map((c, ci) => <td key={ci} className={cn("px-4 py-2.5 align-top text-foreground/85", ci === 0 && "font-semibold text-ink")}>{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {value.note && <figcaption className="mt-2 text-[0.8125rem] text-muted-foreground">{value.note}</figcaption>}
    </figure>
  );
}
