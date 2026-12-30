import { NextResponse } from "next/server";
import { ensureSchema, getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const sql = getSql();

    const rows = (await sql`
      SELECT
        COUNT(*)::int AS total_entries,
        COUNT(*) FILTER (WHERE status = 'matched')::int AS matched_entries,
        COUNT(*) FILTER (WHERE status = 'waiting')::int AS waiting_count
      FROM twin_entries
    `) as Array<{
      total_entries: number;
      matched_entries: number;
      waiting_count: number;
    }>;

    const r = rows[0] ?? { total_entries: 0, matched_entries: 0, waiting_count: 0 };

    return NextResponse.json({
      totalEntries: r.total_entries,
      matchedPairs: Math.floor(r.matched_entries / 2),
      waitingCount: r.waiting_count,
    });
  } catch (err) {
    console.error("/api/stats error:", err);
    return NextResponse.json({
      totalEntries: 0,
      matchedPairs: 0,
      waitingCount: 0,
    });
  }
}
