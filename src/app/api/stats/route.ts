import { NextResponse } from "next/server";
import { getDbSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDbSnapshot();
  const matchedEntries = db.twinEntries.filter((e) => e.status === "matched").length;
  const waitingCount = db.twinEntries.filter((e) => e.status === "waiting").length;

  return NextResponse.json({
    totalEntries: db.twinEntries.length,
    matchedPairs: Math.floor(matchedEntries / 2),
    waitingCount,
  });
}
