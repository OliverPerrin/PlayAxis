"""Request dependencies for identifying the signed-in member."""

from fastapi import Depends, Header, HTTPException
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import email_from_token
from app.crud.user import get_user_by_email
from app.db.session import get_db
from app.models import User

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/token")


def _user_for_token(db: Session, token: str) -> User | None:
    email = email_from_token(token)
    return get_user_by_email(db, email) if email else None


def get_current_user(
    token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)
) -> User:
    user = _user_for_token(db, token)
    if user is None:
        raise HTTPException(
            401,
            "Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def get_optional_user(
    authorization: str | None = Header(None), db: Session = Depends(get_db)
) -> User | None:
    """Identify the member on public routes, which also serve anonymous visitors."""
    scheme, _, token = (authorization or "").partition(" ")
    return _user_for_token(db, token) if scheme.lower() == "bearer" else None
