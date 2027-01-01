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

export async function sendMatchEmail(params: {
  toEmail: string;
  recipientName: string;
  partnerName: string;
  partnerEmail: string;
  partnerContact: string | null;
  twinCode: string;
}) {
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

  const safe = (v: string) => v.replace(/[<>&"']/g, "");
  const recipientName = safe(params.recipientName);
  const partnerName = safe(params.partnerName);
  const partnerEmail = safe(params.partnerEmail);
  const partnerContact = params.partnerContact ? safe(params.partnerContact) : null;
  const twinCode = safe(params.twinCode);
  const appUrl = "https://techtwin-adypu.vercel.app";

  await transporter.sendMail({
    from: `"TechTwin ADYPU" <${user}>`,
    to: params.toEmail,
    subject: `✨ Tech Twin Matched! ${twinCode} — Meet ${partnerName}`,
    text: `Hi ${recipientName},\n\nYou and your batchmate entered the exact same Twin Code: ${twinCode}!\n\nYour Tech Twin:\nName: ${partnerName}\nEmail: ${partnerEmail}${partnerContact ? `\nContact: ${partnerContact}` : ""}\n\nOpen TechTwin to use your private 1-on-1 chat and download your 9:16 match story card:\n${appUrl}\n\n— TechTwin ADYPU`,
    html: `
      <div style="background:#07070c;color:#f4f6fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:40px 24px;border-radius:18px;max-width:480px;margin:0 auto;border:1px solid rgba(255,255,255,0.08);">
        <div style="text-align:center;">
          <span style="display:inline-block;padding:5px 14px;border-radius:999px;border:1px solid rgba(169,237,208,0.35);background:rgba(169,237,208,0.10);color:#c7f9e3;font-size:10px;font-weight:700;letter-spacing:0.24em;text-transform:uppercase;">
            &#10022; TECH TWIN MATCHED
          </span>

          <h1 style="margin:18px 0 8px;font-size:40px;font-weight:800;letter-spacing:-0.02em;line-height:1.05;background:linear-gradient(90deg,#9ed8ff 0%,#d8cbff 45%,#a9edd0 85%,#effcf7 100%);-webkit-background-clip:text;background-clip:text;color:#b8dfff;">
            ${twinCode}
          </h1>

          <p style="margin:0 0 24px;font-size:14px;color:#c4cada;line-height:1.55;">
            Hi ${recipientName}, you and your batchmate entered the exact same code!
          </p>
        </div>

        <div style="background:rgba(255,255,255,0.04);border:1px solid rgba(169,237,208,0.28);border-radius:14px;padding:18px 20px;margin:0 0 24px;">
          <p style="margin:0 0 8px;font-size:10px;font-weight:700;letter-spacing:0.22em;text-transform:uppercase;color:#a9edd0;">
            YOUR TECH TWIN
          </p>
          <p style="margin:0 0 4px;font-size:20px;font-weight:700;color:#ffffff;">
            ${partnerName}
          </p>
          <p style="margin:0;font-size:13px;color:#c4d2f0;">
            ${partnerEmail}
          </p>
          ${
            partnerContact
              ? `<p style="margin:10px 0 0;display:inline-block;padding:4px 10px;border-radius:8px;border:1px solid rgba(255,255,255,0.12);background:rgba(255,255,255,0.05);font-size:12px;color:#eef2ff;">@${partnerContact.replace(/^@+/, "")}</p>`
              : ""
          }
        </div>

        <div style="text-align:center;margin:0 0 22px;">
          <a href="${appUrl}" style="display:inline-block;background:#ffffff;color:#07070c;font-size:14px;font-weight:700;text-decoration:none;padding:13px 26px;border-radius:12px;">
            Open TechTwin &amp; Chat &rarr;
          </a>
        </div>

        <p style="margin:0;text-align:center;font-size:12px;color:#8d97b3;line-height:1.5;">
          Tap the <strong style="color:#c5d8ff;">Chat</strong> button on the bottom-right to message your Tech Twin privately and download your 9:16 match card.
        </p>

        <div style="margin:26px auto 0;height:6px;width:100%;border-radius:999px;background:linear-gradient(90deg,rgba(7,7,12,0) 0%,rgba(122,162,255,0.45) 50%,rgba(7,7,12,0) 100%);"></div>
      </div>
    `,
  });
}
