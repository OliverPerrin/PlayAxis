"""Password hashing and access tokens."""

from datetime import UTC, datetime, timedelta

import jwt
from passlib.context import CryptContext

from app.core.config import settings

_passwords = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    return _passwords.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return _passwords.verify(password, hashed_password)


def create_access_token(email: str) -> str:
    expires = datetime.now(UTC) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    return jwt.encode(
        {"sub": email, "exp": expires},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )


def email_from_token(token: str) -> str | None:
    """Return the account a token was issued to, or None if it is not valid."""
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
    except jwt.InvalidTokenError:
        return None
    return payload.get("sub") or None
