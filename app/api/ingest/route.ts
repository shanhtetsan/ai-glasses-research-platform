import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { EventType, Prisma } from "@prisma/client";
import { keyframeBlobKey, uploadPrivateObject } from "@/lib/blob";
import { resolveVisualAssetKind } from "@/lib/visualAssetKind";

const eventSchema = z.object({
  type: z.nativeEnum(EventType),
  occurred_at: z.number(),
  fields: z.record(z.string(), z.unknown()).optional().default({}),
  keyframe_sequence: z.number().nullable().optional().default(null),
  keyframe_jpeg_base64: z.string().nullable().optional().default(null),
});

const ingestSchema = z.object({
  session_id: z.string().uuid(),
  events: z.array(eventSchema),
});

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractTranscript(fields: Record<string, unknown>): string | null {
  const value = fields.transcript ?? fields.text;
  return typeof value === "string" ? value : null;
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization") ?? "";
  const match = /^Bearer (.+)$/.exec(authHeader);
  if (!match) {
    return NextResponse.json(
      { error: "missing or malformed Authorization header" },
      { status: 401 }
    );
  }
  const bearerToken = match[1];

  const parsed = ingestSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid request body", detail: parsed.error.flatten() },
      { status: 400 }
    );
  }
  const { session_id, events } = parsed.data;

  const session = await prisma.session.findUnique({ where: { id: session_id } });
  if (!session) {
    return NextResponse.json({ error: "session not found" }, { status: 404 });
  }
  if (!safeTokenEquals(bearerToken, session.token)) {
    return NextResponse.json({ error: "invalid token" }, { status: 401 });
  }

  const activeTest = await prisma.test.findFirst({
    where: { sessionId: session_id, endedAt: null },
    orderBy: { startedAt: "desc" },
  });
  const testId = activeTest?.id ?? null;

  let openTurn = await prisma.turn.findFirst({
    where: { sessionId: session_id, aiResponseAt: null },
    orderBy: { turnIndex: "desc" },
  });
  let lastTurnId = openTurn?.id ?? (
    await prisma.turn.findFirst({
      where: { sessionId: session_id },
      orderBy: { turnIndex: "desc" },
      select: { id: true },
    })
  )?.id ?? null;
  let nextTurnIndex =
    (
      await prisma.turn.aggregate({
        where: { sessionId: session_id },
        _max: { turnIndex: true },
      })
    )._max.turnIndex ?? -1;
  nextTurnIndex += 1;

  const results: Array<{ index: number; ok: boolean; error?: string }> = [];

  for (let i = 0; i < events.length; i++) {
    const evt = events[i];
    try {
      const occurredAt = new Date(evt.occurred_at);
      let turnId: string | null = lastTurnId;

      if (evt.type === EventType.USER_TURN) {
        const created = await prisma.turn.create({
          data: {
            sessionId: session_id,
            testId,
            turnIndex: nextTurnIndex++,
            userTranscript: extractTranscript(evt.fields),
            userTurnAt: occurredAt,
          },
        });
        openTurn = created;
        lastTurnId = created.id;
        turnId = created.id;
      } else if (evt.type === EventType.AI_RESPONSE) {
        if (openTurn) {
          const latencyMs =
            typeof evt.fields.latency_ms === "number"
              ? evt.fields.latency_ms
              : openTurn.userTurnAt
              ? occurredAt.getTime() - openTurn.userTurnAt.getTime()
              : null;
          const updated = await prisma.turn.update({
            where: { id: openTurn.id },
            data: {
              aiTranscript: extractTranscript(evt.fields),
              aiResponseAt: occurredAt,
              latencyMs,
            },
          });
          lastTurnId = updated.id;
          turnId = updated.id;
          openTurn = null; // closed
        } else {
          const created = await prisma.turn.create({
            data: {
              sessionId: session_id,
              testId,
              turnIndex: nextTurnIndex++,
              aiTranscript: extractTranscript(evt.fields),
              aiResponseAt: occurredAt,
            },
          });
          lastTurnId = created.id;
          turnId = created.id;
        }
      }

      const event = await prisma.event.create({
        data: {
          sessionId: session_id,
          testId,
          turnId,
          type: evt.type,
          occurredAt,
          fields: evt.fields as Prisma.InputJsonValue,
        },
      });

      if (evt.keyframe_jpeg_base64) {
        const buffer = Buffer.from(evt.keyframe_jpeg_base64, "base64");
        const blobKey = keyframeBlobKey(session_id, event.id, evt.keyframe_sequence);
        const uploaded = await uploadPrivateObject(blobKey, buffer, "image/jpeg");

        await prisma.visualAsset.create({
          data: {
            sessionId: session_id,
            eventId: event.id,
            turnId,
            kind: resolveVisualAssetKind(evt.fields),
            blobKey: uploaded.key,
            contentType: uploaded.contentType,
            byteSize: uploaded.byteSize,
            sequence: evt.keyframe_sequence,
            capturedAt: occurredAt,
          },
        });
      }

      results.push({ index: i, ok: true });
    } catch (err) {
      results.push({
        index: i,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const acceptedCount = results.filter((r) => r.ok).length;

  return NextResponse.json(
    { accepted: acceptedCount, total: events.length, results },
    { status: 202 }
  );
}
