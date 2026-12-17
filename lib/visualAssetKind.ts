import { VisualAssetKind } from "@prisma/client";

const VALID_KINDS = new Set<string>(Object.values(VisualAssetKind));

/**
 * Ingested events attach keyframes as `rgb_keyframe` by default. A producer
 * may opt into a different VisualAsset.kind (e.g. a thermal frame) by
 * setting `fields.visual_kind` to one of the enum values.
 */
export function resolveVisualAssetKind(fields: unknown): VisualAssetKind {
  if (
    fields &&
    typeof fields === "object" &&
    "visual_kind" in fields &&
    typeof (fields as Record<string, unknown>).visual_kind === "string" &&
    VALID_KINDS.has((fields as Record<string, unknown>).visual_kind as string)
  ) {
    return (fields as Record<string, unknown>)
      .visual_kind as VisualAssetKind;
  }
  return VisualAssetKind.rgb_keyframe;
}
