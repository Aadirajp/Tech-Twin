import { NextResponse } from "next/server";
import {
  normalizeContactHandle,
  validateAdypuEmail,
  validateFullName,
} from "@/lib/validation";
import { generateOtp, hashOtp, withTransaction } from "@/lib/store";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes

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
    const otp = generateOtp();
    const codeHash = hashOtp(emailCheck.email, otp);

    const existingEntry = await withTransaction((db) => {
      db.otpCodes = db.otpCodes.filter(
        (r) => r.email !== emailCheck.email && r.expiresAt > Date.now()
      );
      db.otpCodes.push({
        email: emailCheck.email,
        codeHash,
        fullName: nameCheck.fullName,
        contactHandle,
        expiresAt: Date.now() + OTP_TTL_MS,
        attempts: 0,
      });

      return db.twinEntries.find((e) => e.email === emailCheck.email) ?? null;
    });

    // In production, plug in Resend/SMTP here to email `otp` to `emailCheck.email`.
    // In local mode without SMTP configured, we return `devOtp` so the flow works out-of-the-box.
    const isEmailConfigured = Boolean(process.env.SMTP_HOST || process.env.RESEND_API_KEY);
    if (!isEmailConfigured) {
      console.log(`[TechTwin OTP] ${emailCheck.email} -> ${otp}`);
    }

    return NextResponse.json({
      ok: true,
      email: emailCheck.email,
      alreadyLocked: Boolean(existingEntry),
      devOtp: isEmailConfigured ? undefined : otp,
      message: isEmailConfigured
        ? `We sent a 6-digit code to ${emailCheck.email}.`
        : `Verification code generated for ${emailCheck.email}.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to send verification code. Please try again." },
      { status: 500 }
    );
  }
}
