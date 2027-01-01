import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { ensureSchema, getSql, type StudentRow, type TwinEntryRow } from "@/lib/db";
import { isSmtpConfigured, sendMatchEmail } from "@/lib/mailer";
import { validateTwinCode } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please enter your @adypu.edu.in email first." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      prefix?: string;
      number?: string;
    };

    const codeCheck = validateTwinCode(body.prefix ?? "", body.number ?? "");
    if (!codeCheck.ok) {
      return NextResponse.json({ error: codeCheck.error }, { status: 400 });
    }

    await ensureSchema();
    const sql = getSql();

    const students = (await sql`
      SELECT id, email, full_name, contact_handle, created_at, updated_at
      FROM students
      WHERE email = ${session.email}
      LIMIT 1
    `) as StudentRow[];

    const student = students[0];
    if (!student) {
      return NextResponse.json(
        { error: "Student profile not found. Please sign in again." },
        { status: 401 }
      );
    }

    // STRICT RULE 1: One Twin Code per email ID
    const existingForEmail = (await sql`
      SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
      FROM twin_entries
      WHERE email = ${session.email}
      LIMIT 1
    `) as TwinEntryRow[];

    if (existingForEmail.length > 0) {
      const existing = existingForEmail[0];
      return NextResponse.json(
        {
          error: `You already locked your Twin Code (${existing.twin_code}). Only one code is allowed per email.`,
          entry: {
            prefix: existing.prefix,
            number: existing.number,
            twinCode: existing.twin_code,
            status: existing.status,
            createdAt: existing.created_at,
            matchedAt: existing.matched_at,
          },
        },
        { status: 409 }
      );
    }

    // STRICT RULE 2: Max 2 students per exact Twin Code
    const claimsForCode = (await sql`
      SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
      FROM twin_entries
      WHERE twin_code = ${codeCheck.twinCode}
      ORDER BY created_at ASC
    `) as TwinEntryRow[];

    if (claimsForCode.length >= 2) {
      return NextResponse.json(
        {
          error:
            "This Twin Code has already been paired! Please double-check your code word and number.",
        },
        { status: 409 }
      );
    }

    const newId = crypto.randomUUID();
    const now = new Date().toISOString();

    if (claimsForCode.length === 1) {
      const waitingTwin = claimsForCode[0];
      if (waitingTwin.email === student.email) {
        return NextResponse.json(
          { error: "You have already submitted this Twin Code." },
          { status: 409 }
        );
      }

      // Atomic insert + cross-link as matched
      await sql`
        INSERT INTO twin_entries (id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at)
        VALUES (${newId}, ${student.email}, ${student.full_name}, ${student.contact_handle}, ${codeCheck.prefix}, ${codeCheck.number}, ${codeCheck.twinCode}, 'matched', ${waitingTwin.id}, ${now}, ${now})
      `;
      await sql`
        UPDATE twin_entries
        SET status = 'matched',
            matched_with_id = ${newId},
            matched_at = ${now}
        WHERE id = ${waitingTwin.id} AND status = 'waiting'
      `;

      // Automatically send themed match emails to both twins (best-effort)
      if (isSmtpConfigured()) {
        await Promise.allSettled([
          sendMatchEmail({
            toEmail: student.email,
            recipientName: student.full_name,
            partnerName: waitingTwin.full_name,
            partnerEmail: waitingTwin.email,
            partnerContact: waitingTwin.contact_handle,
            twinCode: codeCheck.twinCode,
          }),
          sendMatchEmail({
            toEmail: waitingTwin.email,
            recipientName: waitingTwin.full_name,
            partnerName: student.full_name,
            partnerEmail: student.email,
            partnerContact: student.contact_handle,
            twinCode: codeCheck.twinCode,
          }),
        ]);
      }

      return NextResponse.json({
        ok: true,
        matched: true,
        entry: {
          prefix: codeCheck.prefix,
          number: codeCheck.number,
          twinCode: codeCheck.twinCode,
          status: "matched",
          createdAt: now,
          matchedAt: now,
        },
        partner: {
          fullName: waitingTwin.full_name,
          email: waitingTwin.email,
          contactHandle: waitingTwin.contact_handle,
        },
      });
    }

    await sql`
      INSERT INTO twin_entries (id, email, full_name, contact_handle, prefix, number, twin_code, status, created_at)
      VALUES (${newId}, ${student.email}, ${student.full_name}, ${student.contact_handle}, ${codeCheck.prefix}, ${codeCheck.number}, ${codeCheck.twinCode}, 'waiting', ${now})
    `;

    return NextResponse.json({
      ok: true,
      matched: false,
      entry: {
        prefix: codeCheck.prefix,
        number: codeCheck.number,
        twinCode: codeCheck.twinCode,
        status: "waiting",
        createdAt: now,
        matchedAt: null,
      },
      partner: null,
    });
  } catch (err) {
    console.error("/api/twin/submit error:", err);
    return NextResponse.json(
      { error: "Unable to submit Twin Code right now." },
      { status: 500 }
    );
  }
}
