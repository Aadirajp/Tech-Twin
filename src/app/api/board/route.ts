import { NextResponse } from "next/server";
import { ensureSchema, getSql, type TwinEntryRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureSchema();
    const sql = getSql();

    const entries = (await sql`
      SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
      FROM twin_entries
      ORDER BY created_at ASC
    `) as TwinEntryRow[];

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
          new Date(a.matched_at ?? a.created_at).getTime() -
          new Date(b.matched_at ?? b.created_at).getTime()
      );

    for (const entry of matchedEntries) {
      if (seenPairCodes.has(entry.twin_code)) continue;
      const partner = entries.find((e) => e.id === entry.matched_with_id);
      if (!partner) continue;
      seenPairCodes.add(entry.twin_code);
      matchedPairs.push({
        position: matchedPairs.length + 1,
        twinCode: entry.twin_code,
        matchedAt: entry.matched_at,
        twins: [
          {
            fullName: entry.full_name,
            email: entry.email,
            contactHandle: entry.contact_handle,
          },
          {
            fullName: partner.full_name,
            email: partner.email,
            contactHandle: partner.contact_handle,
          },
        ],
      });
    }

    const waitingList = entries
      .filter((e) => e.status === "waiting")
      .map((e, idx) => ({
        position: idx + 1,
        fullName: e.full_name,
        email: e.email,
        twinCode: e.twin_code,
        createdAt: e.created_at,
      }));

    const allStudents = entries.map((e, idx) => ({
      position: idx + 1,
      fullName: e.full_name,
      email: e.email,
      twinCode: e.twin_code,
      status: e.status,
      createdAt: e.created_at,
    }));

    return NextResponse.json({
      matchedPairs,
      waitingList,
      allStudents,
    });
  } catch (err) {
    console.error("/api/board error:", err);
    return NextResponse.json({
      matchedPairs: [],
      waitingList: [],
      allStudents: [],
    });
  }
}
