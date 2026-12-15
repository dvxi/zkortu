import { NextResponse } from "next/server";
import { ApiTennisError, describeApiError } from "@/lib/api-tennis";
import { getMatchesForDay } from "@/lib/live-scores";
import { todayIso } from "@/lib/format";

export const dynamic = "force-dynamic";

/** GET /api/matches?date=YYYY-MM-DD&scope=tour|all — scheduled and finished matches for a day. */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const date = searchParams.get("date") ?? todayIso();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ matches: [], error: "Nieprawidłowa data" }, { status: 400 });
  }
  const scope = searchParams.get("scope") === "all" ? "all" : "tour";
  try {
    const matches = await getMatchesForDay(date, scope);
    return NextResponse.json(
      { date, matches, count: matches.length, updatedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } },
    );
  } catch (err) {
    console.error(`[matches:${date}]`, err);
    const code = err instanceof ApiTennisError ? err.code : "unknown";
    return NextResponse.json({ date, matches: [], error: describeApiError(err), code }, { status: 503 });
  }
}
