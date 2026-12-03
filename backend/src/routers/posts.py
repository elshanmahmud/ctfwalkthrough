from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import require_admin
from ..database import get_db
from ..models import Post
from ..schemas import PostCreate, PostResponse, PostUpdate

router = APIRouter(prefix="/posts", tags=["posts"])


def _get_post_or_404(db: Session, post_id: int) -> Post:
  post = db.query(Post).filter(Post.id == post_id).first()
  if not post:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No post found with that ID",
    )
  return post


@router.get("", response_model=list[PostResponse])
def list_posts(
  limit: int = Query(50, ge=1, le=200),
  offset: int = Query(0, ge=0),
  db: Session = Depends(get_db),
) -> list[Post]:
  return (
    db.query(Post)
    .order_by(Post.created_at.desc(), Post.id.desc())
    .offset(offset)
    .limit(limit)
    .all()
  )


@router.get("/search", response_model=list[PostResponse])
def search_posts(
  q: str = Query(..., min_length=1),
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
    db.query(Post)
    .filter(
      or_(
        Post.slug.ilike(pattern),
        Post.title.ilike(pattern),
        Post.summary.ilike(pattern),
      )
    )
    .order_by(Post.created_at.desc(), Post.id.desc())
    .all()
  )


@router.get("/{slug}", response_model=PostResponse)
def get_post_by_slug(slug: str, db: Session = Depends(get_db)) -> Post:
  post = db.query(Post).filter(Post.slug == slug).first()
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
  for field, value in payload.model_dump(exclude_unset=True).items():
    setattr(post, field, value)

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
