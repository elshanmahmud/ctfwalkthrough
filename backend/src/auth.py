import base64
import binascii
import hashlib
import hmac
import os
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30
bearer_scheme = HTTPBearer(auto_error=False)


def get_jwt_secret() -> str:
  secret = os.getenv("JWT_SECRET_KEY")
  if not secret or len(secret.encode("utf-8")) < 32:
    raise RuntimeError("JWT_SECRET_KEY must contain at least 32 bytes")
  return secret


def hash_password(password: str) -> str:
  salt = secrets.token_bytes(16)
  password_hash = hashlib.scrypt(
    password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=64
  )
  salt_text = base64.urlsafe_b64encode(salt).decode("ascii")
  return f"scrypt${salt_text}${password_hash.hex()}"


def verify_password(password: str, stored_hash: str | None) -> bool:
  if not stored_hash:
    return False
  try:
    algorithm, salt_text, expected_hex = stored_hash.split("$")
    if algorithm != "scrypt":
      return False
    salt = base64.urlsafe_b64decode(salt_text.encode("ascii"))
    expected_hash = bytes.fromhex(expected_hex)
    actual_hash = hashlib.scrypt(
      password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=64
    )
  except (ValueError, binascii.Error):
    return False
  return hmac.compare_digest(actual_hash, expected_hash)


def create_access_token(user_id: int) -> str:
  expires_at = datetime.now(timezone.utc) + timedelta(
    minutes=ACCESS_TOKEN_EXPIRE_MINUTES
  )
  return jwt.encode(
    {"sub": str(user_id), "exp": expires_at},
    get_jwt_secret(),
    algorithm=ALGORITHM,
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
    token = credentials.credentials
    payload = jwt.decode(token, get_jwt_secret(), algorithms=[ALGORITHM])
    user_id = int(payload["sub"])
  except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
    raise unauthorized

  user = db.query(User).filter(User.id == user_id).first()
  if user is None:
    raise unauthorized
  return user


def require_admin(user: User = Depends(get_current_user)) -> User:
  if user.role != "admin":
    raise HTTPException(
      status_code=status.HTTP_403_FORBIDDEN,
      detail="Admin role required",
    )
  return user
