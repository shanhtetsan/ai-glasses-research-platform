import { put, get, type GetBlobResult } from "@vercel/blob";

/**
 * All objects are written with access: "private". Vercel Blob never hands out
 * a public URL for these — every read goes back through this module with the
 * read/write token, and callers only ever see the object's `key` (its
 * pathname), never a fetchable URL. The app's own /api/assets/:id route is
 * the only thing allowed to turn a key back into bytes, gated by whatever
 * auth that route enforces.
 */

export interface UploadedObject {
  key: string;
  contentType: string;
  byteSize: number;
}

export async function uploadPrivateObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<UploadedObject> {
  await put(key, body, {
    access: "private",
    contentType,
    addRandomSuffix: false,
    allowOverwrite: false,
  });

  return { key, contentType, byteSize: body.byteLength };
}

export async function readPrivateObject(
  key: string
): Promise<GetBlobResult | null> {
  return get(key, { access: "private" });
}

export function keyframeBlobKey(
  sessionId: string,
  eventId: string,
  sequence: number | null
): string {
  const suffix = sequence === null ? "" : `-${sequence}`;
  return `sessions/${sessionId}/keyframes/${eventId}${suffix}.jpg`;
}
