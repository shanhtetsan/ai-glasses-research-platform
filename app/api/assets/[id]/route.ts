import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readPrivateObject } from "@/lib/blob";

// Authenticated proxy: the only path through which asset bytes ever leave
// this app. The Blob object's key lives in Postgres; its URL never does.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const asset = await prisma.visualAsset.findUnique({ where: { id } });
  if (!asset) {
    return NextResponse.json({ error: "asset not found" }, { status: 404 });
  }

  const result = await readPrivateObject(asset.blobKey);
  if (!result || result.statusCode !== 200) {
    return NextResponse.json({ error: "asset object not found in blob store" }, { status: 404 });
  }

  return new NextResponse(result.stream, {
    headers: {
      "Content-Type": asset.contentType,
      "Content-Length": String(asset.byteSize),
      "Cache-Control": "private, max-age=3600",
    },
  });
}
