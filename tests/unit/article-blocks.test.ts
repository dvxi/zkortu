import { describe, expect, it } from "vitest";
import { formatSets, matchFromManual, matchFromSnapshot, parseSets, snapshotFromMatch } from "@/lib/article-blocks";
import { parseTable } from "@/lib/table";
import { toMatch } from "@/lib/api-tennis";
import { fixture } from "../helpers";

type RawMatch = Parameters<typeof toMatch>[0];

describe("article tables", () => {
  it("splits tab-separated rows pasted from a web page or a spreadsheet", () => {
    expect(parseTable("Player\tYears (Wins)\nMarat Safin\t2000 (73)\nAndy Roddick\t2003 (72), 2004 (74)\n")).toEqual([
      ["Player", "Years (Wins)"],
      ["Marat Safin", "2000 (73)"],
      ["Andy Roddick", "2003 (72), 2004 (74)"],
    ]);
  });

  it("accepts | and markdown tables, pads short rows, ignores commas", () => {
    expect(parseTable("| Data | Etap | Godzina |\n|---|---|---|\n| 9 grudnia | Faza grupowa | 14:00 i 19:30 |\n| 13 grudnia | Finał |")).toEqual([
      ["Data", "Etap", "Godzina"],
      ["9 grudnia", "Faza grupowa", "14:00 i 19:30"],
      ["13 grudnia", "Finał", ""],
    ]);
    expect(parseTable("Zawodnik; Wygrane\nSinner; 73")).toEqual([["Zawodnik", "Wygrane"], ["Sinner", "73"]]);
    expect(parseTable("")).toEqual([]);
  });
});

describe("match box data", () => {
  it("round-trips an API match through the stored snapshot", () => {
    const raw = fixture<{ result: RawMatch[] }>("livescore.json").result.find((m) => m.event_status === "Finished")!;
    const m = toMatch(raw, new Map());
    const back = matchFromSnapshot(snapshotFromMatch(m));
    expect(back.id).toBe(m.id);
    expect(back.player1.name).toBe(m.player1.name);
    expect(back.sets.map((s) => [s.p1, s.p2])).toEqual(m.sets.map((s) => [s.p1, s.p2]));
    expect(back.winner).toBe(m.winner);
    expect(back.status).toBe("finished");
  });

  it("parses typed results and writes tiebreaks the usual way", () => {
    expect(parseSets("6:4, 3:6, 7:6(5)")).toEqual([{ p1: 6, p2: 4 }, { p1: 3, p2: 6 }, { p1: 7, p2: 6 }]);
    expect(formatSets([{ p1: 7, p2: 6, tb: [7, 5] }, { p1: 6, p2: 2 }])).toBe("7:6(5), 6:2");
  });

  it("builds a manual box: upcoming with a time, finished with a winner", () => {
    const base = { _key: "k", _type: "matchBox" as const, source: "manual" as const, p1: { name: "Iga Świątek", countryCode: "PL", apiPlayerKey: "1910" }, p2: { name: "Aryna Sabalenka", countryCode: null } };
    const upcoming = matchFromManual({ ...base, startsAt: "2026-12-20T13:30:00Z" });
    expect(upcoming).toMatchObject({ status: "upcoming", date: "2026-12-20", time: "14:30", winner: null });
    expect(upcoming.player1.flag).toBe("🇵🇱");
    expect(matchFromManual({ ...base, result: "6:4, 3:6, 7:5" })).toMatchObject({ status: "finished", winner: 1 });
  });
});
