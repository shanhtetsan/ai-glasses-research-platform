# AI Glasses Research Platform

A Next.js + Postgres dashboard for running and reviewing user studies of
[AI smart glasses for blind and low-vision users](https://github.com/shanhtetsan/ai-glasses-research)
(NSF-funded research at BMCC, CUNY).

A researcher starts a session, watches whether data from the glasses is still
arriving, and afterwards reviews each question the participant asked and each
answer the AI gave, with timing and camera keyframes, and tags what went wrong.

## Screenshots

Shown with sample test data (no participant data).

**Sessions** — every session, its status, and how many turns and events it captured.
![Sessions list](docs/screenshots/sessions.png)

**Live control** — start/end a session and a test, flag a moment, and see whether data is still arriving.
![Live control page](docs/screenshots/live.png)

**Review** — each question and answer with its latency, annotated by the researcher.
![Session review page](docs/screenshots/review.png)

## How it fits together

```
 glasses (ESP32) ──WebSocket──▶ realtime backend (FastAPI on Fly.io) ──▶ Gemini Live
                                        │
                                        │  batched events, Bearer token
                                        ▼
                         this app:  POST /api/ingest  (Next.js on Vercel)
                                        │
                     ┌──────────────────┴──────────────────┐
                     ▼                                     ▼
          Postgres (Neon, via Prisma)            private blob storage
          sessions, turns, events, notes         camera keyframes (JPEG)
```

1. **Start session.** `POST /api/sessions` creates a session with a random token,
   then tells the realtime backend to start exporting (shared-secret handshake).
   If the handshake fails, the session row is deleted, so the two systems never disagree.
2. **Ingest.** The backend posts batches of events. A `USER_TURN` opens a *turn*,
   the next `AI_RESPONSE` closes it and records the latency.
3. **Watch live.** `/live` shows **LIVE / SLOW / STALE** from the age of the last event.
4. **Review.** `/sessions/:id/review` lists every turn with transcripts, latency and
   keyframes, plus a form to annotate outcome, category and contributing factor.

## Frontend (React 19, Next.js App Router)

| Page | What it does |
|---|---|
| `/` | Server component: lists recent sessions straight from Postgres |
| `/live` | Client component: start/end session and test, flag moments, live capture status |
| `/sessions/:id/review` | Server component: turns + keyframes, with a client `AnnotationForm` per turn |

The `/live` status:
- One effect polls `GET /api/sessions/:id` every 3 s while a session is open (cleared on unmount).
- One effect ticks a clock every second.
- `useMemo` turns "age of the last event" into **LIVE** (< 5 s), **SLOW** (< 15 s) or **STALE**.

All form inputs are controlled; a `busy` flag disables buttons during requests and errors are shown inline.

## Backend (Next.js route handlers)

| Route | Purpose |
|---|---|
| `POST /api/sessions` · `GET /api/sessions` | start a session (with handshake) · list sessions |
| `GET /api/sessions/:id` | session detail + `latest_event_at` for the live status |
| `POST /api/sessions/:id/end` · `/flag` | end a session · mark a moment during a test |
| `POST /api/tests` · `/api/tests/:id/end` | start / end a task within a session |
| `POST /api/ingest` | receive batched events from the realtime backend |
| `GET /api/sessions/:id/turns` | turns for a session |
| `POST /api/turns/:id/annotate` | save the researcher's annotation for a turn |
| `GET /api/assets/:id` | stream a private keyframe image |

`/api/ingest` in detail:
- **Auth:** per-session Bearer token, compared in constant time (`timingSafeEqual`) → `401`.
- **Validation:** request body checked with Zod → `400`; unknown session → `404`.
- **Partial success:** each event is written on its own; the response is `202` with a result per event.
- **Images:** keyframes go to private blob storage; Postgres stores only the key, type and size.

## Data model (Prisma, 11 tables)

`Participant` → `Session` → `Test` → `Turn` → `Event`, plus `VisualAsset` (keyframes),
`ResearchAnnotation` (one per turn), and health/perception sample tables.
Event details are stored as JSONB, so new fields from the glasses need no migration.

## What happened next, and why

Live HTTP export has a weakness that matters for this study: when the network is
bad, a failed batch is dropped so the glasses' live audio never stalls. Bad networks are
exactly what the study measures. So real participant sessions moved to an
append-only recorder inside the realtime backend (write to disk first, upload after
the session, with retries). This app remains the reference for the dashboard, schema
and ingest design.

## What I'd change

- Make ingest **idempotent**: send an event id from the backend and skip duplicates, so retries can't double-write.
- Poll by `session.id` instead of the whole session object, so the interval isn't recreated on every refresh.
- Replace polling with server-sent events or a WebSocket for the live status.
- Put the dashboard pages behind a login (only ingest is authenticated today).

## Run locally

```bash
npm install            # also runs prisma generate
# create .env with the variables below
npx prisma migrate deploy
npm run dev            # http://localhost:3000
```

Environment variables: `DATABASE_URL`, `BLOB_READ_WRITE_TOKEN`, `REALTIME_APP_URL`,
`RESEARCH_SESSION_SHARED_SECRET`, `RESEARCH_SESSION_TTL_SEC` (optional, default 4 h).

## Stack

Next.js 16 (App Router) · React 19 · TypeScript · Tailwind · Prisma 6 · PostgreSQL (Neon) · Zod · Vercel Blob

Built by Shan Htet San (team lead) with Claude Code.
