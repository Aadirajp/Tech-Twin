import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { validateAdypuEmail } from "@/lib/validation";
import { ensureSchema, getSql, type OtpCodeRow, type StudentRow, type TwinEntryRow } from "@/lib/db";
import { setSessionCookie } from "@/lib/session";

const MAX_ATTEMPTS = 5;

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`techtwin-otp-v1:${email.toLowerCase()}:${otp}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      otp?: string;
    };

    const emailCheck = validateAdypuEmail(body.email ?? "");
    if (!emailCheck.ok) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const otp = (body.otp ?? "").trim().replace(/\D/g, "");
    if (otp.length !== 6) {
      return NextResponse.json(
        { error: "Please enter the 6-digit verification code." },
        { status: 400 }
      );
    }

    await ensureSchema();
    const sql = getSql();

    const rows = (await sql`
      SELECT email, code_hash, full_name, contact_handle, expires_at, attempts
      FROM otp_codes
      WHERE email = ${emailCheck.email}
      LIMIT 1
    `) as OtpCodeRow[];

    const record = rows[0];
    if (!record) {
      return NextResponse.json(
        { error: "No active code found. Please request a new OTP." },
        { status: 400 }
      );
    }

    if (new Date(record.expires_at).getTime() < Date.now()) {
      await sql`DELETE FROM otp_codes WHERE email = ${emailCheck.email}`;
      return NextResponse.json(
        { error: "Verification code expired. Please request a new one." },
        { status: 400 }
      );
    }

    if (record.attempts >= MAX_ATTEMPTS) {
      await sql`DELETE FROM otp_codes WHERE email = ${emailCheck.email}`;
      return NextResponse.json(
        { error: "Too many failed attempts. Please request a new code." },
        { status: 429 }
      );
    }

    const providedHash = hashOtp(emailCheck.email, otp);
    const a = Buffer.from(providedHash, "utf8");
    const b = Buffer.from(record.code_hash, "utf8");

    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      await sql`
        UPDATE otp_codes
        SET attempts = attempts + 1
        WHERE email = ${emailCheck.email}
      `;
      return NextResponse.json(
        { error: "Incorrect code. Please check your inbox and try again." },
        { status: 400 }
      );
    }

    // Verified! Remove used OTP and upsert student
    await sql`DELETE FROM otp_codes WHERE email = ${emailCheck.email}`;

    const id = crypto.randomUUID();
    const students = (await sql`
      INSERT INTO students (id, email, full_name, contact_handle)
      VALUES (${id}, ${emailCheck.email}, ${record.full_name}, ${record.contact_handle})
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
    console.error("verify-otp error:", err);
    return NextResponse.json(
      { error: "Unable to verify code right now." },
      { status: 500 }
    );
  }
}
