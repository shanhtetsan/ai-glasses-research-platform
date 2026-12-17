import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { EventType } from "@prisma/client";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const note: string | undefined = body.note;

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) {
    return NextResponse.json({ error: "session not found" }, { status: 404 });
  }

  const event = await prisma.event.create({
    data: {
      sessionId: id,
      type: EventType.RESEARCHER_FLAG,
      occurredAt: new Date(),
      fields: note ? { note } : {},
    },
  });

  return NextResponse.json({ event }, { status: 201 });
}
