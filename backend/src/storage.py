from functools import lru_cache
from pathlib import Path
from typing import Protocol

from .config import Settings, settings


class StorageBackend(Protocol):
  def save(self, filename: str, data: bytes, content_type: str) -> str:
    """Persist uploaded bytes and return the URL used to access them."""
    ...


class LocalStorage:
  """Stores files on a local filesystem path (ideal for a Docker named volume)."""

  def __init__(self, upload_dir: str, url_prefix: str = "/uploads") -> None:
    self.upload_dir = Path(upload_dir).resolve()
    self.url_prefix = "/" + url_prefix.strip("/")
    self.upload_dir.mkdir(parents=True, exist_ok=True)

  def _resolve_safe_file(self, filename: str) -> Path:
    safe_name = Path(filename).name
    if not safe_name or safe_name in {".", ".."} or safe_name != filename:
      raise ValueError("Invalid upload filename")
    target = (self.upload_dir / safe_name).resolve()
    if target.parent != self.upload_dir:
      raise ValueError("Resolved path escapes upload directory")
    return target

  def save(self, filename: str, data: bytes, content_type: str) -> str:
    del content_type
    target = self._resolve_safe_file(filename)
    target.mkdir = None  # ensure no accidental directory creation
    self.upload_dir.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return f"{self.url_prefix}/{target.name}"


class S3Storage:
  """Stores files in an S3-compatible bucket (AWS S3 or Cloudflare R2)."""

  def __init__(self, cfg: Settings) -> None:
    if not cfg.s3_bucket:
      raise RuntimeError("S3_BUCKET must be set when STORAGE_BACKEND=s3")
    if not cfg.s3_public_base_url:
      raise RuntimeError("S3_PUBLIC_BASE_URL must be set when STORAGE_BACKEND=s3")

    import boto3
    from botocore.config import Config

    client_kwargs: dict[str, object] = {
      "service_name": "s3",
      "region_name": cfg.s3_region,
      "config": Config(s3={"addressing_style": "virtual"}),
    }
    if cfg.s3_endpoint_url:
      client_kwargs["endpoint_url"] = cfg.s3_endpoint_url
    if cfg.s3_access_key_id and cfg.s3_secret_access_key:
      client_kwargs["aws_access_key_id"] = cfg.s3_access_key_id
      client_kwargs["aws_secret_access_key"] = cfg.s3_secret_access_key

    self._client = boto3.client(**client_kwargs)
    self._bucket = cfg.s3_bucket
    self._public_base_url = cfg.s3_public_base_url

  def save(self, filename: str, data: bytes, content_type: str) -> str:
    self._client.put_object(
      Bucket=self._bucket,
      Key=filename,
      Body=data,
      ContentType=content_type,
    )
    return f"{self._public_base_url}/{filename}"


@lru_cache(maxsize=1)
def get_storage() -> StorageBackend:
  if settings.storage_backend == "s3":
    return S3Storage(settings)
  return LocalStorage(
    upload_dir=settings.upload_dir,
    url_prefix=settings.upload_url_prefix,
  )