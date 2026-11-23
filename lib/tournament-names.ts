import { normalizeName } from "./countries";
import type { PlayerTitle, Tournament, TournamentCategory } from "./types";

/**
 * Polish display names for tournaments from API-Tennis, which uses English
 * city names ("Rome", "Paris") and English event names ("French Open").
 * Display only: never use the result to match tournaments against the API.
 */

/** Whole event names. */
const EVENTS: Record<string, string> = {
  "french open": "Roland Garros",
  "roland garros": "Roland Garros",
  "olympic games": "Igrzyska olimpijskie",
  "olympics": "Igrzyska olimpijskie",
  "davis cup": "Puchar Davisa",
  "billie jean king cup": "Billie Jean King Cup",
};

/** English city names → Polish exonyms (only cities that have one). */
const CITIES: Record<string, string> = {
  "Rome": "Rzym",
  "Paris": "Paryż",
  "London": "Londyn",
  "Madrid": "Madryt",
  "Vienna": "Wiedeń",
  "Basel": "Bazylea",
  "Geneva": "Genewa",
  "Antwerp": "Antwerpia",
  "Stockholm": "Sztokholm",
  "Turin": "Turyn",
  "Beijing": "Pekin",
  "Shanghai": "Szanghaj",
  "Tokyo": "Tokio",
  "Seoul": "Seul",
  "Munich": "Monachium",
  "Brussels": "Bruksela",
  "Lisbon": "Lizbona",
  "Athens": "Ateny",
  "Cologne": "Kolonia",
  "Prague": "Praga",
  "Warsaw": "Warszawa",
  "Budapest": "Budapeszt",
  "Bucharest": "Bukareszt",
  "Belgrade": "Belgrad",
  "Zagreb": "Zagrzeb",
  "Milan": "Mediolan",
  "Florence": "Florencja",
  "Naples": "Neapol",
  "Seville": "Sewilla",
  "Marseille": "Marsylia",
  "Nice": "Nicea",
  "Mallorca": "Majorka",
  "Marrakech": "Marrakesz",
  "Cairo": "Kair",
  "Hong Kong": "Hongkong",
  "Guangzhou": "Kanton",
  "Nanjing": "Nankin",
  "Tianjin": "Tiencin",
  "Ostrava": "Ostrawa",
  "Mexico City": "Meksyk",
  "Moscow": "Moskwa",
  "St. Petersburg": "Sankt Petersburg",
  "Saint Petersburg": "Sankt Petersburg",
  "Washington": "Waszyngton",
  "New York": "Nowy Jork",
  "Dubai": "Dubaj",
  "Riyadh": "Rijad",
  "Strasbourg": "Strasburg",
  "Copenhagen": "Kopenhaga",
  "Gothenburg": "Göteborg",
  "Bastad": "Båstad",
  "Kitzbuhel": "Kitzbühel",
  "Gstaad": "Gstaad",
  "Barcelona": "Barcelona",
  "Valencia": "Walencja",
  "Bordeaux": "Bordeaux",
  "Lyon": "Lyon",
  "Rio de Janeiro": "Rio de Janeiro",
  "Sao Paulo": "São Paulo",
  "Bogota": "Bogota",
  "Santiago": "Santiago",
  "Buenos Aires": "Buenos Aires",
  "Kyiv": "Kijów",
  "Vilnius": "Wilno",
  "Riga": "Ryga",
  "Bratislava": "Bratysława",
  "Sofia": "Sofia",
  "Linz": "Linz",
  "Luxembourg": "Luksemburg",
  "Monterrey": "Monterrey",
  "Wroclaw": "Wrocław",
  "Gdynia": "Gdynia",
  "Szczecin": "Szczecin",
  "Poznan": "Poznań",
  "Krakow": "Kraków",
  "Lodz": "Łódź",
};

