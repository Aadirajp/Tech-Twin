import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getDbSnapshot } from "@/lib/store";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ authenticated: false, student: null, entry: null, partner: null });
  }

  const db = getDbSnapshot();
  const student = db.students.find((s) => s.email === session.email) ?? null;
  if (!student) {
    return NextResponse.json({ authenticated: false, student: null, entry: null, partner: null });
  }

  const entry = db.twinEntries.find((e) => e.email === session.email) ?? null;
  const partner =
    entry && entry.status === "matched" && entry.matchedWithId
      ? db.twinEntries.find((e) => e.id === entry.matchedWithId) ?? null
      : null;

  return NextResponse.json({
    authenticated: true,
    student: {
      email: student.email,
      fullName: student.fullName,
      contactHandle: student.contactHandle,
    },
    entry: entry
      ? {
          prefix: entry.prefix,
          number: entry.number,
          twinCode: entry.twinCode,
          status: entry.status,
          createdAt: entry.createdAt,
          matchedAt: entry.matchedAt,
        }
      : null,
    partner: partner
      ? {
          fullName: partner.fullName,
          email: partner.email,
          contactHandle: partner.contactHandle,
        }
      : null,
  });
}
