import { NextResponse } from "next/server";
import { ApiTennisError, describeApiError } from "@/lib/api-tennis";
import { getLiveScores } from "@/lib/live-scores";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const scope = searchParams.get("scope") === "all" ? "all" : "tour";
  try {
    const { matches, updatedAt } = await getLiveScores(scope);
    // the server cache bounds API usage; a short CDN cache also collapses identical polls
    return NextResponse.json(
      { matches, count: matches.length, updatedAt },
      { headers: { "Cache-Control": "public, s-maxage=5, stale-while-revalidate=10" } },
    );
  } catch (err) {
    console.error("[livescores]", err);
    const code = err instanceof ApiTennisError ? err.code : "unknown";
    return NextResponse.json({ matches: [], error: describeApiError(err), code }, { status: 503 });
  }
}