/** Polish exonym → English city name, for matching translated locations against the API. */
export const CITY_EN: Record<string, string> = Object.fromEntries(
  Object.entries(CITIES).filter(([en, pl]) => en !== pl).map(([en, pl]) => [pl, en]),
);

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// longest first so "Mexico City" wins over a shorter overlapping name
const CITY_PATTERN = new RegExp(`\\b(${Object.keys(CITIES).sort((a, b) => b.length - a.length).map(escape).join("|")})\\b`, "g");

/** "Rome" → "Rzym", "Finals - Turin" → "Finals - Turyn", "French Open" → "Roland Garros". */
export function tournamentNamePl(name: string): string {
  // fixtures sometimes prefix the tour ("ATP Indian Wells"); keep it for "ATP Finals"
  const trimmed = name.trim().replace(/^(ATP|WTA)\s+(?!finals?\b)/i, "");
  const event = EVENTS[trimmed.toLowerCase()];
  if (event) return event;
  return trimmed.replace(CITY_PATTERN, (city) => CITIES[city] ?? city);
}

/**
 * Titles that count as main-tour titles: Grand Slams, ATP/WTA 250-1000, tour finals.
 * API-Tennis marks lower levels in the name ("Montreux (Challenger)", "W60 Prague (ITF)",
 * "M25 …"); the Olympics and the Next Gen Finals are not ATP/WTA titles either.
 */
export function isMainTourTitle(name: string): boolean {
  return !/\((itf|challenger)\)|^\s*[wm]\d{2,3}\b|\bitf\b|challenger|\b125\b|olympic|next\s*gen/i.test(name);
}

// ─── Title categories (profile title list) ──────────────────────────────────

const SLAMS = /australian open|french open|roland garros|wimbledon|us open/i;

/** Rotating events the current-season calendar cannot resolve (Canada alternates cities). */
const ROTATING: Record<string, Partial<Record<"ATP" | "WTA", TournamentCategory>>> = {
  montreal: { ATP: "ATP 1000", WTA: "WTA 1000" },
  toronto: { ATP: "ATP 1000", WTA: "WTA 1000" },
};

const cityKey = (name: string) => normalizeName(tournamentNamePl(name.replace(/\(.*?\)/g, " ").replace(/\s+\d$/, ""))).replace(/'/g, "");

/**
 * Category of a won title, e.g. Wuhan → "WTA 1000", Vienna → "ATP 500". Uses the current
 * season calendar (by API key when known, otherwise by city within the player's tour), so
 * historical titles get today's tier; returns null when the event is not in the calendar.
 */
export function createTitleCategoryLookup(tournaments: Pick<Tournament, "location" | "category" | "apiTournamentKey">[], tour: "ATP" | "WTA") {
  const byKey = new Map<string, TournamentCategory>();
  const byCity = new Map<string, TournamentCategory>();
  for (const t of tournaments) {
    for (const k of (t.apiTournamentKey ?? "").split(/[,\s]+/).filter(Boolean)) byKey.set(k, t.category);
    if (!t.category.startsWith(tour) || t.category.endsWith("Finals")) continue;
    const key = cityKey(t.location);
    if (key && !byCity.has(key)) byCity.set(key, t.category);
  }
  return (title: Pick<PlayerTitle, "name" | "tournamentKey">): TournamentCategory | null => {
    if (/\bfinals\b/i.test(title.name)) return `${tour} Finals`;
    if (SLAMS.test(title.name)) return "Grand Slam";
    const fromKey = title.tournamentKey ? byKey.get(title.tournamentKey) : undefined;
    if (fromKey) return fromKey;
    const key = cityKey(title.name);
    if (!key) return null;
    const exact = byCity.get(key) ?? ROTATING[key]?.[tour];
    if (exact) return exact;
    // "Waszyngton" ↔ calendar "Waszyngton Dc"
    for (const [city, category] of byCity) if (city.startsWith(`${key} `) || key.startsWith(`${city} `)) return category;
    return null;
  };
}
