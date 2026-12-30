import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export interface StudentProfile {
  id: string;
  email: string;
  fullName: string;
  contactHandle: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OtpRecord {
  email: string;
  codeHash: string;
  fullName: string;
  contactHandle: string | null;
  expiresAt: number;
  attempts: number;
}

export interface TwinEntry {
  id: string;
  email: string;
  fullName: string;
  contactHandle: string | null;
  prefix: string;
  number: string;
  twinCode: string;
  status: "waiting" | "matched";
  matchedWithId: string | null;
  createdAt: string;
  matchedAt: string | null;
}

interface DatabaseSchema {
  students: StudentProfile[];
  otpCodes: OtpRecord[];
  twinEntries: TwinEntry[];
}

const DATA_DIR = process.env.VERCEL
  ? path.join("/tmp", "techtwin-data")
  : path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "techtwin.json");

const EMPTY_DB: DatabaseSchema = {
  students: [],
  otpCodes: [],
  twinEntries: [],
};

function ensureDbFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(EMPTY_DB, null, 2), "utf8");
  }
}

function readDb(): DatabaseSchema {
  ensureDbFile();
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      students: Array.isArray(parsed.students) ? parsed.students : [],
      otpCodes: Array.isArray(parsed.otpCodes) ? parsed.otpCodes : [],
      twinEntries: Array.isArray(parsed.twinEntries) ? parsed.twinEntries : [],
    };
  } catch {
    return { ...EMPTY_DB, students: [], otpCodes: [], twinEntries: [] };
  }
}

function writeDb(db: DatabaseSchema) {
  ensureDbFile();
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(4).toString("hex")}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

// Simple in-process promise mutex so concurrent submissions never race
let mutex: Promise<void> = Promise.resolve();

export function withTransaction<T>(fn: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  const result = mutex.then(async () => {
    const db = readDb();
    const out = await fn(db);
    writeDb(db);
    return out;
  });
  mutex = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export function hashOtp(email: string, otp: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.toLowerCase()}:${otp}`)
    .digest("hex");
}

export function generateOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

export function getDbSnapshot(): DatabaseSchema {
  return readDb();
}
