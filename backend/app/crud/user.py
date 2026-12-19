from sqlalchemy.orm import Session

from app.models import Interest, User


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def get_user_by_name(db: Session, name: str) -> User | None:
    return db.query(User).filter(User.full_name == name).first()


def get_or_create_interest(db: Session, name: str) -> Interest:
    interest = db.query(Interest).filter(Interest.name == name).first()
    if interest is None:
        interest = Interest(name=name)
        db.add(interest)
        db.flush()
    return interest
