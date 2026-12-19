from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.security import create_access_token, hash_password, verify_password
from app.crud.user import get_user_by_email, get_user_by_name
from app.db.session import get_db
from app.models import User
from app.schemas.auth import LoginIn, RegisterIn, Token, UserOut

router = APIRouter()


def account(user: User) -> dict:
    return {
        "id": user.id,
        "username": (user.full_name or user.email.split("@")[0]).strip(),
        "email": user.email,
    }


def sign_in(db: Session, identifier: str, password: str) -> dict:
    """Issue a token for a member identified by email address or username."""
    identifier = identifier.strip()
    user = get_user_by_email(db, identifier) or get_user_by_name(db, identifier)
    if not user or not verify_password(password, user.hashed_password):
        raise HTTPException(401, "Invalid username/email or password")
    return {"access_token": create_access_token(user.email)}


@router.post("/register", response_model=UserOut)
def register(body: RegisterIn, db: Session = Depends(get_db)):
    if get_user_by_email(db, body.email):
        raise HTTPException(400, "Email already registered")
    if get_user_by_name(db, body.username):
        raise HTTPException(400, "This username is already in use")
    user = User(
        email=body.email,
        hashed_password=hash_password(body.password),
        full_name=body.username,
    )
    db.add(user)
    try:
        db.commit()
    except IntegrityError as exc:
        raise HTTPException(400, "Email already registered") from exc
    return account(user)


@router.post("/login", response_model=Token)
def login(body: LoginIn, db: Session = Depends(get_db)):
    identifier = body.email or body.username
    if not identifier:
        raise HTTPException(400, "Provide username or email")
    return sign_in(db, identifier, body.password)


@router.post("/token", response_model=Token)
def login_form(
    form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)
):
    """OAuth2 form sign-in, used by the interactive API documentation."""
    return sign_in(db, form.username, form.password)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return account(user)
