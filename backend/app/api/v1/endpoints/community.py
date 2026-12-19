from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, get_optional_user
from app.core.time import as_utc
from app.crud.membership import membership_totals
from app.db.session import get_db
from app.models import CommunityComment, CommunityLike, CommunityPost, User
from app.schemas.community import CommentIn, PostIn

router = APIRouter()


def comments_by_post(db: Session, post_ids: list[int]) -> dict[int, list[dict]]:
    comments = defaultdict(list)
    if not post_ids:
        return comments
    rows = (
        db.query(CommunityComment, User.full_name)
        .join(User, CommunityComment.user_id == User.id)
        .filter(CommunityComment.post_id.in_(post_ids))
        .order_by(CommunityComment.created_at, CommunityComment.id)
    )
    for comment, author in rows:
        comments[comment.post_id].append(
            {
                "id": comment.id,
                "author": author or "Member",
                "content": comment.content,
                "created_at": as_utc(comment.created_at),
            }
        )
    return comments


def find_post(post_id: int, db: Session = Depends(get_db)) -> CommunityPost:
    post = db.get(CommunityPost, post_id)
    if post is None:
        raise HTTPException(404, "Post not found")
    return post


@router.get("")
def feed(
    limit: int = Query(30, ge=1, le=100),
    skip: int = Query(0, ge=0),
    db: Session = Depends(get_db),
    user: User | None = Depends(get_optional_user),
):
    # One extra row reveals whether another page exists.
    rows = (
        db.query(CommunityPost, User.full_name)
        .join(User, CommunityPost.user_id == User.id)
        .order_by(CommunityPost.created_at.desc(), CommunityPost.id.desc())
        .offset(skip)
        .limit(limit + 1)
        .all()
    )
    page = rows[:limit]
    post_ids = [post.id for post, _ in page]
    likes = membership_totals(db, CommunityLike.post_id, post_ids, user)
    comments = comments_by_post(db, post_ids)
    posts = []
    for post, author in page:
        like_count, liked = likes.get(post.id, (0, False))
        posts.append(
            {
                "id": post.id,
                "author": author or "Member",
                "content": post.content,
                "sport": post.sport,
                "created_at": as_utc(post.created_at),
                "own": bool(user and post.user_id == user.id),
                "likes": like_count,
                "liked": liked,
                "comments": comments[post.id],
            }
        )
    return {"posts": posts, "has_more": len(rows) > limit, "skip": skip}


@router.post("", status_code=201)
def create_post(
    body: PostIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    post = CommunityPost(user_id=user.id, **body.model_dump())
    db.add(post)
    db.commit()
    return {"id": post.id}


@router.delete("/{post_id}")
def delete_post(
    user: User = Depends(get_current_user),
    post: CommunityPost = Depends(find_post),
    db: Session = Depends(get_db),
):
    if post.user_id != user.id:
        raise HTTPException(404, "Post not found")
    db.query(CommunityLike).filter_by(post_id=post.id).delete()
    db.query(CommunityComment).filter_by(post_id=post.id).delete()
    db.delete(post)
    db.commit()
    return {"deleted": True}


@router.post("/{post_id}/like")
def toggle_like(
    user: User = Depends(get_current_user),
    post: CommunityPost = Depends(find_post),
    db: Session = Depends(get_db),
):
    like = db.query(CommunityLike).filter_by(user_id=user.id, post_id=post.id).first()
    if like:
        db.delete(like)
    else:
        db.add(CommunityLike(user_id=user.id, post_id=post.id))
    db.commit()
    return {"liked": like is None}


@router.post("/{post_id}/comments", status_code=201)
def create_comment(
    body: CommentIn,
    user: User = Depends(get_current_user),
    post: CommunityPost = Depends(find_post),
    db: Session = Depends(get_db),
):
    db.add(CommunityComment(user_id=user.id, post_id=post.id, content=body.content))
    db.commit()
    return {"ok": True}
