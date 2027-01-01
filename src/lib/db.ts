import { neon } from "@neondatabase/serverless";

export interface StudentRow {
  id: string;
  email: string;
  full_name: string;
  contact_handle: string | null;
  created_at: string;
  updated_at: string;
}

export interface TwinEntryRow {
  id: string;
  email: string;
  full_name: string;
  contact_handle: string | null;
  prefix: string;
  number: string;
  twin_code: string;
  status: "waiting" | "matched";
  matched_with_id: string | null;
  created_at: string;
  matched_at: string | null;
}

export interface OtpCodeRow {
  email: string;
  code_hash: string;
  full_name: string;
  contact_handle: string | null;
  expires_at: string;
  attempts: number;
}

export interface ChatMessageRow {
  id: string;
  pair_code: string;
  sender_email: string;
  sender_name: string;
  body: string;
  created_at: string;
}

function getDatabaseUrl(): string {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return url;
}

export function getSql() {
  return neon(getDatabaseUrl());
}

let schemaReadyPromise: Promise<void> | null = null;

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = (async () => {
      const sql = getSql();
      await sql`
        CREATE TABLE IF NOT EXISTS students (
          id UUID PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          full_name TEXT NOT NULL,
          contact_handle TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS twin_entries (
          id UUID PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          full_name TEXT NOT NULL,
          contact_handle TEXT,
          prefix TEXT NOT NULL,
          number TEXT NOT NULL,
          twin_code TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'waiting',
          matched_with_id UUID REFERENCES twin_entries(id),
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          matched_at TIMESTAMPTZ
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS otp_codes (
          email TEXT PRIMARY KEY,
          code_hash TEXT NOT NULL,
          full_name TEXT NOT NULL,
          contact_handle TEXT,
          expires_at TIMESTAMPTZ NOT NULL,
          attempts INT NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_twin_entries_code ON twin_entries(twin_code)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id UUID PRIMARY KEY,
          pair_code TEXT NOT NULL,
          sender_email TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          body TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_chat_messages_pair ON chat_messages(pair_code, created_at)
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
}
