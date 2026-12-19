# Architecture

PlayAxis is a React single-page app and a FastAPI backend. The browser only talks to the backend, which owns accounts and shared records and fetches everything else from public data providers.

```text
browser ── Netlify (static build, /api proxy) ── FastAPI on Koyeb ── PostgreSQL
                                                        └── data providers
```

## Backend

```text
backend/
├── app/
│   ├── main.py            application factory, middleware, startup
│   ├── api/v1/endpoints/  one router per resource: HTTP concerns only
│   ├── schemas/           request and response models
│   ├── models/            SQLAlchemy tables
│   ├── crud/              queries shared by more than one endpoint
│   ├── services/          provider adapters and everything built on them
│   │   ├── leagues/       one module per league source, plus the registry
│   │   └── discovery/     local event search
│   ├── core/              settings, security, cache, time
│   └── db/                engine and session
├── alembic/               migrations
├── scripts/               read-only smoke check against a running API
└── tests/
```

**Leagues.** Each module in `services/leagues` turns one provider's payload into the shared fixture and table shapes in `common.py`. `registry.py` maps a league key to its adapter, so adding a league means one adapter and one registry entry. `services/catalogue.py` merges every league into the searchable calendar and reports any league that could not be reached.

**Outbound requests.** `services/provider_http.py` shares one connection pool for the life of the app. `core/cache.py` gives each key a single in-flight request, so twenty visitors opening the same page cause one upstream call. `services/pacing.py` spaces calls to providers with a per-minute limit. `services/snapshots.py` keeps slow results in the database so they survive a restart.

These caches and queues live in one process. Running several backend instances would need a shared rate limiter for the same credentials.

**Queries.** The community, clubs, sessions and goals lists load related records in batches. `tests/test_query_performance.py` fails if one of them starts querying per row.

## Frontend

```text
frontend/src/
├── App.js, routes.js   providers, and every path with its page
├── api/                request client, then one module per area of the API
├── pages/              one component per route
├── components/
│   ├── ui/             shared building blocks
│   ├── layout/         top bar, section menus, tab bar, dialogs, footer
│   └── …               components grouped by feature: events, map, training, …
├── contexts/           account, device preferences, theme
├── hooks/              loading, saving, location and stored state
├── utils/              pure helpers for dates, units, links and training
├── styles/             stylesheets, described in design.md
└── testing/            test helper that opens the app at a route
```

**Navigation.** `components/layout/navigation.js` is the only list of sections and destinations. The top bar, section menus, tab bar, feature finder and footer all read it.

**Requests.** `api/client.js` deduplicates concurrent reads, keeps short caches per account and drops related entries after a change. A response that was already in flight when something changed cannot refill the cache. `hooks/useResource.js` ignores answers to outdated queries and keeps current content visible while refreshing. `hooks/useAction.js` covers the busy and error states of a save.

**Loading.** Pages and the map library load on demand. The overview asks for one fixture per league (`/events?highlights=true`) instead of the full calendar.

**Maps.** Places and events are separate layers. An item without precise coordinates stays in the list and is never drawn at a guessed position.

## API

Paths are relative to `/api/v1`. Interactive documentation is served at `/docs`.

### Public

| Route | Returns |
| --- | --- |
| `GET /healthz` | Version and database kind, also served at the root |
| `GET /sports` | Supported leagues with source and coverage |
| `GET /sports/{league}` | Upcoming and recent fixtures |
| `GET /sports/{league}/standings` | Tables, described in [standings](standings.md) |
| `GET /sports/teams/search?q=` | Team directory search |
| `GET /sports/teams/{id}`, `GET /sports/teams/{id}/events` | Team details and upcoming events |
| `GET /events`, `GET /events/{id}` | Filterable, paginated fixture calendar and event detail |
| `GET /discovery/events` | Local events by city, activity and date |
| `GET /places` | Mapped sports places around a point |
| `GET /locations?q=`, `GET /weather` | City lookup and forecast |
| `GET /streams?category=` | Live sport, esports or chess broadcasts |
| `GET /athletes/{sport}`, `POST /athletes/compare` | Historical performances and a comparison with your own |
| `GET /community` | Posts and comments |
| `GET /clubs`, `GET /clubs/{id}` | Groups; member names are only shown to members |
| `GET /sessions`, `GET /sessions/{id}` | Upcoming community sessions |
| `POST /contact` | Sends a message when SMTP is configured; the site itself prepares an email draft |

### Signed in

| Route | Purpose |
| --- | --- |
| `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | Accounts. `POST /auth/token` is the form login used by `/docs` |
| `GET`, `PUT /users/me`, `POST /users/me/interests` | Profile and interests |
| `GET /users/me/export` | Everything the account owns, without password or tokens |
| `GET`, `POST /workouts`, and `GET`, `PUT`, `DELETE /workouts/{id}` | Private activity journal |
| `GET`, `POST /goals`, `DELETE /goals/{id}` | Weekly and monthly targets with progress |
| `GET /recommendations` | Suggestions from interests and recorded activity |
| `POST /clubs`, `DELETE /clubs/{id}`, `POST /clubs/{id}/membership` | Run, join or leave a group |
| `POST /sessions`, `DELETE /sessions/{id}`, `POST /sessions/{id}/rsvp` | Organise, cancel or join a session |
| `POST /community`, `DELETE /community/{id}` | Publish or remove a post |
| `POST /community/{id}/like`, `POST /community/{id}/comments` | Reactions and comments |

## Behaviour worth knowing

- Workout times are stored in UTC. Editing one field leaves the original precision of the others alone.
- Goal periods follow the visitor's timezone.
- Deleting a club keeps its sessions as independent plans. Cancelling a session removes its RSVPs. Nobody is emailed.
- The sign-in token, theme, units, city, saved items, followed teams and a running timer are stored in the browser and do not sync between devices.
