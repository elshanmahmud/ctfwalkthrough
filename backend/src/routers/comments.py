from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from ..auth import get_current_user
from ..database import get_db
from ..models import Comment, Post, User
from ..schemas import CommentCreate, CommentResponse, CommentUpdate

router = APIRouter(prefix="/posts/{post_id}/comments", tags=["comments"])


def _ensure_post_exists(db: Session, post_id: int) -> None:
  exists = db.query(Post.id).filter(Post.id == post_id).first()
  if not exists:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No post found with that ID",
    )


@router.get("", response_model=list[CommentResponse])
def list_comments(post_id: int, db: Session = Depends(get_db)) -> list[Comment]:
  _ensure_post_exists(db, post_id)
  return (
    db.query(Comment)
    .options(joinedload(Comment.user))
    .filter(Comment.post_id == post_id)
    .order_by(Comment.created_at, Comment.id)
    .all()
  )


@router.post("", response_model=CommentResponse, status_code=status.HTTP_201_CREATED)
def create_comment(
  post_id: int,
  payload: CommentCreate,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
) -> Comment:
  _ensure_post_exists(db, post_id)

  new_comment = Comment(
    content=payload.content,
    post_id=post_id,
    user_id=current_user.id,
  )
  db.add(new_comment)
  try:
    db.commit()
  except IntegrityError:
    db.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="The post or user no longer exists",
    )
  db.refresh(new_comment)
  return new_comment


@router.patch("/{comment_id}", response_model=CommentResponse)
def update_comment(
  post_id: int,
  comment_id: int,
  payload: CommentUpdate,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
) -> Comment:
  comment = (
    db.query(Comment)
    .filter(Comment.id == comment_id, Comment.post_id == post_id)
    .first()
  )
  if not comment:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No comment found with that ID for this post",
    )
  if comment.user_id != current_user.id:
    raise HTTPException(
      status_code=status.HTTP_403_FORBIDDEN,
      detail="You can only edit your own comments",
    )
  comment.content = payload.content
  db.commit()
  db.refresh(comment)
  return comment


@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_comment(
  post_id: int,
  comment_id: int,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
) -> None:
  comment = (
    db.query(Comment)
    .filter(Comment.id == comment_id, Comment.post_id == post_id)
    .first()
  )
  if not comment:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No comment found with that ID for this post",
    )
  if current_user.role != "admin" and comment.user_id != current_user.id:
    raise HTTPException(
      status_code=status.HTTP_403_FORBIDDEN,
      detail="You can only delete your own comments",
    )
  db.delete(comment)
  db.commit()
