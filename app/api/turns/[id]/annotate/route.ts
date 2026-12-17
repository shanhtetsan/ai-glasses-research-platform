import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const outcome: string | null = body.outcome ?? null;
  const category: string | null = body.category ?? null;
  const contributingFactor: string | null = body.contributing_factor ?? null;
  const notes: string | null = body.notes ?? null;

  const turn = await prisma.turn.findUnique({ where: { id } });
  if (!turn) {
    return NextResponse.json({ error: "turn not found" }, { status: 404 });
  }

  const annotation = await prisma.researchAnnotation.upsert({
    where: { turnId: id },
    update: { outcome, category, contributingFactor, notes },
    create: { turnId: id, outcome, category, contributingFactor, notes },
  });

  return NextResponse.json({ annotation });
}
