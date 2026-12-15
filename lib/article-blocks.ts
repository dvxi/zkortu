import { countryFromCode } from "./countries";
import type { LiveMatch, MatchSet, MatchStatus, Tour } from "./types";

/** Snapshot of an API match stored in the article when the editor picks it. */
export interface MatchSnapshot {
  matchId?: string;
  date?: string;
  time?: string;
  tournament?: string;
  round?: string;
  tour?: string;
  isDoubles?: boolean;
  player1?: string;
  player1Key?: string;
  player1Country?: string;
  player2?: string;
  player2Key?: string;
  player2Country?: string;
  status?: string;
  statusLabel?: string;
  /** "6:4, 3:6, 7:6(5)" */
  sets?: string;
  winner?: number;
}

export interface MatchPlayerRef {
  name?: string;
  slug?: string;
  countryCode?: string | null;
  apiPlayerKey?: string;
}

export interface MatchBoxValue {
  _key: string;
  _type: "matchBox";
  source?: "api" | "manual";
  apiMatch?: MatchSnapshot;
  /** resolved player references (manual box) */
  p1?: MatchPlayerRef | null;
  p2?: MatchPlayerRef | null;
  startsAt?: string;
  tournament?: string;
  round?: string;
  result?: string;
  note?: string;
}

export function formatSets(sets: MatchSet[]): string {
  return sets.map((s) => `${s.p1}:${s.p2}${s.tb && s.tb[0] !== null && s.tb[1] !== null ? `(${Math.min(s.tb[0] ?? 0, s.tb[1] ?? 0)})` : ""}`).join(", ");
}

/** "6:4, 3:6, 7:6(5)" (also "6-4 3-6") → sets; tiebreak points are dropped. */
export function parseSets(text: string | undefined): MatchSet[] {
  return Array.from((text ?? "").matchAll(/(\d{1,2})\s*[:\-–]\s*(\d{1,2})/g)).map((m) => ({ p1: Number(m[1]), p2: Number(m[2]) }));
}

function setsWinner(sets: MatchSet[]): 1 | 2 | null {
  const a = sets.filter((s) => s.p1 > s.p2).length;
  const b = sets.filter((s) => s.p2 > s.p1).length;
  return a === b ? null : a > b ? 1 : 2;
}

export function snapshotFromMatch(m: LiveMatch): MatchSnapshot {
  return {
    matchId: m.id,
    date: m.date,
    time: m.time,
    tournament: m.tournament,
    round: m.round,
    tour: m.tour,
    isDoubles: m.isDoubles,
    player1: m.player1.name,
    player1Key: m.player1.key,
    player1Country: m.player1.countryCode ?? "",
    player2: m.player2.name,
    player2Key: m.player2.key,
    player2Country: m.player2.countryCode ?? "",
    status: m.status,
    statusLabel: m.statusLabel,
    sets: formatSets(m.sets),
    winner: m.winner ?? 0,
  };
}

const player = (name: string | undefined, key: string | undefined, code: string | null | undefined) => {
  const c = countryFromCode(code ?? "");
  return { name: name?.trim() || "—", key: key ?? "", countryCode: c.code, flag: c.code ? c.flag : "" };
};

const warsaw = (iso: string, opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Warsaw", ...opts }).format(new Date(iso));

function baseMatch(id: string): LiveMatch {
  return {
    id, tournament: "", tournamentKey: "", eventType: "", tour: "Other", isDoubles: false, isQualifying: false, round: "", date: "", time: "",
    player1: player(undefined, undefined, null), player2: player(undefined, undefined, null), sets: [], currentGame: "", server: null,
    status: "upcoming", statusLabel: "", winner: null, stats: null, finalResult: "",
  };
}

export function matchFromSnapshot(s: MatchSnapshot, id = s.matchId ?? "match"): LiveMatch {
  const sets = parseSets(s.sets);
  const status = (["live", "upcoming", "finished", "cancelled"].includes(s.status ?? "") ? s.status : "upcoming") as MatchStatus;
  return {
    ...baseMatch(id),
    tournament: s.tournament ?? "",
    tour: (s.tour ?? "Other") as Tour,
    isDoubles: Boolean(s.isDoubles),
    round: s.round ?? "",
    date: s.date ?? "",
    time: s.time ?? "",
    player1: player(s.player1, s.player1Key, s.player1Country),
    player2: player(s.player2, s.player2Key, s.player2Country),
    sets,
    status,
    statusLabel: s.statusLabel ?? "",
    winner: s.winner === 1 || s.winner === 2 ? s.winner : status === "finished" ? setsWinner(sets) : null,
  };
}

export function matchFromManual(v: MatchBoxValue): LiveMatch {
  const sets = parseSets(v.result);
  const finished = sets.length > 0;
  return {
    ...baseMatch(v._key),
    tournament: v.tournament ?? "",
    round: v.round ?? "",
    date: v.startsAt ? warsaw(v.startsAt, { year: "numeric", month: "2-digit", day: "2-digit" }) : "",
    time: v.startsAt ? warsaw(v.startsAt, { hour: "2-digit", minute: "2-digit", hour12: false }) : "",
    player1: player(v.p1?.name, v.p1?.apiPlayerKey, v.p1?.countryCode),
    player2: player(v.p2?.name, v.p2?.apiPlayerKey, v.p2?.countryCode),
    sets,
    status: finished ? "finished" : "upcoming",
    statusLabel: finished ? "Zakończony" : "",
    winner: finished ? setsWinner(sets) : null,
  };
}
