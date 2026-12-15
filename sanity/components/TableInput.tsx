"use client";

import { Card, Stack, Text } from "@sanity/ui";
import type { ObjectInputProps } from "sanity";
import { parseTable } from "../../lib/table";

/** Table block fields plus a live preview of how the pasted rows will be split. */
export function TableInput(props: ObjectInputProps) {
  const value = props.value as { rows?: string; header?: boolean } | undefined;
  const rows = parseTable(value?.rows).slice(0, 12);
  const header = value?.header !== false && rows.length > 1;
  return (
    <Stack gap={4}>
      {props.renderDefault(props)}
      {rows.length > 0 && (
        <Card padding={3} radius={2} border tone="transparent" style={{ overflowX: "auto" }}>
          <Stack gap={3}>
            <Text size={1} muted>Podgląd ({rows.length >= 12 ? "pierwsze 12 wierszy" : `${rows.length} × ${rows[0].length}`})</Text>
            <table style={{ borderCollapse: "collapse", fontSize: 13, width: "100%" }}>
              <tbody>
                {rows.map((r, ri) => (
                  <tr key={ri} style={{ fontWeight: header && ri === 0 ? 700 : 400, borderTop: ri ? "1px solid var(--card-border-color)" : undefined }}>
                    {r.map((c, ci) => <td key={ci} style={{ padding: "4px 8px", whiteSpace: "nowrap" }}>{c}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
