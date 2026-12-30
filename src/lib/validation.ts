export const ADYPU_EMAIL_REGEX = /^e\d{2}b[a-z0-9._-]+@adypu\.edu\.in$/;
export const PREFIX_REGEX = /^[A-Z]{2,16}$/;
export const NUMBER_REGEX = /^\d{2,4}$/;

export const CODE_PREFIX_SUGGESTIONS = [
  "FLAME",
  "STORM",
  "CYBER",
  "PULSE",
  "PIXEL",
  "NOVA",
  "ECHO",
  "BYTE",
  "VOLT",
  "DRIFT",
  "APEX",
  "BLAZE",
  "FROST",
  "ORBIT",
  "SPARK",
  "ZENITH",
] as const;

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateAdypuEmail(raw: string): { ok: true; email: string } | { ok: false; error: string } {
  const email = normalizeEmail(raw);
  if (!email) {
    return { ok: false, error: "Please enter your college email ID." };
  }
  if (!email.endsWith("@adypu.edu.in")) {
    return {
      ok: false,
      error: "Only @adypu.edu.in college email IDs are allowed.",
    };
  }
  if (!ADYPU_EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: "Use your student email format, e.g. e26bxxxxxxx@adypu.edu.in.",
    };
  }
  return { ok: true, email };
}

export function validateFullName(raw: string): { ok: true; fullName: string } | { ok: false; error: string } {
  const fullName = raw.trim().replace(/\s+/g, " ");
  if (fullName.length < 2) {
    return { ok: false, error: "Please enter your full name." };
  }
  if (fullName.length > 80) {
    return { ok: false, error: "Name must be 80 characters or fewer." };
  }
  return { ok: true, fullName };
}

export function normalizeContactHandle(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  return cleaned.length > 0 ? cleaned.slice(0, 60) : null;
}

export function validateTwinCode(
  rawPrefix: string,
  rawNumber: string
):
  | { ok: true; prefix: string; number: string; twinCode: string }
  | { ok: false; error: string } {
  const prefix = rawPrefix.trim().toUpperCase().replace(/[^A-Z]/g, "");
  const number = rawNumber.trim().replace(/\D/g, "");

  if (!PREFIX_REGEX.test(prefix)) {
    return {
      ok: false,
      error: "Code word must be 2–16 letters (e.g. FLAME, STORM).",
    };
  }
  if (!NUMBER_REGEX.test(number)) {
    return {
      ok: false,
      error: "Code number must be 2–4 digits (e.g. 980).",
    };
  }
  return {
    ok: true,
    prefix,
    number,
    twinCode: `${prefix}-${number}`,
  };
}
