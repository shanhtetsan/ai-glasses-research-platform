"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

interface Participant {
  code: string;
}

interface Session {
  id: string;
  label: string | null;
  token: string;
  startedAt: string;
  endedAt: string | null;
  participant: Participant | null;
}

interface Test {
  id: string;
  sessionId: string;
  label: string | null;
  startedAt: string;
  endedAt: string | null;
}

function fmtTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toISOString().replace("T", " ").replace(/\.\d+Z$/, "Z");
}

export default function LivePage() {
  const [session, setSession] = useState<Session | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [latestEventAt, setLatestEventAt] = useState<string | null>(null);
  const [now, setNow] = useState(0);

  const [participantCode, setParticipantCode] = useState("");
  const [sessionLabel, setSessionLabel] = useState("");
  const [testLabel, setTestLabel] = useState("");
  const [flagNote, setFlagNote] = useState("");
  const [flaggedAt, setFlaggedAt] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  const refreshDetail = useCallback(async (sessionId: string) => {
    const res = await fetch(`/api/sessions/${sessionId}`, { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    setSession(data.session);
    setLatestEventAt(data.latest_event_at);
    const openTest = (data.session.tests as Test[] | undefined)?.find(
      (t) => !t.endedAt
    );
    setTest(openTest ?? null);
  }, []);

  useEffect(() => {
    (async () => {
      const res = await fetch("/api/sessions", { cache: "no-store" });
      const data = await res.json();
      const active = (data.sessions as Session[]).find((s) => !s.endedAt);
      if (active) {
        await refreshDetail(active.id);
      }
      setLoaded(true);
    })();
  }, [refreshDetail]);

  useEffect(() => {
    if (!session) return;
    const id = setInterval(() => refreshDetail(session.id), 3000);
    return () => clearInterval(id);
  }, [session, refreshDetail]);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const captureStatus = useMemo(() => {
    if (!session) return { label: "NO SESSION", color: "bg-fg-dim" };
    if (!latestEventAt) return { label: "NO DATA", color: "bg-fg-dim" };
    if (now === 0) return { label: "…", color: "bg-fg-dim" };
    const ageMs = now - new Date(latestEventAt).getTime();
    if (ageMs < 5000) return { label: "LIVE", color: "bg-green" };
    if (ageMs < 15000) return { label: "SLOW", color: "bg-amber" };
    return { label: "STALE", color: "bg-red" };
  }, [session, latestEventAt, now]);

  async function startSession() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participant_code: participantCode || undefined,
          label: sessionLabel || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed to start session");
      setSession(data.session);
      setLatestEventAt(null);
      setTest(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function endSession() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${session.id}/end`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed to end session");
      setSession(null);
      setTest(null);
      setLatestEventAt(null);
      setParticipantCode("");
      setSessionLabel("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function startTest() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/tests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: session.id, label: testLabel || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed to start test");
      setTest(data.test);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function endTest() {
    if (!test) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/tests/${test.id}/end`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed to end test");
      setTest(null);
      setTestLabel("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function flagEvent() {
    if (!session) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/sessions/${session.id}/flag`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: flagNote || undefined }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "failed to flag event");
      setFlaggedAt(data.event.occurredAt);
      setFlagNote("");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  if (!loaded) {
    return <div className="p-4 text-fg-dim text-sm">Loading…</div>;
  }

  return (
    <div className="flex flex-col gap-4 p-4 max-w-2xl">
      <div className="flex items-center gap-2 rounded border border-border bg-bg-raised px-3 py-2">
        <span className={`h-2 w-2 rounded-full ${captureStatus.color}`} />
        <span className="mono text-xs font-medium">{captureStatus.label}</span>
        <span className="mono text-xs text-fg-dim">
          last event: {fmtTime(latestEventAt)}
        </span>
      </div>

      {error && (
        <div className="rounded border border-red/40 bg-red/10 px-3 py-2 text-xs text-red">
          {error}
        </div>
      )}

      <section className="flex flex-col gap-3 rounded border border-border bg-bg-raised p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Session
        </h2>
        {!session ? (
          <div className="flex flex-col gap-2">
            <input
              placeholder="participant code (optional)"
              value={participantCode}
              onChange={(e) => setParticipantCode(e.target.value)}
            />
            <input
              placeholder="session label (optional)"
              value={sessionLabel}
              onChange={(e) => setSessionLabel(e.target.value)}
            />
            <button
              onClick={startSession}
              disabled={busy}
              className="self-start rounded bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent/90"
            >
              Start Session
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1 text-xs">
            <div className="flex gap-2">
              <span className="text-fg-dim w-24">id</span>
              <span className="mono">{session.id}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-fg-dim w-24">participant</span>
              <span>{session.participant?.code ?? "—"}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-fg-dim w-24">started</span>
              <span className="mono">{fmtTime(session.startedAt)}</span>
            </div>
            <button
              onClick={endSession}
              disabled={busy}
              className="mt-2 self-start rounded border border-red/50 px-3 py-1.5 text-xs font-medium text-red hover:bg-red/10"
            >
              End Session
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded border border-border bg-bg-raised p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Test
        </h2>
        {!session ? (
          <p className="text-xs text-fg-dim">Start a session first.</p>
        ) : !test ? (
          <div className="flex flex-col gap-2">
            <input
              placeholder="test label (optional)"
              value={testLabel}
              onChange={(e) => setTestLabel(e.target.value)}
            />
            <button
              onClick={startTest}
              disabled={busy}
              className="self-start rounded bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent/90"
            >
              Start Test
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1 text-xs">
            <div className="flex gap-2">
              <span className="text-fg-dim w-24">label</span>
              <span>{test.label ?? "—"}</span>
            </div>
            <div className="flex gap-2">
              <span className="text-fg-dim w-24">started</span>
              <span className="mono">{fmtTime(test.startedAt)}</span>
            </div>
            <button
              onClick={endTest}
              disabled={busy}
              className="mt-2 self-start rounded border border-red/50 px-3 py-1.5 text-xs font-medium text-red hover:bg-red/10"
            >
              End Test
            </button>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded border border-border bg-bg-raised p-4">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
          Flag
        </h2>
        <div className="flex gap-2">
          <input
            placeholder="note (optional)"
            value={flagNote}
            onChange={(e) => setFlagNote(e.target.value)}
            className="flex-1"
          />
          <button
            onClick={flagEvent}
            disabled={busy || !session}
            className="rounded bg-amber px-3 py-1.5 text-xs font-medium text-black hover:bg-amber/90"
          >
            Flag Event
          </button>
        </div>
        {flaggedAt && (
          <p className="mono text-xs text-fg-dim">flagged at {fmtTime(flaggedAt)}</p>
        )}
      </section>
    </div>
  );
}
