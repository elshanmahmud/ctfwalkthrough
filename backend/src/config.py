from dataclasses import dataclass
import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

DEFAULT_UPLOAD_DIR = str(Path(__file__).resolve().parent.parent / "data" / "uploads")


@dataclass(frozen=True)
class Settings:
  database_url: str
  jwt_secret_key: str
  jwt_algorithm: str = "HS256"
  access_token_expire_minutes: int = 30
  password_reset_expire_minutes: int = 15
  frontend_url: str = "http://localhost:5173"
  smtp_host: str | None = None
  smtp_port: int = 587
  smtp_username: str | None = None
  smtp_password: str | None = None
  smtp_from_email: str | None = None
  admin_bootstrap_username: str | None = None
  admin_bootstrap_email: str | None = None
  admin_bootstrap_password: str | None = None
  max_upload_bytes: int = 5 * 1024 * 1024
  storage_backend: str = "local"
  upload_dir: str = DEFAULT_UPLOAD_DIR
  upload_url_prefix: str = "/uploads"
  s3_bucket: str | None = None
  s3_region: str = "auto"
  s3_endpoint_url: str | None = None
  s3_access_key_id: str | None = None
  s3_secret_access_key: str | None = None
  s3_public_base_url: str | None = None


def load_settings() -> Settings:
  database_url = os.getenv("DATABASE_URL", "").strip()
  if not database_url:
    raise RuntimeError("DATABASE_URL must be set")

  jwt_secret_key = os.getenv("JWT_SECRET_KEY", "").strip()
  if len(jwt_secret_key.encode("utf-8")) < 32:
    raise RuntimeError("JWT_SECRET_KEY must be at least 32 bytes")

  storage_backend = os.getenv("STORAGE_BACKEND", "local").strip().lower()
  if storage_backend not in {"local", "s3"}:
    raise RuntimeError("STORAGE_BACKEND must be 'local' or 's3'")

  return Settings(
    database_url=database_url,
    jwt_secret_key=jwt_secret_key,
    frontend_url=os.getenv("FRONTEND_URL", "http://localhost:5173").rstrip("/"),
    smtp_host=os.getenv("SMTP_HOST") or None,
    smtp_port=int(os.getenv("SMTP_PORT", "587")),
    smtp_username=os.getenv("SMTP_USERNAME") or None,
    smtp_password=os.getenv("SMTP_PASSWORD") or None,
    smtp_from_email=os.getenv("SMTP_FROM_EMAIL") or None,
    admin_bootstrap_username=os.getenv("ADMIN_BOOTSTRAP_USERNAME"),
    admin_bootstrap_email=os.getenv("ADMIN_BOOTSTRAP_EMAIL"),
    admin_bootstrap_password=os.getenv("ADMIN_BOOTSTRAP_PASSWORD"),
    max_upload_bytes=int(os.getenv("MAX_UPLOAD_BYTES", str(5 * 1024 * 1024))),
    storage_backend=storage_backend,
    upload_dir=os.getenv("UPLOAD_DIR", DEFAULT_UPLOAD_DIR),
    upload_url_prefix="/" + os.getenv("UPLOAD_URL_PREFIX", "/uploads").strip("/"),
    s3_bucket=os.getenv("S3_BUCKET") or None,
    s3_region=os.getenv("S3_REGION", "auto"),
    s3_endpoint_url=os.getenv("S3_ENDPOINT_URL") or None,
    s3_access_key_id=os.getenv("S3_ACCESS_KEY_ID") or None,
    s3_secret_access_key=os.getenv("S3_SECRET_ACCESS_KEY") or None,
    s3_public_base_url=(os.getenv("S3_PUBLIC_BASE_URL") or "").rstrip("/") or None,
  )


settings = load_settings()