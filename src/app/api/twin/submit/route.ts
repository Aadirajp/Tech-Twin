import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { withTransaction } from "@/lib/store";
import { validateTwinCode } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { error: "Please verify your @adypu.edu.in email first." },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      prefix?: string;
      number?: string;
    };

    const codeCheck = validateTwinCode(body.prefix ?? "", body.number ?? "");
    if (!codeCheck.ok) {
      return NextResponse.json({ error: codeCheck.error }, { status: 400 });
    }

    const txResult = await withTransaction((db) => {
      const student = db.students.find((s) => s.email === session.email);
      if (!student) {
        return {
          ok: false as const,
          status: 401,
          error: "Student profile not found. Please sign in again.",
        };
      }

      // STRICT RULE 1: One Twin Code per email ID
      const existingForEmail = db.twinEntries.find((e) => e.email === session.email);
      if (existingForEmail) {
        const partner =
          existingForEmail.status === "matched" && existingForEmail.matchedWithId
            ? db.twinEntries.find((e) => e.id === existingForEmail.matchedWithId) ?? null
            : null;
        return {
          ok: false as const,
          status: 409,
          error: `You already locked your Twin Code (${existingForEmail.twinCode}). Only one code is allowed per email.`,
          entry: existingForEmail,
          partner,
        };
      }

      // STRICT RULE 2: Max 2 students per exact Twin Code
      const claimsForCode = db.twinEntries.filter((e) => e.twinCode === codeCheck.twinCode);
      if (claimsForCode.length >= 2) {
        return {
          ok: false as const,
          status: 409,
          error:
            "This Twin Code has already been paired! Please double-check your code word and number.",
        };
      }

      const now = new Date().toISOString();
      const newEntry = {
        id: crypto.randomUUID(),
        email: student.email,
        fullName: student.fullName,
        contactHandle: student.contactHandle,
        prefix: codeCheck.prefix,
        number: codeCheck.number,
        twinCode: codeCheck.twinCode,
        status: "waiting" as "waiting" | "matched",
        matchedWithId: null as string | null,
        createdAt: now,
        matchedAt: null as string | null,
      };

      let matchedPartner = null;

      if (claimsForCode.length === 1) {
        const waitingTwin = claimsForCode[0];
        if (waitingTwin.email === student.email) {
          return {
            ok: false as const,
            status: 409,
            error: "You have already submitted this Twin Code.",
          };
        }

        // MATCHED!
        newEntry.status = "matched";
        newEntry.matchedWithId = waitingTwin.id;
        newEntry.matchedAt = now;

        waitingTwin.status = "matched";
        waitingTwin.matchedWithId = newEntry.id;
        waitingTwin.matchedAt = now;

        matchedPartner = {
          fullName: waitingTwin.fullName,
          email: waitingTwin.email,
          contactHandle: waitingTwin.contactHandle,
        };
      }

      db.twinEntries.push(newEntry);

      return {
        ok: true as const,
        matched: Boolean(matchedPartner),
        entry: {
          prefix: newEntry.prefix,
          number: newEntry.number,
          twinCode: newEntry.twinCode,
          status: newEntry.status,
          createdAt: newEntry.createdAt,
          matchedAt: newEntry.matchedAt,
        },
        partner: matchedPartner,
      };
    });

    if (!txResult.ok) {
      return NextResponse.json(
        {
          error: txResult.error,
          entry: "entry" in txResult ? txResult.entry : undefined,
        },
        { status: txResult.status }
      );
    }

    return NextResponse.json({
      ok: true,
      matched: txResult.matched,
      entry: txResult.entry,
      partner: txResult.partner,
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit Twin Code right now." },
      { status: 500 }
    );
  }
}
