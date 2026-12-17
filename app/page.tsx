import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function fmt(dt: Date | null): string {
  if (!dt) return "—";
  return dt.toISOString().replace("T", " ").replace(/\.\d+Z$/, "Z");
}

export default async function SessionsPage() {
  const sessions = await prisma.session.findMany({
    orderBy: { startedAt: "desc" },
    include: {
      participant: true,
      _count: { select: { turns: true, events: true } },
    },
    take: 100,
  });

  return (
    <div className="flex flex-col flex-1">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h1 className="text-sm font-semibold">Sessions</h1>
        <Link
          href="/live"
          className="rounded bg-accent px-3 py-1 text-xs font-medium text-white hover:bg-accent/90"
        >
          + New / Live control
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-border text-fg-dim">
              <th className="px-4 py-2 font-medium">Status</th>
              <th className="px-4 py-2 font-medium">ID</th>
              <th className="px-4 py-2 font-medium">Participant</th>
              <th className="px-4 py-2 font-medium">Label</th>
              <th className="px-4 py-2 font-medium">Started</th>
              <th className="px-4 py-2 font-medium">Ended</th>
              <th className="px-4 py-2 font-medium">Turns</th>
              <th className="px-4 py-2 font-medium">Events</th>
              <th className="px-4 py-2 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((s) => (
              <tr
                key={s.id}
                className="border-b border-border/60 hover:bg-bg-raised"
              >
                <td className="px-4 py-2">
                  {s.endedAt ? (
                    <span className="text-fg-dim">ended</span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-green">
                      <span className="h-1.5 w-1.5 rounded-full bg-green" />
                      active
                    </span>
                  )}
                </td>
                <td className="mono px-4 py-2 text-fg-muted">
                  {s.id.slice(0, 8)}
                </td>
                <td className="px-4 py-2">{s.participant?.code ?? "—"}</td>
                <td className="px-4 py-2">{s.label ?? "—"}</td>
                <td className="mono px-4 py-2 text-fg-muted">
                  {fmt(s.startedAt)}
                </td>
                <td className="mono px-4 py-2 text-fg-muted">
                  {fmt(s.endedAt)}
                </td>
                <td className="mono px-4 py-2">{s._count.turns}</td>
                <td className="mono px-4 py-2">{s._count.events}</td>
                <td className="px-4 py-2 text-right">
                  <Link
                    href={`/sessions/${s.id}/review`}
                    className="text-accent hover:underline"
                  >
                    Review →
                  </Link>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan={9} className="px-4 py-8 text-center text-fg-dim">
                  No sessions yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
