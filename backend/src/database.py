import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

def get_db():
  db = SessionLocal()
  try:
    yield db
  finally:
    db.close()


def ensure_user_auth_columns() -> None:
  columns = {column["name"] for column in inspect(engine).get_columns("users")}
  missing_columns = {
    "email": "VARCHAR(254)",
    "hashed_password": "VARCHAR(255)",
    "role": "VARCHAR(20) NOT NULL DEFAULT 'user'",
  }
  with engine.begin() as connection:
    for column, definition in missing_columns.items():
      if column not in columns:
        connection.execute(
          text(f"ALTER TABLE users ADD COLUMN {column} {definition}")
        )
    connection.execute(
      text(
        "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email)"
      )
    )
