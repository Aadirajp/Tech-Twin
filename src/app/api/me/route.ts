import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ensureSchema, getSql, type StudentRow, type TwinEntryRow } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ authenticated: false, student: null, entry: null, partner: null });
    }

    await ensureSchema();
    const sql = getSql();

    const students = (await sql`
      SELECT id, email, full_name, contact_handle, created_at, updated_at
      FROM students
      WHERE email = ${session.email}
      LIMIT 1
    `) as StudentRow[];

    const student = students[0] ?? null;
    if (!student) {
      return NextResponse.json({ authenticated: false, student: null, entry: null, partner: null });
    }

    const entries = (await sql`
      SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
      FROM twin_entries
      WHERE email = ${session.email}
      LIMIT 1
    `) as TwinEntryRow[];

    const entry = entries[0] ?? null;
    let partner: TwinEntryRow | null = null;

    if (entry && entry.status === "matched" && entry.matched_with_id) {
      const partners = (await sql`
        SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
        FROM twin_entries
        WHERE id = ${entry.matched_with_id}
        LIMIT 1
      `) as TwinEntryRow[];
      partner = partners[0] ?? null;
    }

    return NextResponse.json({
      authenticated: true,
      student: {
        email: student.email,
        fullName: student.full_name,
        contactHandle: student.contact_handle,
      },
      entry: entry
        ? {
            prefix: entry.prefix,
            number: entry.number,
            twinCode: entry.twin_code,
            status: entry.status,
            createdAt: entry.created_at,
            matchedAt: entry.matched_at,
          }
        : null,
      partner: partner
        ? {
            fullName: partner.full_name,
            email: partner.email,
            contactHandle: partner.contact_handle,
          }
        : null,
    });
  } catch (err) {
    console.error("/api/me error:", err);
    return NextResponse.json({ authenticated: false, student: null, entry: null, partner: null });
  }
}
