# Smart Žnjan

A working prototype of a single app for running one city district — Žnjan in Split.
Parking, sports courts, municipal issue reports, street lighting, irrigation and a
loyalty scheme, split across the three groups of people who actually touch them:
residents, the municipal crew, and city administration.

Built for an AI hackathon in Split. The UI is in Croatian; the code and docs are in English.

![Home](docs/screenshots/home.jpg)

---

## The idea

City services are usually a pile of disconnected portals. A resident calls one number for
rubbish and a different one for a broken street lamp, the crew gets a spreadsheet, and the
city only finds out what is going on when someone complains loudly enough.

Smart Žnjan puts all of it behind one interface with three views:

| View | Who | What they do |
|---|---|---|
| `citizen` | Residents | Find free parking and pay for it, book a court, report a problem, check when the beach is quiet, spend loyalty points |
| `staff` | Municipal crew | Work a priority-sorted queue of reports, correct the AI when it gets a call wrong, control lighting and irrigation zones |
| `admin` | City administration | KPIs, parking heatmaps, category breakdowns, worst locations, loyalty analytics, system status |

There is no login — a role switcher in the header swaps identity, which is what you want
in a demo and nothing like what you want in production.

## What it does

**Reporting with AI triage.** A resident describes a problem, optionally attaches a photo,
and Claude returns a category, a severity, a priority score from 0 to 100, the responsible
city department, and a one-line summary. The report lands in the crew's queue already
sorted. Every report earns loyalty points, scaled to severity.

![Reporting](docs/screenshots/report.jpg)

**A feedback loop that actually closes.** When the crew hits *Ispravi AI* and corrects a
classification, that correction is stored and injected into the next classification as an
expert example. The offline path uses the same corrections through token matching. It is a
demo-grade loop — in-memory, capped at the last 8 corrections — but the mechanism is real
and visible: the citizen sees "this estimate used N corrections from city experts".

![Staff queue](docs/screenshots/staff-queue.jpg)

**Parking and courts.** Live occupancy per lot, sorting and filtering, payment in euros or
in points at 100 points = 1 €. Courts show real per-hour availability for a chosen day,
with booked and past slots struck through, and overlapping bookings rejected server-side.

**Loyalty.** Points for reporting, booking and paying for parking; spend them back on the
same services. A coach surface summarises the resident's activity and suggests what to do
next with the balance.

**Operations.** Lighting zones with per-zone brightness, auto/manual mode and live power
draw with an estimated cost per night. Irrigation zones with soil moisture, dry-zone
warnings and editable watering schedules.

**Analytics.** A 7×24 parking heatmap, category distribution, and a "worst locations"
ranking scored by weighted severity. The citizen-facing version of the same data answers a
simpler question: when should I come, and where is it a mess.

![Analytics](docs/screenshots/admin-stats.jpg)

## Stack

**Backend** — Python 3.11, FastAPI, SQLAlchemy 2.x, Pydantic v2, SQLite, Anthropic SDK.

**Frontend** — Next.js 15 (App Router), React 19, TypeScript 5.6, Tailwind 3, lucide-react.

**Model** — `claude-sonnet-4-6`, two surfaces, both forced tool use, both with an offline
fallback so the app never hard-depends on an API key.

## Running it

Two terminals: backend on 8081, frontend on 3007. The backend has to be up first — Next
rewrites `/api/*` to it.

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate      # macOS / Linux
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8081
```

The SQLite database and its demo data are created on first start. Nothing else to set up.

For real Claude instead of the offline heuristics, copy `.env.example` to `.env` and put a
key in `ANTHROPIC_API_KEY`. Without a key everything still works — the header shows
*Offline heuristika* instead of *Claude online*, and classifications come from keyword
rules rather than the model.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Then open <http://localhost:3007>.

| Command | |
|---|---|
| `npm run dev` | dev server on 3007 |
| `npm run build` | production build, also type-checks |
| `npm run typecheck` | `tsc --noEmit` only |

### Checks

- <http://127.0.0.1:8081/api/v1/health> → `{"status":"ok","ai":false,...}`
- <http://127.0.0.1:8081/docs> → Swagger, ~20 routes
- A red *Backend nije dostupan* banner in the UI means the API is down; the retry button
  in the banner re-runs the whole load.

## Demo data

The analytics only mean something if the data is recent, so the seeder generates roughly
250 parking events, 40 reports and 50 bookings relative to *today*, with realistic
time-of-day and weekend curves. If the database is older than about 20 hours it
regenerates only its own rows (`iss_h_*`, `le_h_*`, `rsv_h_*` and the three showcase
reports). Anything created through the UI is left alone.

## Layout

```
backend/
  app/
    main.py            app factory, lifespan seeding, /health
    config.py          pydantic-settings, reads .env
    timeutil.py        naive-UTC helpers used everywhere
    api/               users · parking · courts · issues · loyalty · infra · admin · insights
    db/                SQLAlchemy models + session
    engine/            Pydantic schemas + the Claude integration
    seed/demo.py       idempotent demo data with staleness refresh
frontend/
  app/                 App Router pages, one folder per role
  components/          UI kit, shell, nav, toasts, icons
  lib/                 API client, types, hooks, formatting
```

## AI integration

Two tool-use calls, both forced so the response is always structured:

- `classify_issue` — text plus optional base64 image in, `{category, severity, priority_score, suggested_department, summary}` out.
- `loyalty_coach` — user and loyalty history in, `{summary, recommendations, next_milestone_points}` out.

Both are wrapped so that a missing key, a network error or a malformed response falls back
to a deterministic heuristic instead of failing the request. That was a hard requirement:
a demo that dies when the wifi does is not a demo.

## Design

Three colours — black, white, yellow. Green and red appear only where they carry meaning
(resolved, critical), never as decoration. Bricolage Grotesque for display, Instrument Sans
for text, both self-hosted through `next/font`. Dark surfaces are opaque rather than
frosted so text stays readable over the Žnjan photography, shadows are real shadows rather
than glow rings, and there is one deliberate motion moment — the hero photo settling on
arrival — instead of an entrance animation on every card.

Accessibility basics are in: skip link, visible focus rings, `aria-live` toasts, proper
roles on switches, tabs and radio groups, a thumb-reachable bottom bar on phones, and
`prefers-reduced-motion` respected.

## Not done

Deliberate gaps, since this is a prototype and not a product:

- No authentication or authorisation. Role switching is a demo device.
- No real payment provider. Money is a number in SQLite.
- No real sensors. Lighting, irrigation and parking counters are seeded state that the UI
  mutates.
- The AI correction store is in-memory and resets when the backend restarts.
- SQLite and a single process. Fine for a demo, not for a city.

## Possible next steps

Auth with city SSO, a real sensor feed for parking and irrigation, push notifications when
a resident's report changes status, persisting corrections to the database so the feedback
loop survives restarts, and Postgres with proper migrations.
