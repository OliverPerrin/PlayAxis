# Setup, providers and hosting

Detailed configuration notes for running and hosting PlayAxis. For a quick local start, see the [README](../README.md).

## Local database

`backend/dev.py` uses a SQLite file, `backend/playaxis.db`, unless `DATABASE_URL` is exported in the shell. A hosted `DATABASE_URL` in `backend/.env` is ignored by this launcher. Other settings are still read from that file.

## Provider configuration

Use [backend/.env.example](../backend/.env.example) as a template. Keys belong in the ignored `backend/.env`, never in frontend code. Restart the backend after changing it.

| Data | Provider | Working coverage and limits |
| --- | --- | --- |
| Premier League | [football-data.org](https://www.football-data.org/coverage) | Full season fixtures and 20-team table. Free scores are delayed; [10 requests/minute](https://docs.football-data.org/general/v4/policies.html). Requires `FOOTBALL_DATA_API_KEY`. |
| Bundesliga | [OpenLigaDB](https://github.com/OpenLigaDB/OpenLigaDB-Samples) | Season fixtures and full table, no key. |
| Formula 1 | [Jolpica F1](https://github.com/jolpica/jolpica-f1/blob/main/docs/README.md) | Calendar, circuit coordinates, driver standings, no key. |
| NFL | [nflverse / Lee Sharpe](https://github.com/nflverse/nfldata/blob/master/DATASETS.md) | Complete season schedule, final scores and division standings. Periodic updates, not live scoring. |
| NBA | [BALLDONTLIE](https://nba.balldontlie.io/) | Current fixtures and complete derived regular-season team records. Free limit 5 requests/minute. Requires `BALLDONTLIE_API_KEY`. |
| MLB and NHL | Official public data endpoints | Upcoming/recent fixtures, source standings and actual source season. These public endpoints have no project-specific availability guarantee. |
| Local organiser events | [Ticketmaster Discovery](https://developer.ticketmaster.com/products-and-docs/apis/discovery-api/v2/) | City/geographic event listings across sport, music and arts, date-window filtering, real venue coordinates, source dates and prices when supplied. Requires `TICKETMASTER_API_KEY`. Default free quota 5,000/day. |
| Broader local discovery | [SerpAPI Google Search](https://serpapi.com/search-api) | Organiser website fallback when Ticketmaster has no matches or is unavailable. These links are separate from dated events and are never plotted as venues. Explicit searches only, cached 24 hours; local monthly cap defaults to 100. The app checks that the configured account is on a free plan. |
| Live broadcasts | [Twitch Helix](https://dev.twitch.tv/docs/api/) | Sport, Counter-Strike, League of Legends and VALORANT, using server-side app credentials. |
| Live chess | [Lichess](https://lichess.org/developers) | Featured channels and embedded boards, no key. |
| Weather and cities | [Open-Meteo](https://open-meteo.com/en/docs), GeoNames | Free hosted use is subject to [non-commercial terms and quotas](https://open-meteo.com/en/pricing). |
| Maps and places | [OpenStreetMap / Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances) | Community-mapped sports places. Attribution and public-service policies apply. |

TheSportsDB remains the free team-directory source and limited fallback where a full feed is unavailable. Its public key has strict sample limits. The site labels samples as samples.

### NBA records

The free NBA provider includes games but not official standings. PlayAxis computes wins, losses and percentages from fully paginated, completed regular-season games. It does not invent official tiebreak ranks.

Records are cached in the database. A cold or expired season can refresh in the background, respecting the five-per-minute quota. The page shows preparation or previously cached data while this runs. If the provider is unavailable, the app does not claim a partial download is complete.

### Local discovery and maps

- Ticketmaster searches use the selected city or a 30 km geographic search, with activity/category and date filters applied before the result limit. Dates use the selected city timezone when available.
- Today, weekend, next-seven-days and custom date filters also apply to community sessions. Generic organiser websites are clearly labelled as not filtered by date.
- Gaming and chess can be selected for logs, goals, groups and sessions. Group/session hosting currently requires a physical city and venue; online matchmaking and tournament standings are not provided.
- Community sessions are distinct from organiser listings. A session has a real host, future start, venue and optional user-selected map point.
- Search results preserve uncertain date text. Unknown times and coordinates are not invented.
- Map layers separate places and events. Nearby event coordinates are filtered to 30 km. Listings without precise coordinates remain available in the list.
- Place searches cover 300 to 5,000 metres and at most 100 mapped objects. Pan and press “Search this area” to make another request.
- Place results have a one-hour cache and a bounded last-good disk fallback, usable for up to 24 hours with a visible saved-data timestamp.
- The Britain/Ireland [Atownsend Overpass instance](https://overpass.atownsend.org.uk/) is a regional fallback. Its non-commercial policy and IPv6 requirement apply. Set `OVERPASS_API_URL` for another suitable service.
- [OpenStreetMap tile rules](https://operations.osmfoundation.org/policies/tiles/) require attribution and ordinary caching. The app does not bulk-download or prefetch maps.

### Strava

PlayAxis does not connect to Strava. Its API [requires the developer to hold a paid subscription](https://developers.strava.com/docs/getting-started/), and PlayAxis only uses free services.

## Hosting your own copy

Set a persistent `DATABASE_URL` (PostgreSQL, or SQLite on a volume), a stable `SECRET_KEY`, `FRONTEND_URL` and any provider keys, then run:

```sh
cd backend
python -m alembic upgrade head
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Docker Compose runs both parts with a named volume for the database. Create `backend/.env` with a generated `SECRET_KEY` first:

```sh
docker compose --env-file backend/.env up --build
```

Point the API proxy in `netlify.toml` at your backend, or set `REACT_APP_API_URL` when building the frontend. It accepts an origin or a full `/api/v1` address. The live site is covered in [deployment](deployment.md).

## Checks

```sh
# Backend, from backend/ with the virtual environment active
python -m pytest -q
ruff check . && black --check .

# Frontend, from frontend/
npm run lint
CI=true npm test
npm run build
```

Tests run offline against temporary databases and never use provider keys. With a backend running, `python scripts/check_live_api.py` checks the real provider responses without writing anything.
