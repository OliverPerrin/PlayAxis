from dataclasses import astuple, dataclass
from datetime import date


@dataclass(frozen=True)
class LocalSearch:
    """One submitted search for events near a city."""

    city: str
    sport: str = "sports"
    country: str = ""
    tz: str = "Europe/London"
    lat: float | None = None
    lon: float | None = None
    date_from: date | None = None
    date_to: date | None = None

    def cache_text(self) -> str:
        city, sport, country, *rest = astuple(self)
        return ":".join(
            map(str, [city.strip().casefold(), country.casefold(), sport, *rest])
        )
