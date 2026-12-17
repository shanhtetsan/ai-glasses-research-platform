import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const session = await prisma.session.findUnique({
    where: { id },
    include: {
      participant: true,
      tests: { orderBy: { startedAt: "desc" } },
    },
  });

  if (!session) {
    return NextResponse.json({ error: "session not found" }, { status: 404 });
  }

  const latestEvent = await prisma.event.findFirst({
    where: { sessionId: id },
    orderBy: { occurredAt: "desc" },
    select: { occurredAt: true, type: true },
  });

  return NextResponse.json({
    session,
    latest_event_at: latestEvent?.occurredAt ?? null,
    latest_event_type: latestEvent?.type ?? null,
  });
}
