import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  ensureSchema,
  getSql,
  type ChatMessageRow,
  type TwinEntryRow,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const MAX_MESSAGE_LENGTH = 500;

async function getMatchedEntryForSession() {
  const session = await getSession();
  if (!session) {
    return { error: "Please sign in first.", status: 401 as const };
  }

  await ensureSchema();
  const sql = getSql();

  const entries = (await sql`
    SELECT id, email, full_name, contact_handle, prefix, number, twin_code, status, matched_with_id, created_at, matched_at
    FROM twin_entries
    WHERE email = ${session.email}
    LIMIT 1
  `) as TwinEntryRow[];

  const entry = entries[0];
  if (!entry || entry.status !== "matched" || !entry.matched_with_id) {
    return {
      error: "Chat is only available once you are matched with your Tech Twin.",
      status: 403 as const,
    };
  }

  return { entry, sql };
}

export async function GET() {
  try {
    const auth = await getMatchedEntryForSession();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const messages = (await auth.sql`
      SELECT id, pair_code, sender_email, sender_name, body, created_at
      FROM chat_messages
      WHERE pair_code = ${auth.entry.twin_code}
      ORDER BY created_at ASC
      LIMIT 200
    `) as ChatMessageRow[];

    return NextResponse.json({
      twinCode: auth.entry.twin_code,
      myEmail: auth.entry.email,
      messages: messages.map((m) => ({
        id: m.id,
        senderEmail: m.sender_email,
        senderName: m.sender_name,
        body: m.body,
        createdAt: m.created_at,
        isMine: m.sender_email === auth.entry.email,
      })),
    });
  } catch (err) {
    console.error("GET /api/chat error:", err);
    return NextResponse.json(
      { error: "Unable to load messages right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await getMatchedEntryForSession();
    if ("error" in auth) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const body = (await request.json()) as { text?: string };
    const text = (body.text ?? "").trim().replace(/\s+/g, " ");

    if (!text) {
      return NextResponse.json(
        { error: "Message cannot be empty." },
        { status: 400 }
      );
    }
    if (text.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json(
        { error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.` },
        { status: 400 }
      );
    }

    const id = crypto.randomUUID();
    const rows = (await auth.sql`
      INSERT INTO chat_messages (id, pair_code, sender_email, sender_name, body)
      VALUES (${id}, ${auth.entry.twin_code}, ${auth.entry.email}, ${auth.entry.full_name}, ${text})
      RETURNING id, pair_code, sender_email, sender_name, body, created_at
    `) as ChatMessageRow[];

    const m = rows[0];
    return NextResponse.json({
      ok: true,
      message: {
        id: m.id,
        senderEmail: m.sender_email,
        senderName: m.sender_name,
        body: m.body,
        createdAt: m.created_at,
        isMine: true,
      },
    });
  } catch (err) {
    console.error("POST /api/chat error:", err);
    return NextResponse.json(
      { error: "Unable to send message right now." },
      { status: 500 }
    );
  }
}
