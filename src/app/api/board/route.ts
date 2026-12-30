import { NextResponse } from "next/server";
import { getDbSnapshot } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = getDbSnapshot();
  const entries = [...db.twinEntries].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  // Build ordered list of matched pairs (by match time)
  const seenPairCodes = new Set<string>();
  const matchedPairs: Array<{
    position: number;
    twinCode: string;
    matchedAt: string | null;
    twins: Array<{
      fullName: string;
      email: string;
      contactHandle: string | null;
    }>;
  }> = [];

  const matchedEntries = entries
    .filter((e) => e.status === "matched")
    .sort(
      (a, b) =>
        new Date(a.matchedAt ?? a.createdAt).getTime() -
        new Date(b.matchedAt ?? b.createdAt).getTime()
    );

  for (const entry of matchedEntries) {
    if (seenPairCodes.has(entry.twinCode)) continue;
    const partner = entries.find((e) => e.id === entry.matchedWithId);
    if (!partner) continue;
    seenPairCodes.add(entry.twinCode);
    matchedPairs.push({
      position: matchedPairs.length + 1,
      twinCode: entry.twinCode,
      matchedAt: entry.matchedAt,
      twins: [
        {
          fullName: entry.fullName,
          email: entry.email,
          contactHandle: entry.contactHandle,
        },
        {
          fullName: partner.fullName,
          email: partner.email,
          contactHandle: partner.contactHandle,
        },
      ],
    });
  }

  // Everyone else in order of joining
  const waitingList = entries
    .filter((e) => e.status === "waiting")
    .map((e, idx) => ({
      position: idx + 1,
      fullName: e.fullName,
      email: e.email,
      twinCode: e.twinCode,
      createdAt: e.createdAt,
    }));

  // Combined overall position table (1, 2, 3...)
  const allStudents = entries.map((e, idx) => ({
    position: idx + 1,
    fullName: e.fullName,
    email: e.email,
    twinCode: e.twinCode,
    status: e.status,
    createdAt: e.createdAt,
  }));

  return NextResponse.json({
    matchedPairs,
    waitingList,
    allStudents,
  });
}
