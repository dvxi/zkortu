import { createElement } from "react";
import { RadioTower, Swords, Table2 } from "lucide-react";
import { defineArrayMember, defineField } from "sanity";
import { MatchPickerInput } from "../components/MatchPickerInput";
import { TableInput } from "../components/TableInput";
import { parseTable } from "../../lib/table";

function icon(C: typeof Table2) {
  const BlockIcon = () => createElement(C, { size: "1em", strokeWidth: 2 });
  BlockIcon.displayName = `${C.displayName ?? "Lucide"}BlockIcon`;
  return BlockIcon;
}
const manualOnly = ({ parent }: { parent?: { source?: string } }) => parent?.source !== "manual";

/** Match box: a match picked from the results (API) or built from two player profiles. */
export const matchBoxBlock = defineArrayMember({
  type: "object",
  name: "matchBox",
  title: "Mecz (box z wynikiem)",
  icon: icon(Swords),
  fields: [
    defineField({
      name: "source",
      title: "Rodzaj boxu",
      type: "string",
      initialValue: "api",
      options: { layout: "radio", list: [{ title: "Mecz z wyników (wynik i statystyki aktualizują się same)", value: "api" }, { title: "Własny box: wybierz dwóch zawodników", value: "manual" }] },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "apiMatch",
      title: "Mecz z wyników",
      type: "object",
      hidden: ({ parent }) => parent?.source === "manual",
      components: { input: MatchPickerInput },
      // snapshot written by MatchPickerInput (lib/article-blocks.ts → MatchSnapshot)
      fields: [
        ...["matchId", "date", "time", "tournament", "round", "tour", "player1", "player1Key", "player1Country", "player2", "player2Key", "player2Country", "status", "statusLabel", "sets"].map(
          (name) => defineField({ name, type: "string" }),
        ),
        defineField({ name: "isDoubles", type: "boolean" }),
        defineField({ name: "winner", type: "number" }),
      ],
    }),
    defineField({ name: "player1", title: "Zawodnik 1", type: "reference", to: [{ type: "player" }], weak: true, options: { disableNew: true }, hidden: manualOnly }),
    defineField({ name: "player2", title: "Zawodnik 2", type: "reference", to: [{ type: "player" }], weak: true, options: { disableNew: true }, hidden: manualOnly }),
    defineField({ name: "startsAt", title: "Data i godzina meczu", type: "datetime", hidden: manualOnly }),
    defineField({ name: "tournament", title: "Turniej", type: "string", description: "np. Roland Garros", hidden: manualOnly }),
    defineField({ name: "round", title: "Runda", type: "string", description: "np. Półfinał", hidden: manualOnly }),
    defineField({ name: "result", title: "Wynik (opcjonalnie)", type: "string", description: "np. 6:4, 3:6, 7:6. Bez wyniku box pokazuje godzinę meczu.", hidden: manualOnly }),
    defineField({ name: "note", title: "Dopisek pod boxem (opcjonalnie)", type: "string" }),
  ],
  validation: (r) =>
    r.custom((v: { source?: string; apiMatch?: { matchId?: string }; player1?: unknown; player2?: unknown } | undefined) => {
      if (v?.source === "manual") return v.player1 && v.player2 ? true : "Wybierz obu zawodników.";
      return v?.apiMatch?.matchId ? true : "Wybierz mecz z listy.";
    }),
  preview: {
    select: { source: "source", a1: "apiMatch.player1", a2: "apiMatch.player2", t: "apiMatch.tournament", r: "apiMatch.round", m1: "player1.name", m2: "player2.name", mt: "tournament", mr: "round" },
    prepare: ({ source, a1, a2, t, r, m1, m2, mt, mr }) => {
      const manual = source === "manual";
      const title = manual ? `${m1 ?? "?"} – ${m2 ?? "?"}` : a1 ? `${a1} – ${a2}` : "Mecz: wybierz z listy";
      return { title, subtitle: ["Box meczu", ...(manual ? [mt, mr] : [t, r])].filter(Boolean).join(" · ") };
    },
  },
});

/** Table pasted from a web page, Excel or Google Sheets. */
export const tableBlock = defineArrayMember({
  type: "object",
  name: "table",
  title: "Tabela",
  icon: icon(Table2),
  components: { input: TableInput },
  fields: [
    defineField({ name: "title", title: "Tytuł nad tabelą (opcjonalnie)", type: "string" }),
    defineField({
      name: "rows",
      title: "Dane tabeli",
      type: "text",
      rows: 8,
      description: "Wklej tabelę skopiowaną ze strony, Excela lub Arkuszy Google albo wpisz: jeden wiersz w linii, kolumny oddzielone znakiem | (np. Zawodnik | Sezon | Wygrane).",
      validation: (r) => r.required(),
    }),
    defineField({ name: "header", title: "Pierwszy wiersz to nagłówek", type: "boolean", initialValue: true }),
    defineField({ name: "note", title: "Podpis pod tabelą (opcjonalnie)", type: "string", description: "np. Wszystkie godziny według czasu polskiego." }),
  ],
  preview: {
    select: { title: "title", rows: "rows" },
    prepare: ({ title, rows }) => {
      const t = parseTable(rows);
      return { title: title || "Tabela", subtitle: t.length ? `${t.length} × ${t[0].length}` : "pusta" };
    },
  },
});

/** The homepage "Na żywo" card linking to /wyniki-live. */
export const liveCtaBlock = defineArrayMember({
  type: "object",
  name: "liveCta",
  title: "Przycisk: Wyniki na żywo",
  icon: icon(RadioTower),
  fields: [defineField({ name: "label", title: "Tekst przycisku", type: "string", initialValue: "Wyniki meczów i plan dnia" })],
  preview: { select: { label: "label" }, prepare: ({ label }) => ({ title: "Przycisk: Na żywo", subtitle: label || "Wyniki meczów i plan dnia" }) },
});
