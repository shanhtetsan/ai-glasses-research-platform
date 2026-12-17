import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const test = await prisma.test.findUnique({ where: { id } });
  if (!test) {
    return NextResponse.json({ error: "test not found" }, { status: 404 });
  }
  if (test.endedAt) {
    return NextResponse.json({ test });
  }

  const updated = await prisma.test.update({
    where: { id },
    data: { endedAt: new Date() },
  });

  return NextResponse.json({ test: updated });
}
