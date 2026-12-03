from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from .config import settings


class Base(DeclarativeBase):
  pass


# Reuse a pooled engine across the application and verify connections before use.
engine = create_engine(settings.database_url, pool_pre_ping=True)
# Keep request sessions separate and short-lived; changes are not reused across commits.
SessionLocal = sessionmaker(
  autocommit=False,
  autoflush=False,
  expire_on_commit=False,
  bind=engine,
)


def get_db() -> Generator[Session, None, None]:
  # Yield one database session for a request and always close it afterward.
  db = SessionLocal()
  try:
    yield db
  finally:
    db.close()
