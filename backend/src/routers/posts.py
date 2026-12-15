from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Query as SQLQuery, Session

from ..auth import get_optional_current_user, require_admin
from ..database import get_db
from ..models import Post, User
from ..schemas import PostCategory, PostCreate, PostDifficulty, PostResponse, PostUpdate

router = APIRouter(prefix="/posts", tags=["posts"])


def _is_admin(current_user: User | None) -> bool:
    return current_user is not None and current_user.role == "admin"


def _get_post_or_404(db: Session, post_id: int) -> Post:
    post = db.query(Post).filter(Post.id == post_id).first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No post found with that ID",
        )
    return post


def _filtered_posts(
    db: Session,
    category: PostCategory | None,
    difficulty: PostDifficulty | None,
    tag: str | None,
    sort: str,
    current_user: User | None,
) -> SQLQuery[Post]:
    query = db.query(Post)
    if not _is_admin(current_user):
        query = query.filter(Post.is_published.is_(True))
    if category:
        query = query.filter(Post.category == category)
    if difficulty:
        query = query.filter(Post.difficulty == difficulty)
    if tag:
        cleaned_tag = tag.strip()
        if cleaned_tag:
            query = query.filter(Post.tags.contains([cleaned_tag]))
    if sort == "views":
        return query.order_by(Post.views.desc(), Post.created_at.desc(), Post.id.desc())
    return query.order_by(Post.created_at.desc(), Post.id.desc())


@router.get("", response_model=list[PostResponse])
def list_posts(
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    category: PostCategory | None = None,
    difficulty: PostDifficulty | None = None,
    tag: str | None = Query(None, min_length=1, max_length=40),
    sort: str = Query("newest", pattern="^(newest|views)$"),
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> list[Post]:
    return (
        _filtered_posts(db, category, difficulty, tag, sort, current_user)
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/search", response_model=list[PostResponse])
def search_posts(
    q: str = Query(..., min_length=1),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    category: PostCategory | None = None,
    difficulty: PostDifficulty | None = None,
    tag: str | None = Query(None, min_length=1, max_length=40),
    sort: str = Query("newest", pattern="^(newest|views)$"),
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> list[Post]:
    cleaned = q.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Search query cannot be blank",
        )

    pattern = f"%{cleaned}%"
    return (
        _filtered_posts(db, category, difficulty, tag, sort, current_user)
        .filter(
            or_(
                Post.slug.ilike(pattern),
                Post.title.ilike(pattern),
                Post.summary.ilike(pattern),
            )
        )
        .offset(offset)
        .limit(limit)
        .all()
    )


@router.get("/{slug}", response_model=PostResponse)
def get_post_by_slug(
    slug: str,
    current_user: User | None = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
) -> Post:
    query = db.query(Post).filter(Post.slug == slug)
    if not _is_admin(current_user):
        query = query.filter(Post.is_published.is_(True))
    post = query.first()
    if not post:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No post found with that slug",
        )
    post.views = (post.views or 0) + 1
    db.commit()
    db.refresh(post)
    return post


@router.post(
    "",
    response_model=PostResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_post(payload: PostCreate, db: Session = Depends(get_db)) -> Post:
    new_post = Post(
        title=payload.title,
        slug=payload.slug,
        summary=payload.summary,
        content=payload.content,
        category=payload.category,
        difficulty=payload.difficulty,
        tags=payload.tags,
        is_published=payload.is_published,
    )
    db.add(new_post)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A post with this slug already exists",
        )
    db.refresh(new_post)
    return new_post


@router.patch(
    "/{post_id}",
    response_model=PostResponse,
    dependencies=[Depends(require_admin)],
)
def update_post(
    post_id: int,
    payload: PostUpdate,
    db: Session = Depends(get_db),
) -> Post:
    post = _get_post_or_404(db, post_id)
    updates = payload.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(post, field, value)

    if not updates:
        return post

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A post with this slug already exists",
        )
    db.refresh(post)
    return post


@router.delete(
    "/{post_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_post(post_id: int, db: Session = Depends(get_db)) -> None:
    post = _get_post_or_404(db, post_id)
    db.delete(post)
    db.commit()