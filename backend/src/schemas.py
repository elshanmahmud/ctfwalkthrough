from datetime import datetime
from typing import Annotated, Any, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, StringConstraints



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
PostCategory = Literal[
  "Web", "Pwn", "Crypto", "Reverse", "Forensics", "Misc", "Infra"
]
PostDifficulty = Literal["Easy", "Medium", "Hard", "Insane"]
TagStr = Annotated[
  str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)
]


# --- Posts ---


class PostCreate(BaseModel):
  title: TitleStr
  slug: SlugStr
  summary: Optional[str] = None
  content: dict[str, Any]
  category: PostCategory = "Misc"
  difficulty: PostDifficulty = "Medium"
  tags: list[TagStr] = Field(default_factory=list, max_length=20)
  is_published: bool = True


class PostUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    title: Optional[str] = Field(default=None, min_length=1, max_length=255)
    slug: Optional[str] = Field(default=None, min_length=1, max_length=255)
    summary: Optional[str] = Field(default=None, max_length=1000)
    content: Optional[dict[str, Any]] = None
    category: Optional[str] = Field(default=None, min_length=1, max_length=100)
    difficulty: Optional[str] = Field(default=None, min_length=1, max_length=50)
    tags: Optional[list[str]] = None
    is_published: Optional[bool] = None

class PostResponse(BaseModel):
  id: int
  title: str
  summary: Optional[str] = None
  slug: str
  content: dict[str, Any]
  category: str = "Misc"
  difficulty: str = "Medium"
  tags: list[str] = Field(default_factory=list)
  is_published: bool = True
  created_at: datetime
  views: int = 0

  model_config = ConfigDict(from_attributes=True)


# --- Users & Auth ---


class UserCreate(BaseModel):
  username: UsernameStr
  email: EmailStr
  password: PasswordStr


class UserUpdate(BaseModel):
  username: Optional[UsernameStr] = None
  email: Optional[EmailStr] = None


class LoginRequest(BaseModel):
  email: EmailStr
  password: PasswordStr


class ForgotPasswordRequest(BaseModel):
  email: EmailStr


class ResetPasswordRequest(BaseModel):
  token: NonEmptyStr
  new_password: PasswordStr


class ChangePasswordRequest(BaseModel):
  current_password: PasswordStr
  new_password: PasswordStr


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


class CommentUpdate(BaseModel):
  content: CommentBodyStr


class CommentResponse(BaseModel):
  id: int
  content: str
  post_id: int
  user_id: int
  created_at: datetime
  updated_at: datetime
  user: CommentUserResponse

  model_config = ConfigDict(from_attributes=True)
