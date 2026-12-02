from contextlib import asynccontextmanager
import os
from collections.abc import AsyncGenerator
from typing import List
from fastapi import Depends, FastAPI, HTTPException, Query, status
from pydantic import EmailStr, TypeAdapter, ValidationError
from sqlalchemy import or_
from sqlalchemy.orm import Session 
from sqlalchemy.exc import IntegrityError

from .auth import (
  create_access_token,
  get_current_user,
  get_jwt_secret,
  hash_password,
  require_admin,
  verify_password,
)
from .database import Base, SessionLocal, engine, ensure_user_auth_columns, get_db
from .models import Comment, Post, User
from .schemas import (
  CommentCreate,
  CommentResponse,
  LoginRequest,
  PostCreate,
  PostResponse,
  TokenResponse,
  UserCreate,
  UserResponse,
)

Base.metadata.create_all(bind=engine)
ensure_user_auth_columns()

def initialize_bootstrap_admin() -> None:
  get_jwt_secret()
  username = os.getenv("ADMIN_BOOTSTRAP_USERNAME")
  email = os.getenv("ADMIN_BOOTSTRAP_EMAIL")
  password = os.getenv("ADMIN_BOOTSTRAP_PASSWORD")
  if not any((username, email, password)):
    return
  if not all((username, email, password)):
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_USERNAME, ADMIN_BOOTSTRAP_EMAIL, and "
      "ADMIN_BOOTSTRAP_PASSWORD must all be configured"
    )
  username = username.strip()
  if not username:
    raise RuntimeError("ADMIN_BOOTSTRAP_USERNAME cannot be blank")
  try:
    email = str(TypeAdapter(EmailStr).validate_python(email.strip())).lower()
  except ValidationError:
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_EMAIL must be a valid email address"
    ) from None
  if not 8 <= len(password) <= 128:
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_PASSWORD must be between 8 and 128 characters"
    )
  db = SessionLocal()
  try:
    user_by_username = db.query(User).filter(User.username == username).first()
    user_by_email = db.query(User).filter(User.email == email).first()
    if (
      user_by_username is not None
      and user_by_email is not None
      and user_by_username.id != user_by_email.id
    ):
      raise RuntimeError(
        "Bootstrap admin username and email belong to different users"
      )

    admin = user_by_username or user_by_email
    if admin is None:
      admin = User(
        username=username,
        email=email,
        hashed_password=hash_password(password),
        role="admin",
      )
      db.add(admin)
    elif admin.username != username or admin.email not in (None, email):
      raise RuntimeError(
        "Bootstrap admin username and email must match the same existing user"
      )
    else:
      admin.email = email
      if not admin.hashed_password:
        admin.hashed_password = hash_password(password)
      admin.role = "admin"

    db.commit()
  finally:
    db.close()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
  del _app
  initialize_bootstrap_admin()
  yield


app = FastAPI(title="CTF Walkthrough", version="1.0.0", lifespan=lifespan)


@app.get("/")
def read_root():
  return {"message": "backend is live"}

@app.get("/posts", response_model=List[PostResponse])
def get_posts(db: Session = Depends(get_db)):
  posts = db.query(Post).all()
  return posts

@app.get("/post/{slug}", response_model=PostResponse)
def get_post_by_slug(slug: str, db: Session = Depends(get_db)):
  post = db.query(Post).filter(Post.slug == slug).first()
  if not post:
    raise HTTPException(status_code=404, detail="No post found with that slug")
  post.views = Post.views + 1
  db.commit()
  db.refresh(post)
  return post

@app.get("/search", response_model=List[PostResponse])
def search_post(
    q: str = Query(..., min_length=1),
    db: Session = Depends(get_db),
):
  cleaned = q.strip()
  if not cleaned:
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Search query cannot be blank",
    )

  pattern = f"%{cleaned}%"
  posts = (
      db.query(Post)
      .filter(
          or_(
              Post.slug.ilike(pattern),
              Post.title.ilike(pattern),
              Post.summary.ilike(pattern),
          )
      )
      .order_by(Post.created_at.desc())
      .all()
  )
  return posts

@app.post(
  "/posts",
  response_model=PostResponse,
  status_code=status.HTTP_201_CREATED,
  dependencies=[Depends(require_admin)],
)
def create_post(
  post: PostCreate,
  db: Session = Depends(get_db),
):
  existing = db.query(Post).filter(Post.slug == post.slug).first()
  if existing:
    raise HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail="A post with this slug already exists",
    )
  new_post = Post(
      title=post.title,
      summary=post.summary,
      slug=post.slug,
      content=post.content,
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

@app.delete(
  "/posts/{postid}",
  status_code=status.HTTP_204_NO_CONTENT,
  dependencies=[Depends(require_admin)],
)
def delete_post(
  postid: int,
  db: Session = Depends(get_db),
) -> None:
  post = db.query(Post).filter(Post.id==postid).first()
  if not post:
    raise HTTPException(404,"No post found with that ID")
  db.delete(post)
  db.commit()
  return None


@app.get(
  "/users",
  response_model=List[UserResponse],
  dependencies=[Depends(require_admin)],
)
def get_users(
  db: Session = Depends(get_db),
):
  return db.query(User).order_by(User.id).all()


@app.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_user(user: UserCreate, db: Session = Depends(get_db)):
  email = str(user.email).strip().lower()
  existing = (
    db.query(User)
    .filter(or_(User.username == user.username, User.email == email))
    .first()
  )
  if existing:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="A user with this username or email already exists",
    )

  new_user = User(
    username=user.username,
    email=email,
    hashed_password=hash_password(user.password),
    role="user",
  )
  db.add(new_user)
  try:
    db.commit()
  except IntegrityError:
    db.rollback()
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="A user with this username or email already exists",
    )
  db.refresh(new_user)
  return new_user


@app.post("/token", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)):
  email = str(credentials.email).strip().lower()
  user = db.query(User).filter(User.email == email).first()
  if user is None or not verify_password(credentials.password, user.hashed_password):
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail="Incorrect email or password",
      headers={"WWW-Authenticate": "Bearer"},
    )
  return TokenResponse(access_token=create_access_token(user.id))


@app.get("/users/{user_id}", response_model=UserResponse)
def get_user(
  user_id: int,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
):
  if current_user.id != user_id and current_user.role != "admin":
    raise HTTPException(
      status_code=status.HTTP_403_FORBIDDEN,
      detail="You can only view your own user profile",
    )
  user = db.query(User).filter(User.id == user_id).first()
  if not user:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No user found with that ID",
    )
  return user


@app.get("/posts/{post_id}/comments", response_model=List[CommentResponse])
def get_post_comments(post_id: int, db: Session = Depends(get_db)):
  post = db.query(Post).filter(Post.id == post_id).first()
  if not post:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No post found with that ID",
    )
  return (
    db.query(Comment)
    .filter(Comment.post_id == post_id)
    .order_by(Comment.created_at, Comment.id)
    .all()
  )


@app.post(
  "/posts/{post_id}/comments",
  response_model=CommentResponse,
  status_code=status.HTTP_201_CREATED,
)
def create_post_comment(
  post_id: int,
  comment: CommentCreate,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
):
  post = db.query(Post).filter(Post.id == post_id).first()
  if not post:
    raise HTTPException(
      status_code=status.HTTP_404_NOT_FOUND,
      detail="No post found with that ID",
    )

  new_comment = Comment(
    content=comment.content,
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


@app.delete(
  "/posts/{post_id}/comments/{comment_id}",
  status_code=status.HTTP_204_NO_CONTENT,
)
def delete_post_comment(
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