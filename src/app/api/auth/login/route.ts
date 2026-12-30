import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  normalizeContactHandle,
  validateAdypuEmail,
  validateFullName,
} from "@/lib/validation";
import { ensureSchema, getSql, type StudentRow, type TwinEntryRow } from "@/lib/db";
import { isSmtpConfigured } from "@/lib/mailer";
import { setSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  try {
    if (isSmtpConfigured()) {
      return NextResponse.json(
        { error: "Please verify your email with the 6-digit OTP code." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as {
      email?: string;
      fullName?: string;
      contactHandle?: string;
    };

    const emailCheck = validateAdypuEmail(body.email ?? "");
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const nameCheck = validateFullName(body.fullName ?? "");
    if (!nameCheck.ok) {
      return NextResponse.json({ error: nameCheck.error }, { status: 400 });
    }

    const contactHandle = normalizeContactHandle(body.contactHandle);

    await ensureSchema();
    const sql = getSql();
    const id = crypto.randomUUID();

    const students = (await sql`
      INSERT INTO students (id, email, full_name, contact_handle)
      VALUES (${id}, ${emailCheck.email}, ${nameCheck.fullName}, ${contactHandle})
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        contact_handle = COALESCE(EXCLUDED.contact_handle, students.contact_handle),
        updated_at = now()
      RETURNING id, email, full_name, contact_handle, created_at, updated_at
    `) as StudentRow[];

    const student = students[0];

    await sql`
      UPDATE twin_entries
      SET full_name = ${student.full_name},
          contact_handle = ${student.contact_handle}
      WHERE email = ${student.email}
    `;

    const entries = (await sql`
      SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
      FROM twin_entries
      WHERE email = ${student.email}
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

    await setSessionCookie(emailCheck.email);

    return NextResponse.json({
      ok: true,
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
    console.error("Login error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
