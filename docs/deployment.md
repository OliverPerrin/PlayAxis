# Production deployment

The live site is [playaxis.netlify.app](https://playaxis.netlify.app). Netlify (frontend) and Koyeb (backend and PostgreSQL) both deploy the `main` branch.

## Configuration

- Netlify uses Node 22, `npm ci` and the committed lockfile. `REACT_APP_API_URL` is blank, so the browser calls `/api` on the same origin and `netlify.toml` proxies it to Koyeb.
- Koyeb holds the database URL, the signing secret and the provider keys. Changing `SECRET_KEY` signs everyone out.
- Koyeb replaces the image command with Uvicorn, so `RUN_MIGRATIONS=1` must stay set. It makes the app upgrade the database on startup.

## Database

- Use normal Alembic upgrades. The production database predates Alembic here and was stamped once at `wkt20250918`; do not stamp it again.
- Back it up before a migration. Rolling the code back should leave newer tables in place, because downgrading would delete what people created.
- The app uses psycopg2 and sets that driver on plain `postgres://` and `postgresql://` URLs. SQLAlchemy 2.1 would otherwise pick psycopg 3.
- Connections are checked before use because the managed database closes idle ones.

## After a release

1. Netlify has published the commit and Koyeb reports it healthy.
2. `/api/v1/healthz` answers. It does not query the database, so also open `/community`, `/clubs` and `/sessions`.
3. Run `python scripts/check_live_api.py` from `backend/` against the live API. `--help` shows how to pass its address.
