import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { validateAdypuEmail } from "@/lib/validation";
import { hashOtp, withTransaction } from "@/lib/store";
import { setSessionCookie } from "@/lib/session";

const MAX_ATTEMPTS = 5;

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

    const result = await withTransaction((db) => {
      const record = db.otpCodes.find((r) => r.email === emailCheck.email);
      if (!record) {
        return { ok: false as const, status: 400, error: "No active code found. Please request a new one." };
      }
      if (record.expiresAt < Date.now()) {
        db.otpCodes = db.otpCodes.filter((r) => r.email !== emailCheck.email);
        return { ok: false as const, status: 400, error: "Verification code expired. Request a new one." };
      }
      if (record.attempts >= MAX_ATTEMPTS) {
        db.otpCodes = db.otpCodes.filter((r) => r.email !== emailCheck.email);
        return { ok: false as const, status: 429, error: "Too many failed attempts. Request a new code." };
      }

      const providedHash = hashOtp(emailCheck.email, otp);
      const a = Buffer.from(providedHash, "utf8");
      const b = Buffer.from(record.codeHash, "utf8");
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        record.attempts += 1;
        return { ok: false as const, status: 400, error: "Incorrect code. Please try again." };
      }

      // OTP verified — remove OTP and upsert student profile
      db.otpCodes = db.otpCodes.filter((r) => r.email !== emailCheck.email);
      const now = new Date().toISOString();
      let student = db.students.find((s) => s.email === emailCheck.email);

      if (!student) {
        student = {
          id: crypto.randomUUID(),
          email: emailCheck.email,
          fullName: record.fullName,
          contactHandle: record.contactHandle,
          createdAt: now,
          updatedAt: now,
        };
        db.students.push(student);
      } else {
        student.fullName = record.fullName;
        student.contactHandle = record.contactHandle;
        student.updatedAt = now;
      }

      const entry = db.twinEntries.find((e) => e.email === emailCheck.email) ?? null;
      if (entry) {
        entry.fullName = record.fullName;
        entry.contactHandle = record.contactHandle;
      }

      const partner =
        entry && entry.status === "matched" && entry.matchedWithId
          ? db.twinEntries.find((e) => e.id === entry.matchedWithId) ?? null
          : null;

      return {
        ok: true as const,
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

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    await setSessionCookie(emailCheck.email);

    return NextResponse.json({
      ok: true,
      student: result.student,
      entry: result.entry,
      partner: result.partner,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to verify code right now." },
      { status: 500 }
    );
  }
}
