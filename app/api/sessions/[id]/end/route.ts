import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { deactivateResearchSession } from "@/lib/realtimeApp";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const session = await prisma.session.findUnique({ where: { id } });
  if (!session) {
    return NextResponse.json({ error: "session not found" }, { status: 404 });
  }
  if (session.endedAt) {
    return NextResponse.json({ session });
  }

  const updated = await prisma.session.update({
    where: { id },
    data: { endedAt: new Date() },
  });

  let handshakeWarning: string | undefined;
  try {
    await deactivateResearchSession();
  } catch (err) {
    // The session is ended locally regardless — surface the failure so the
    // researcher can double check the realtime app's capture state by hand.
    handshakeWarning = err instanceof Error ? err.message : String(err);
    console.error("failed to deactivate research session on realtime app", err);
  }

  return NextResponse.json({ session: updated, handshake_warning: handshakeWarning });
}
