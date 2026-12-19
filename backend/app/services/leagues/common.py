"""Shapes shared by every league adapter."""

from datetime import datetime

from app.core.time import as_utc, timestamp, utc_now


def event(id, name, sport, start=None, **details) -> dict:
    return {
        "id": str(id),
        "name": name,
        "title": name,
        "sport": sport,
        "start": start,
        **details,
    }


def match(id, home, away, sport, start=None, **details) -> dict:
    return event(
        id,
        f"{home} vs {away}",
        sport,
        start,
        home_team=home,
        away_team=away,
        **details,
    )


def standings_table(
    league, source, name, columns, rows, *, season, coverage, limited=False
) -> dict:
    """One table. Every row is keyed by the names in `columns`."""
    return {
        "sport": league,
        "source": source,
        "season": season,
        "coverage": coverage,
        "limited": limited,
        "updated_at": timestamp(),
        "tables": [{"name": name, "columns": columns, "rows": rows}],
    }


def split_events(events: list[dict]) -> tuple[list[dict], list[dict]]:
    """Separate upcoming events, soonest first, from recent ones, latest first."""
    now = utc_now()
    upcoming, recent = [], []
    for item in events:
        try:
            start = as_utc(
                datetime.fromisoformat((item["start"] or "").replace("Z", "+00:00"))
            )
        except ValueError:
            start = now
        finished = item.get("completed") or start < now
        (recent if finished else upcoming).append(item)

    def by_start(item):
        return item["start"] or ""

    return sorted(upcoming, key=by_start), sorted(recent, key=by_start, reverse=True)
