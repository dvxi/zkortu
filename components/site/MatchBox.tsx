import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { matchFromManual, matchFromSnapshot, type MatchBoxValue } from "@/lib/article-blocks";
import { formatDate } from "@/lib/format";
import type { PlayerProfileLink } from "@/lib/sanity";
import type { LiveMatch, MatchStats } from "@/lib/types";
import { todayIso } from "@/lib/format";
import { TourBadge } from "./Badges";
import { MatchRow } from "./MatchRow";

const KEY_STATS: Array<{ key: keyof MatchStats; label: string; pct?: boolean }> = [
  { key: "aces", label: "Asy" },
  { key: "doubleFaults", label: "Podwójne błędy" },
  { key: "firstServePct", label: "1. serwis", pct: true },
  { key: "breakPoints", label: "Break pointy" },
];

/**
 * Match box inside an article. API matches use fresh data from the server when available
 * (`live`), otherwise the snapshot saved when the editor picked the match; manual boxes
 * are built from two player profiles, a date and an optional result.
 */
export function MatchBox({ value, live, profiles }: { value: MatchBoxValue; live?: LiveMatch | null; profiles?: Record<string, PlayerProfileLink> }) {
  const manual = value.source === "manual";
  const match = manual ? matchFromManual(value) : live ?? (value.apiMatch?.matchId ? matchFromSnapshot(value.apiMatch) : null);
  if (!match) return null;
  // manual boxes link the chosen profiles even without an API key
  const links: Record<string, PlayerProfileLink> = { ...profiles };
  if (manual) {
    for (const p of [value.p1, value.p2]) if (p?.slug && p.apiPlayerKey) links[p.apiPlayerKey] = { slug: p.slug, name: p.name ?? "" };
  }
  const day = match.date ? formatDate(match.date, { weekday: "long", day: "numeric", month: "long" }) : "";
  const when = day ? `${day.charAt(0).toUpperCase()}${day.slice(1)}${match.time && match.status === "upcoming" ? `, ${match.time}` : ""}` : "";
  const stats = KEY_STATS.filter((s) => match.stats?.[s.key]);
  const isToday = match.date === todayIso();
  return (
    <aside className="article-widget not-prose overflow-hidden rounded-2xl border border-border bg-card" aria-label={`Mecz: ${match.player1.name} – ${match.player2.name}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground">
        {match.tour !== "Other" && <TourBadge tour={match.tour} />}
        <span className="font-semibold text-ink">{[match.tournament, match.round].filter(Boolean).join(" · ") || "Mecz"}</span>
        {when && <span>{when}</span>}
      </div>
      <div className="px-4 py-3.5">
        <MatchRow match={match} showTournament={false} profiles={links} />
        <p className="mt-2 text-[11px] font-semibold text-muted-foreground">
          {match.status === "live" ? <span className="text-live">{match.statusLabel || "Na żywo"}</span> : match.status === "finished" ? match.statusLabel || "Zakończony" : match.status === "cancelled" ? "Odwołany" : match.time ? `Start ${match.time}` : "Nadchodzący"}
        </p>
      </div>
      {stats.length > 0 && match.stats && (
        <dl className="grid grid-cols-2 gap-px border-t border-border bg-border sm:grid-cols-4">
          {stats.map((s) => {
            const v = match.stats![s.key] as [number | string, number | string];
            return (
              <div key={s.key} className="bg-card px-3 py-2 text-center">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{s.label}</dt>
                <dd className="tabular mt-0.5 text-sm font-bold text-ink">{v[0]}{s.pct ? "%" : ""} – {v[1]}{s.pct ? "%" : ""}</dd>
              </div>
            );
          })}
        </dl>
      )}
      {(value.note || (!manual && isToday)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs">
          {value.note ? <span className="text-muted-foreground">{value.note}</span> : <span />}
          {!manual && isToday && (
            <Link href={`/wyniki-live?match=${encodeURIComponent(match.id)}`} className="inline-flex items-center gap-1 font-semibold text-brand-strong hover:opacity-70">
              Wynik na żywo <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}
    </aside>
  );
}
