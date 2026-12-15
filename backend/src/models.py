from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from .database import Base


class Post(Base):
  __tablename__ = "posts"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  title = Column(String, index=True, nullable=False)
  slug = Column(String, unique=True, index=True, nullable=False)
  summary = Column(String)
  content = Column(JSONB, nullable=False)
  category = Column(String(20), nullable=False, default="Misc", server_default="Misc")
  difficulty = Column(
    String(20), nullable=False, default="Medium", server_default="Medium"
  )
  tags = Column(JSONB, nullable=False, default=list, server_default="[]")
  is_published = Column(
    Boolean, nullable=False, default=True, server_default="true"
  )
  created_at = Column(DateTime(timezone=True), server_default=func.now())
  views = Column(Integer, default=0, server_default="0", nullable=False)

  comments = relationship(
    "Comment",
    back_populates="post",
    cascade="all, delete-orphan",
    passive_deletes=True,
  )


class User(Base):
  __tablename__ = "users"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  username = Column(String(50), unique=True, index=True, nullable=False)
  email = Column(String(254), unique=True, index=True, nullable=True)
  hashed_password = Column(String(255), nullable=True)
  role = Column(String(20), nullable=False, default="user", server_default="user")
  created_at = Column(
    DateTime(timezone=True), server_default=func.now(), nullable=False
  )

  comments = relationship("Comment", back_populates="user")


class Comment(Base):
  __tablename__ = "comments"

  id = Column(Integer, primary_key=True, index=True, autoincrement=True)
  content = Column(Text, nullable=False)
  post_id = Column(
    Integer, ForeignKey("posts.id", ondelete="CASCADE"), index=True, nullable=False
  )
  user_id = Column(Integer, ForeignKey("users.id"), index=True, nullable=False)
  created_at = Column(
    DateTime(timezone=True), server_default=func.now(), nullable=False
  )
  updated_at = Column(
    DateTime(timezone=True),
    server_default=func.now(),
    onupdate=func.now(),
    nullable=False,
  )

  post = relationship("Post", back_populates="comments")
  user = relationship("User", back_populates="comments")
