import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  normalizeContactHandle,
  validateAdypuEmail,
  validateFullName,
} from "@/lib/validation";
import { withTransaction } from "@/lib/store";
import { setSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  try {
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

    const result = await withTransaction((db) => {
      const now = new Date().toISOString();
      let student = db.students.find((s) => s.email === emailCheck.email);

      if (!student) {
        student = {
          id: crypto.randomUUID(),
          email: emailCheck.email,
          fullName: nameCheck.fullName,
          contactHandle,
          createdAt: now,
          updatedAt: now,
        };
        db.students.push(student);
      } else {
        student.fullName = nameCheck.fullName;
        if (contactHandle !== null) {
          student.contactHandle = contactHandle;
        }
        student.updatedAt = now;
      }

      const entry = db.twinEntries.find((e) => e.email === emailCheck.email) ?? null;
      if (entry) {
        entry.fullName = student.fullName;
        entry.contactHandle = student.contactHandle;
      }

      const partner =
        entry && entry.status === "matched" && entry.matchedWithId
          ? db.twinEntries.find((e) => e.id === entry.matchedWithId) ?? null
          : null;

      return {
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
      };
    });

    await setSessionCookie(emailCheck.email);

    return NextResponse.json({
      ok: true,
      student: result.student,
      entry: result.entry,
      partner: result.partner,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in right now. Please try again." },
      { status: 500 }
    );
  }
}
