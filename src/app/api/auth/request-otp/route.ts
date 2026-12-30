import crypto from "node:crypto";
import { NextResponse } from "next/server";
import {
  normalizeContactHandle,
  validateAdypuEmail,
  validateFullName,
} from "@/lib/validation";
import { ensureSchema, getSql } from "@/lib/db";
import { isSmtpConfigured, sendOtpEmail } from "@/lib/mailer";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`techtwin-otp-v1:${email.toLowerCase()}:${otp}`)
    .digest("hex");
}

export async function POST(request: Request) {
  try {
    if (!isSmtpConfigured()) {
      return NextResponse.json(
        { error: "Email OTP is not configured yet on the server." },
        { status: 503 }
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
    const otp = crypto.randomInt(100000, 1000000).toString();
    const codeHash = hashOtp(emailCheck.email, otp);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

    await ensureSchema();
    const sql = getSql();

    await sql`
      INSERT INTO otp_codes (email, code_hash, full_name, contact_handle, expires_at, attempts, created_at)
      VALUES (${emailCheck.email}, ${codeHash}, ${nameCheck.fullName}, ${contactHandle}, ${expiresAt}, 0, now())
      ON CONFLICT (email) DO UPDATE SET
        code_hash = EXCLUDED.code_hash,
        full_name = EXCLUDED.full_name,
        contact_handle = EXCLUDED.contact_handle,
        expires_at = EXCLUDED.expires_at,
        attempts = 0,
        created_at = now()
    `;

    await sendOtpEmail(emailCheck.email, nameCheck.fullName, otp);

    return NextResponse.json({
      ok: true,
      email: emailCheck.email,
      message: `We sent a 6-digit verification code to ${emailCheck.email}.`,
    });
  } catch (err) {
    console.error("request-otp error:", err);
    return NextResponse.json(
      { error: "Unable to send verification email. Please try again in a moment." },
      { status: 500 }
    );
  }
}
