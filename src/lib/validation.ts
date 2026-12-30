export const ADYPU_EMAIL_REGEX = /^e\d{2}b[a-z0-9]{6,10}@adypu\.edu\.in$/;
export const PREFIX_REGEX = /^[A-Z]{2,16}$/;
export const NUMBER_REGEX = /^\d{2,4}$/;

const BLOCKED_TERMS = [
  "nigger",
  "nigga",
  "niga",
  "faggot",
  "fuck",
  "fuk",
  "bitch",
  "slut",
  "whore",
  "cunt",
  "dick",
  "pussy",
  "asshole",
  "bastard",
  "retard",
  "rape",
  "chutiya",
  "madarchod",
  "behenchod",
  "bhenchod",
  "bhosdike",
  "lodu",
  "gandu",
  "randi",
  "harami",
];

function containsBlockedTerm(input: string): boolean {
  const normalized = input.toLowerCase().replace(/[^a-z0-9]/g, "");
  return BLOCKED_TERMS.some((term) => normalized.includes(term));
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function validateAdypuEmail(
  raw: string
): { ok: true; email: string } | { ok: false; error: string } {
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
  if (containsBlockedTerm(email.split("@")[0] ?? "")) {
    return {
      ok: false,
      error: "This email ID is not allowed.",
    };
  }
  if (!ADYPU_EMAIL_REGEX.test(email)) {
    return {
      ok: false,
      error: "Enter your valid ADYPU student ID email (e.g. e26b07f0535@adypu.edu.in).",
    };
  }
  return { ok: true, email };
}

export function validateFullName(
  raw: string
): { ok: true; fullName: string } | { ok: false; error: string } {
  const fullName = raw.trim().replace(/\s+/g, " ");
  if (fullName.length < 2) {
    return { ok: false, error: "Please enter your full name." };
  }
  if (fullName.length > 80) {
    return { ok: false, error: "Name must be 80 characters or fewer." };
  }
  if (containsBlockedTerm(fullName)) {
    return { ok: false, error: "Please enter your real name." };
  }
  return { ok: true, fullName };
}

export function normalizeContactHandle(
  raw: string | undefined | null
): string | null {
  if (!raw) return null;
  const cleaned = raw.trim();
  if (!cleaned || containsBlockedTerm(cleaned)) return null;
  return cleaned.slice(0, 60);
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
      error: "Code word must be 2–16 CAPITAL letters only (A–Z).",
    };
  }
  if (containsBlockedTerm(prefix)) {
    return {
      ok: false,
      error: "Please enter a valid Tech Twin code word.",
    };
  }
  if (!NUMBER_REGEX.test(number)) {
    return {
      ok: false,
      error: "Code number must be 2–4 digits.",
    };
  }
  return {
    ok: true,
    prefix,
    number,
    twinCode: `${prefix}-${number}`,
  };
}
