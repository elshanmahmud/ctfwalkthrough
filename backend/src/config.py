from dataclasses import dataclass
import os

from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
  database_url: str
  jwt_secret_key: str
  jwt_algorithm: str = "HS256"
  access_token_expire_minutes: int = 30
  admin_bootstrap_username: str | None = None
  admin_bootstrap_email: str | None = None
  admin_bootstrap_password: str | None = None


def load_settings() -> Settings:
  database_url = os.getenv("DATABASE_URL", "").strip()
  if not database_url:
    raise RuntimeError("DATABASE_URL must be set")

  jwt_secret_key = os.getenv("JWT_SECRET_KEY", "").strip()
  if len(jwt_secret_key.encode("utf-8")) < 32:
    raise RuntimeError("JWT_SECRET_KEY must be at least 32 bytes")

  return Settings(
    database_url=database_url,
    jwt_secret_key=jwt_secret_key,
    admin_bootstrap_username=os.getenv("ADMIN_BOOTSTRAP_USERNAME"),
    admin_bootstrap_email=os.getenv("ADMIN_BOOTSTRAP_EMAIL"),
    admin_bootstrap_password=os.getenv("ADMIN_BOOTSTRAP_PASSWORD"),
  )


settings = load_settings()
