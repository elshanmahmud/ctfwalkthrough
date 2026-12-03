from datetime import datetime
from typing import Annotated, Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints

NonEmptyStr = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
TitleStr = Annotated[
  str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)
]
SlugStr = Annotated[
  str,
  StringConstraints(
    strip_whitespace=True,
    min_length=1,
    max_length=200,
    pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$",
  ),
]
UsernameStr = Annotated[
  str, StringConstraints(strip_whitespace=True, min_length=3, max_length=50)
]
PasswordStr = Annotated[str, StringConstraints(min_length=8, max_length=128)]
CommentBodyStr = Annotated[
  str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)
]


# --- Posts ---


class PostCreate(BaseModel):
  title: TitleStr
  slug: SlugStr
  summary: Optional[str] = None
  content: dict[str, Any]


class PostUpdate(BaseModel):
  title: Optional[TitleStr] = None
  slug: Optional[SlugStr] = None
  summary: Optional[str] = None
  content: Optional[dict[str, Any]] = None


class PostResponse(BaseModel):
  id: int
  title: str
  summary: Optional[str] = None
  slug: str
  content: dict[str, Any]
  created_at: datetime
  views: int = 0

  model_config = ConfigDict(from_attributes=True)


# --- Users & Auth ---


class UserCreate(BaseModel):
  username: UsernameStr
  email: EmailStr
  password: PasswordStr


class LoginRequest(BaseModel):
  email: EmailStr
  password: PasswordStr


class TokenResponse(BaseModel):
  access_token: str
  token_type: str = "bearer"


class UserResponse(BaseModel):
  id: int
  username: str
  email: Optional[EmailStr] = None
  role: Literal["admin", "user"]
  created_at: datetime

  model_config = ConfigDict(from_attributes=True)


class CommentUserResponse(BaseModel):
  id: int
  username: str
  created_at: datetime

  model_config = ConfigDict(from_attributes=True)


# --- Comments ---


class CommentCreate(BaseModel):
  content: CommentBodyStr


class CommentResponse(BaseModel):
  id: int
  content: str
  post_id: int
  user_id: int
  created_at: datetime
  user: CommentUserResponse

  model_config = ConfigDict(from_attributes=True)
