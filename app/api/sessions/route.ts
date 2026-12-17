import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateSessionToken, getSessionTtlSec } from "@/lib/tokens";
import { activateResearchSession } from "@/lib/realtimeApp";

export async function GET() {
  const sessions = await prisma.session.findMany({
    orderBy: { startedAt: "desc" },
    include: {
      participant: true,
      _count: { select: { turns: true, events: true } },
    },
    take: 100,
  });

  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const participantCode: string | undefined = body.participant_code;
  const label: string | undefined = body.label;

  let participantId: string | undefined;
  if (participantCode) {
    const participant = await prisma.participant.upsert({
      where: { code: participantCode },
      update: {},
      create: { code: participantCode },
    });
    participantId = participant.id;
  }

  const token = generateSessionToken();
  const ttlSec = getSessionTtlSec();

  const session = await prisma.session.create({
    data: { participantId, label, token },
    include: { participant: true },
  });

  try {
    await activateResearchSession({
      sessionId: session.id,
      token,
      ttlSec,
    });
  } catch (err) {
    // Roll back — a session the realtime app doesn't know about is useless.
    await prisma.session.delete({ where: { id: session.id } });
    return NextResponse.json(
      {
        error: "failed to activate research session on realtime app",
        detail: err instanceof Error ? err.message : String(err),
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ session }, { status: 201 });
}
