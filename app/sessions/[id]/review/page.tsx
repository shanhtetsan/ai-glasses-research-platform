import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { AnnotationForm } from "@/components/AnnotationForm";

export const dynamic = "force-dynamic";

function fmtTime(dt: Date | null): string {
  if (!dt) return "—";
  return dt.toISOString().replace("T", " ").replace(/\.\d+Z$/, "Z");
}

export default async function ReviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const session = await prisma.session.findUnique({
    where: { id },
    include: { participant: true },
  });
  if (!session) notFound();

  const turns = await prisma.turn.findMany({
    where: { sessionId: id },
    orderBy: { turnIndex: "asc" },
    include: {
      visualAssets: { orderBy: { capturedAt: "asc" } },
      annotation: true,
    },
  });

  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-col gap-1 border-b border-border pb-3">
        <h1 className="text-sm font-semibold">
          Session review — {session.label ?? session.id.slice(0, 8)}
        </h1>
        <div className="mono flex gap-4 text-xs text-fg-dim">
          <span>{session.id}</span>
          <span>participant: {session.participant?.code ?? "—"}</span>
          <span>started: {fmtTime(session.startedAt)}</span>
          <span>ended: {fmtTime(session.endedAt)}</span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {turns.map((turn) => {
          const keyframe = turn.visualAssets.find(
            (a) => a.kind === "rgb_keyframe"
          );
          const thermal = turn.visualAssets.find((a) =>
            a.kind.startsWith("thermal")
          );

          return (
            <div
              key={turn.id}
              className="flex gap-4 rounded border border-border bg-bg-raised p-4"
            >
              <div className="flex w-40 shrink-0 flex-col gap-2">
                {keyframe ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/assets/${keyframe.id}`}
                    alt="keyframe"
                    className="w-full rounded border border-border object-cover"
                  />
                ) : (
                  <div className="flex h-24 w-full items-center justify-center rounded border border-dashed border-border text-xs text-fg-dim">
                    no keyframe
                  </div>
                )}
                {thermal && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={`/api/assets/${thermal.id}`}
                    alt="thermal"
                    className="w-full rounded border border-border object-cover"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col gap-2">
                <div className="mono flex items-center gap-3 text-xs text-fg-dim">
                  <span>turn #{turn.turnIndex}</span>
                  <span>user: {fmtTime(turn.userTurnAt)}</span>
                  <span>ai: {fmtTime(turn.aiResponseAt)}</span>
                  {turn.latencyMs !== null && (
                    <span className="text-accent">
                      latency: {turn.latencyMs}ms
                    </span>
                  )}
                </div>
                <div className="text-xs">
                  <span className="text-fg-dim">user: </span>
                  {turn.userTranscript ?? "—"}
                </div>
                <div className="text-xs">
                  <span className="text-fg-dim">ai: </span>
                  {turn.aiTranscript ?? "—"}
                </div>

                <AnnotationForm
                  turnId={turn.id}
                  initialOutcome={turn.annotation?.outcome ?? null}
                  initialCategory={turn.annotation?.category ?? null}
                  initialContributingFactor={
                    turn.annotation?.contributingFactor ?? null
                  }
                  initialNotes={turn.annotation?.notes ?? null}
                />
              </div>
            </div>
          );
        })}

        {turns.length === 0 && (
          <p className="text-xs text-fg-dim">No turns recorded for this session.</p>
        )}
      </div>
    </div>
  );
}
