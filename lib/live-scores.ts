import { unstable_cache } from "next/cache";
import { fetchLiveScores, isMainTour, type LiveScope } from "./api-tennis";
import type { LiveMatch } from "./types";

/** One upstream get_livescore call per window, shared by every visitor and instance. */
export const LIVE_WINDOW_MS = 20_000;

/**
 * The cache key is the 20-second window, so a new window is always a miss and fetches
 * fresh scores: at most ~4,300 upstream calls a day however many tabs poll, and scores
 * are never older than one window (plain revalidate would serve stale data to the first
 * visitor after a quiet period). The whole feed is cached once; "tour" is filtered from it.
 * Errors are not cached, so a failed window is retried on the next request.
 */
const cachedFeed = unstable_cache(
  // the window number only keys the cache entry
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async (_window: number) => ({ updatedAt: new Date().toISOString(), matches: await fetchLiveScores("all", "no-store") }),
  ["live-feed"],
  { revalidate: 60, tags: ["live"] },
);

type Feed = Awaited<ReturnType<typeof cachedFeed>>;

// Requests arriving together at the start of a window share one fetch instead of each
// missing the cache (per server instance; separate instances can still overlap).
let inflight: { window: number; feed: Promise<Feed> } | null = null;

function feedFor(window: number): Promise<Feed> {
  if (inflight?.window === window) return inflight.feed;
  const feed = cachedFeed(window);
  inflight = { window, feed };
  feed.catch(() => {
    if (inflight?.feed === feed) inflight = null;
  });
  return feed;
}

export async function getLiveScores(scope: LiveScope = "tour"): Promise<{ matches: LiveMatch[]; updatedAt: string }> {
  const { updatedAt, matches } = await feedFor(Math.floor(Date.now() / LIVE_WINDOW_MS));
  return { updatedAt, matches: scope === "tour" ? matches.filter(isMainTour) : matches };
}
