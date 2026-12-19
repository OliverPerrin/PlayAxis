"""Counts shared by club members, session attendees and post likes."""

from sqlalchemy import case, func
from sqlalchemy.orm import Session

from app.models import User


def membership_totals(
    db: Session, parent_column, parent_ids: list[int], user: User | None
) -> dict[int, tuple[int, bool]]:
    """Map each parent id to its member count and whether `user` is one of them.

    `parent_column` is the membership table's foreign key. One grouped query
    covers a whole page of results without loading individual members.
    """
    if not parent_ids:
        return {}
    membership = parent_column.class_
    is_member = case((membership.user_id == (user.id if user else None), 1), else_=0)
    rows = (
        db.query(parent_column, func.count(membership.id), func.max(is_member))
        .filter(parent_column.in_(parent_ids))
        .group_by(parent_column)
        .all()
    )
    return {parent_id: (count, bool(joined)) for parent_id, count, joined in rows}
