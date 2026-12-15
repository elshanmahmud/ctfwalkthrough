from datetime import datetime, timedelta, timezone

from argon2 import PasswordHasher, Type
from argon2.exceptions import InvalidHashError, VerificationError
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from .config import settings
from .database import get_db
from .models import User

bearer_scheme = HTTPBearer(auto_error=False)
password_hasher = PasswordHasher(type=Type.ID)


def hash_password(password: str) -> str:
  return password_hasher.hash(password)


def verify_password(password: str, stored_hash: str | None) -> bool:
  if not stored_hash:
    return False
  try:
    return password_hasher.verify(stored_hash, password)
  except (InvalidHashError, VerificationError):
    return False


def create_access_token(user_id: int) -> str:
  exp = datetime.now(timezone.utc) + timedelta(
    minutes=settings.access_token_expire_minutes
  )
  return jwt.encode(
    {"sub": str(user_id), "exp": exp, "purpose": "access"},
    settings.jwt_secret_key,
    algorithm=settings.jwt_algorithm,
  )


def create_password_reset_token(user_id: int) -> str:
  exp = datetime.now(timezone.utc) + timedelta(
    minutes=settings.password_reset_expire_minutes
  )
  return jwt.encode(
    {"sub": str(user_id), "exp": exp, "purpose": "password_reset"},
    settings.jwt_secret_key,
    algorithm=settings.jwt_algorithm,
  )


def get_current_user(
  credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
  db: Session = Depends(get_db),
) -> User:
  unauthorized = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
  )
  if credentials is None:
    raise unauthorized

  try:
    payload = jwt.decode(
      credentials.credentials,
      settings.jwt_secret_key,
      algorithms=[settings.jwt_algorithm],
    )
    if payload.get("purpose", "access") != "access":
      raise jwt.InvalidTokenError
    user_id = int(payload["sub"])
  except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
    raise unauthorized

  user = db.query(User).filter(User.id == user_id).first()
  if user is None:
    raise unauthorized
  return user


def get_optional_current_user(
  credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
  db: Session = Depends(get_db),
) -> User | None:
  if credentials is None:
    return None
  return get_current_user(credentials, db)


def require_admin(user: User = Depends(get_current_user)) -> User:
  if user.role != "admin":
    raise HTTPException(
      status_code=status.HTTP_403_FORBIDDEN,
      detail="Unauthorized Access",
    )
  return user
