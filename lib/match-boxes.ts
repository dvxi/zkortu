import type { PortableTextBlock } from "@portabletext/react";
import { fetchMatchesForDay } from "./api-tennis";
import type { MatchBoxValue } from "./article-blocks";
import { addDaysIso, todayIso } from "./format";
import { getLiveScores } from "./live-scores";
import type { LiveMatch } from "./types";

/**
 * Fresh data for the API match boxes of an article, keyed by block _key.
 * Recent matches (±1 day) come from the shared 20 s live cache; ATP/WTA matches fall back
 * to the day's fixtures (2 min cache, 12 h for older days: results no longer change).
 * Anything not found keeps the snapshot saved in the article.
 */
export async function resolveMatchBoxes(content: PortableTextBlock[] | null | undefined): Promise<Record<string, LiveMatch | null>> {
  const boxes = (content ?? []).filter(
    (b): b is PortableTextBlock & MatchBoxValue => b._type === "matchBox" && (b as MatchBoxValue).source !== "manual" && Boolean((b as MatchBoxValue).apiMatch?.matchId),
  );
  if (boxes.length === 0) return {};
  const today = todayIso();
  const yesterday = addDaysIso(today, -1);
  let feed: Promise<LiveMatch[]> | null = null;
  const liveFeed = () => (feed ??= getLiveScores("all").then((r) => r.matches).catch(() => []));
  const out: Record<string, LiveMatch | null> = {};
  await Promise.all(
    boxes.map(async (b) => {
      const s = b.apiMatch!;
      try {
        if (s.date && s.date >= yesterday && s.date <= addDaysIso(today, 1)) {
          const hit = (await liveFeed()).find((m) => m.id === s.matchId);
          if (hit) return void (out[b._key] = hit);
        }
        if (s.date && (s.tour === "ATP" || s.tour === "WTA")) {
          const day = await fetchMatchesForDay(s.date, "tour", { revalidate: s.date < yesterday ? 43200 : 120, tags: ["fixtures"] });
          out[b._key] = day.find((m) => m.id === s.matchId) ?? null;
        }
      } catch {
        out[b._key] = null;
      }
    }),
  );
  return out;
}
