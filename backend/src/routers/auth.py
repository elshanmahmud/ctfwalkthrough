from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import (
  create_access_token,
  get_current_user,
  hash_password,
  require_admin,
  verify_password,
)
from ..database import get_db
from ..models import User
from ..schemas import LoginRequest, TokenResponse, UserCreate, UserResponse

router = APIRouter(tags=["auth-users"])


@router.post("/token", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
  email = str(credentials.email).strip().lower()
  user = db.query(User).filter(User.email == email).first()
  if user is None or not verify_password(credentials.password, user.hashed_password):
    raise HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail="Incorrect email or password",
      headers={"WWW-Authenticate": "Bearer"},
    )
  return TokenResponse(access_token=create_access_token(user.id))


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserCreate, db: Session = Depends(get_db)) -> User:
  email = str(payload.email).strip().lower()
  existing = (
    db.query(User)
    .filter(or_(User.username == payload.username, User.email == email))
    .first()
  )
  if existing:
    raise HTTPException(
      status_code=status.HTTP_409_CONFLICT,
      detail="A user with this username or email already exists",
    )

  new_user = User(
    username=payload.username,
    email=email,
    hashed_password=hash_password(payload.password),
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


@router.get(
  "/users",
  response_model=list[UserResponse],
  dependencies=[Depends(require_admin)],
)
def list_users(db: Session = Depends(get_db)) -> list[User]:
  return db.query(User).order_by(User.id).all()


@router.get("/users/me", response_model=UserResponse)
def get_current_user_profile(
  current_user: User = Depends(get_current_user),
) -> User:
  return current_user


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
  user_id: int,
  current_user: User = Depends(get_current_user),
  db: Session = Depends(get_db),
) -> User:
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
