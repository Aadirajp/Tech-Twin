import nodemailer from "nodemailer";

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendOtpEmail(toEmail: string, fullName: string, otp: string) {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.replace(/\s+/g, "");

  if (!user || !pass) {
    throw new Error("SMTP_USER or SMTP_PASS is not configured.");
  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });

  const safeName = fullName.replace(/[<>&"']/g, "");

  await transporter.sendMail({
    from: `"TechTwin ADYPU" <${user}>`,
    to: toEmail,
    subject: `${otp} is your TechTwin verification code`,
    text: `Hi ${safeName},\n\nYour TechTwin verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.\n\n— TechTwin`,
    html: `
      <div style="background:#07070c;color:#f4f6fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:36px 24px;border-radius:16px;max-width:460px;margin:0 auto;">
        <p style="font-size:11px;letter-spacing:0.28em;text-transform:uppercase;color:#9aa5c4;margin:0 0 8px;">TECH TWIN</p>
        <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;color:#ffffff;">Verify your student email</h1>
        <p style="font-size:14px;color:#c4cada;margin:0 0 24px;line-height:1.5;">
          Hi ${safeName}, enter this 6-digit code to verify your ADYPU email and find your Tech Twin:
        </p>
        <div style="background:rgba(122,162,255,0.12);border:1px solid rgba(122,162,255,0.35);border-radius:12px;padding:18px;text-align:center;margin:0 0 22px;">
          <span style="font-size:32px;font-weight:800;letter-spacing:0.28em;color:#ffffff;">${otp}</span>
        </div>
        <p style="font-size:12px;color:#8d97b3;margin:0;line-height:1.5;">
          This code expires in <strong>10 minutes</strong>. If you didn't request this, you can safely ignore this email.
        </p>
      </div>
    `,
  });
}
