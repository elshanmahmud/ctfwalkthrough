from datetime import datetime
from typing import Annotated, Any, Dict, Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, StringConstraints


class PostResponse(BaseModel):
  id: int
  title: str
  summary: Optional[str] = None
  slug: str
  content: Dict[str, Any]
  created_at: datetime
  views: int = 0

  model_config = ConfigDict(from_attributes=True)


class PostCreate(BaseModel):
  title: str
  slug: str
  summary: Optional[str] = None
  content: Dict[str, Any]


class UserCreate(BaseModel):
  username: Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=3, max_length=50)
  ]
  email: EmailStr
  password: Annotated[str, StringConstraints(min_length=8, max_length=128)]


class LoginRequest(BaseModel):
  email: EmailStr
  password: Annotated[str, StringConstraints(min_length=8, max_length=128)]


class TokenResponse(BaseModel):
  access_token: str
  token_type: str = "bearer"


class CommentUserResponse(BaseModel):
  id: int
  username: str
  created_at: datetime

  model_config = ConfigDict(from_attributes=True)


class UserResponse(BaseModel):
  id: int
  username: str
  email: Optional[EmailStr] = None
  role: Literal["admin", "user"]
  created_at: datetime

  model_config = ConfigDict(from_attributes=True)


class CommentCreate(BaseModel):
  content: Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=5000)
  ]


class CommentResponse(BaseModel):
  id: int
  content: str
  post_id: int
  user_id: int
  created_at: datetime
  user: CommentUserResponse

  model_config = ConfigDict(from_attributes=True)
