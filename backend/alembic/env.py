import sys
from logging.config import fileConfig
from pathlib import Path

from alembic import context
from sqlalchemy import engine_from_config, pool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import models  # noqa: E402, F401  Registers every table.
from app.core.config import settings  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.url import database_url  # noqa: E402

config = context.config
fileConfig(config.config_file_name)
# The ini parser treats % as interpolation, and passwords can contain it.
config.set_main_option(
    "sqlalchemy.url", database_url(settings.DATABASE_URL).replace("%", "%%")
)

# Tables that no model uses any more. Older databases still have them, so
# autogenerate must not propose dropping them.
RETIRED_TABLES = {"events", "standings_cache"}


def include_object(item, name, type_, reflected, compare_to) -> bool:
    table = name if type_ == "table" else getattr(item, "table", None)
    return getattr(table, "name", table) not in RETIRED_TABLES


def run_migrations_offline() -> None:
    """Render SQL without connecting to a database."""
    context.configure(
        url=config.get_main_option("sqlalchemy.url"),
        target_metadata=Base.metadata,
        include_object=include_object,
        literal_binds=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    engine = engine_from_config(
        config.get_section(config.config_ini_section),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with engine.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=Base.metadata,
            include_object=include_object,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
