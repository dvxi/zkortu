import { describe, expect, it } from "vitest";
import { matchTournamentInIndex, toMatch, type RawTournament } from "@/lib/api-tennis";
import { createTitleCategoryLookup, tournamentNamePl } from "@/lib/tournament-names";
import { portableTextPlain } from "@/sanity/components/CharCount";
import type { PortableTextBlock } from "@portabletext/react";
import type { Tournament } from "@/lib/types";
import { fixture } from "../helpers";

type RawMatch = Parameters<typeof toMatch>[0];
const index = fixture<{ result: RawTournament[] }>("tournaments-index.json").result;
const base: RawMatch = { event_key: 1, event_date: "2026-11-10", event_time: "18:00", event_status: "Finished", event_winner: "First Player" };

describe("names in live scores", () => {
  it("writes doubles pairs without a space after the slash", () => {
    const m = toMatch({ ...base, event_type_type: "Wta Doubles", event_first_player: "Gibson/ Inglis", event_second_player: "Chan H-/Kato" }, new Map());
    expect(m.player1.name).toBe("Gibson/Inglis");
    expect(m.player2.name).toBe("Chan H-/Kato");
  });

  it("shows tour finals as ATP/WTA Finals, not the feed's stale host city", () => {
    expect(toMatch({ ...base, event_type_type: "Wta Singles", tournament_name: "Finals - Riyadh" }, new Map()).tournament).toBe("WTA Finals");
    expect(toMatch({ ...base, event_type_type: "Atp Singles", tournament_name: "Finals - Turin" }, new Map()).tournament).toBe("ATP Finals");
    expect(toMatch({ ...base, event_type_type: "Atp Singles", tournament_name: "Basel" }, new Map()).tournament).toBe("Bazylea");
  });
});

describe("calendar ↔ API matching for tour finals", () => {
  it("matches WTA Finals in Indian Wells to the finals entry, not the Indian Wells WTA 1000", () => {
    const keys = matchTournamentInIndex({ name: "WTA Finals Indian Wells", location: "Indian Wells", category: "WTA Finals", surface: "Hard" }, index).map((r) => r.key);
    expect(keys[0]).toBe("3195");
    expect(keys).not.toContain("1898");
  });

  it("keeps Next Gen Finals apart from the ATP Finals", () => {
    expect(matchTournamentInIndex({ name: "Nitto ATP Finals", location: "Turyn", category: "ATP Finals", surface: "Indoor Hard" }, index)[0]?.key).toBe("2794");
    expect(matchTournamentInIndex({ name: "Next Gen ATP Finals", location: "Jeddah", category: "ATP Finals", surface: "Indoor Hard" }, index)[0]?.key).toBe("2793");
  });

  it("still matches a translated calendar location", () => {
    const keys = matchTournamentInIndex({ name: "Swiss Indoors", location: tournamentNamePl("Basel"), category: "ATP 500", surface: "Indoor Hard" }, index).map((r) => r.name);
    expect(keys[0]).toMatch(/Basel/);
  });
});

describe("title categories", () => {
  const calendar: Pick<Tournament, "location" | "category" | "apiTournamentKey">[] = [
    { location: "Wuhan", category: "WTA 1000", apiTournamentKey: "1600" },
    { location: tournamentNamePl("Vienna"), category: "ATP 500", apiTournamentKey: "1684" },
    { location: "Paryż", category: "ATP 1000", apiTournamentKey: "1725" },
    { location: "Paris", category: "Grand Slam", apiTournamentKey: "2155,2156" },
    { location: "Beijing", category: "ATP 500", apiTournamentKey: "1" },
    { location: "Beijing", category: "WTA 1000", apiTournamentKey: "2" },
    { location: "Indian Wells", category: "WTA Finals", apiTournamentKey: "3195" },
    { location: "Washington Dc", category: "WTA 500", apiTournamentKey: "3" },
  ];
  const wta = createTitleCategoryLookup(calendar, "WTA");
  const atp = createTitleCategoryLookup(calendar, "ATP");

  it("resolves by city within the player's tour", () => {
    expect(wta({ name: "Wuhan" })).toBe("WTA 1000");
    expect(atp({ name: "Vienna" })).toBe("ATP 500");
    expect(atp({ name: "Beijing" })).toBe("ATP 500");
    expect(wta({ name: "Beijing" })).toBe("WTA 1000");
    expect(wta({ name: "Washington" })).toBe("WTA 500");
  });

  it("knows slams, finals and Canada, and prefers the API key when present", () => {
    expect(atp({ name: "Paris" })).toBe("ATP 1000");
    expect(atp({ name: "French Open" })).toBe("Grand Slam");
    expect(wta({ name: "Finals - Riyadh" })).toBe("WTA Finals");
    expect(atp({ name: "Montreal" })).toBe("ATP 1000");
    expect(wta({ name: "Something", tournamentKey: "1600" })).toBe("WTA 1000");
    expect(wta({ name: "Hua Hin" })).toBeNull();
  });
});

describe("Studio character counter", () => {
  it("counts the text of blocks only", () => {
    const blocks = [
      { _type: "block", children: [{ text: "Iga " }, { text: "Świątek" }] },
      { _type: "image" },
      { _type: "block", children: [{ text: "wygrała." }] },
    ] as unknown as PortableTextBlock[];
    expect(portableTextPlain(blocks)).toBe("Iga Świątek wygrała.");
  });
});
