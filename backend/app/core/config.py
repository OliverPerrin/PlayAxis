import secrets
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    """Runtime configuration, read from the environment and `backend/.env`."""

    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    DATABASE_URL: str = "sqlite:///./playaxis.db"
    FRONTEND_URL: str | None = None

    # Sessions. Without a configured key, sign-ins end when the process restarts.
    SECRET_KEY: str = secrets.token_urlsafe(48)
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    # League feeds
    FOOTBALL_DATA_API_KEY: str | None = None
    BALLDONTLIE_API_KEY: str | None = None
    THESPORTSDB_API_KEY: str | None = None

    # Local event discovery
    TICKETMASTER_API_KEY: str | None = None
    SERPAPI_API_KEY: str | None = None
    LOCAL_SEARCH_MONTHLY_LIMIT: int = 100

    # Streams, weather and places
    TWITCH_CLIENT_ID: str | None = None
    TWITCH_CLIENT_SECRET: str | None = None
    WEATHER_API_URL: str = "https://api.open-meteo.com/v1"
    OVERPASS_API_URL: str | None = None
    PLACE_CACHE_DIR: str = str(BACKEND_DIR / ".cache" / "places")

    # Optional contact form delivery
    CONTACT_RECIPIENT_EMAIL: str | None = None
    CONTACT_SENDER_EMAIL: str | None = None
    CONTACT_SENDER_PASSWORD: str | None = None
    SMTP_HOST: str | None = None
    SMTP_PORT: int | None = None


settings = Settings()
