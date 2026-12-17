/**
 * Handshake with the glasses realtime app's research-session gate.
 *
 * This module only ever talks to the realtime app over HTTPS via
 * REALTIME_APP_URL / RESEARCH_SESSION_SHARED_SECRET — it does not import
 * from, or assume anything about, the realtime app's source.
 */

interface StartResearchSessionBody {
  active: true;
  session_id: string;
  token: string;
  ttl_sec: number;
}

interface EndResearchSessionBody {
  active: false;
}

async function postResearchSession(
  body: StartResearchSessionBody | EndResearchSessionBody
): Promise<void> {
  const baseUrl = process.env.REALTIME_APP_URL;
  const sharedSecret = process.env.RESEARCH_SESSION_SHARED_SECRET;

  if (!baseUrl || !sharedSecret) {
    throw new Error(
      "REALTIME_APP_URL and RESEARCH_SESSION_SHARED_SECRET must be set"
    );
  }

  const res = await fetch(
    `${baseUrl.replace(/\/+$/, "")}/internal/research-session`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Research-Shared-Secret": sharedSecret,
      },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(
      `realtime app research-session handshake failed: ${res.status} ${text}`
    );
  }
}

export async function activateResearchSession(params: {
  sessionId: string;
  token: string;
  ttlSec: number;
}): Promise<void> {
  await postResearchSession({
    active: true,
    session_id: params.sessionId,
    token: params.token,
    ttl_sec: params.ttlSec,
  });
}

export async function deactivateResearchSession(): Promise<void> {
  await postResearchSession({ active: false });
}
