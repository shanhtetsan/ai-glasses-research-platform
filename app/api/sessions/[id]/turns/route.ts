import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const turns = await prisma.turn.findMany({
    where: { sessionId: id },
    orderBy: { turnIndex: "asc" },
    include: {
      visualAssets: { orderBy: { capturedAt: "asc" } },
      annotation: true,
    },
  });

  return NextResponse.json({ turns });
}
