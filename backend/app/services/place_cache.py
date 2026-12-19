"""Last good place results on disk, bounded and independent of any account."""

import hashlib
import json
import os
import tempfile
import time
from pathlib import Path

from app.core.config import settings

MAX_AGE_SECONDS = 86_400
MAX_RECORDS = 128


def _path(key: str) -> Path:
    name = hashlib.sha256(key.encode()).hexdigest()
    return Path(settings.PLACE_CACHE_DIR) / f"{name}.json"


def read(key: str) -> tuple[dict, float] | None:
    """Return the saved result and its age in seconds."""
    try:
        record = json.loads(_path(key).read_text())
        age = time.time() - record["saved_at"]
        usable = isinstance(record["data"].get("places"), list)
        if usable and 0 <= age <= MAX_AGE_SECONDS:
            return record["data"], age
    except (OSError, ValueError, KeyError, TypeError):
        pass
    return None


def write(key: str, data: dict) -> None:
    target = _path(key)
    temporary = None
    try:
        target.parent.mkdir(parents=True, exist_ok=True)
        # Replacing in one step means a reader never sees half a file.
        with tempfile.NamedTemporaryFile(
            mode="w", dir=target.parent, suffix=".tmp", delete=False
        ) as output:
            temporary = Path(output.name)
            json.dump({"saved_at": time.time(), "data": data}, output)
        os.replace(temporary, target)
        _prune(target.parent)
    except OSError:
        # A read-only disk must not fail a successful provider response.
        pass
    finally:
        if temporary:
            temporary.unlink(missing_ok=True)


def _prune(folder: Path) -> None:
    newest_first = sorted(
        folder.glob("*.json"), key=lambda path: path.stat().st_mtime, reverse=True
    )
    oldest_allowed = time.time() - MAX_AGE_SECONDS
    for index, path in enumerate(newest_first):
        if index >= MAX_RECORDS or path.stat().st_mtime < oldest_allowed:
            path.unlink(missing_ok=True)
