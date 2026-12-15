from collections.abc import Callable
import secrets

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..auth import require_admin
from ..config import settings
from ..storage import StorageBackend, get_storage

router = APIRouter(tags=["uploads"], dependencies=[Depends(require_admin)])

ImageSignatureCheck = Callable[[bytes], bool]
IMAGE_TYPES: dict[str, tuple[str, ImageSignatureCheck]] = {
  "image/jpeg": (".jpg", lambda data: data.startswith(b"\xff\xd8\xff")),
  "image/png": (".png", lambda data: data.startswith(b"\x89PNG\r\n\x1a\n")),
  "image/gif": (
    ".gif",
    lambda data: data.startswith((b"GIF87a", b"GIF89a")),
  ),
  "image/webp": (
    ".webp",
    lambda data: len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP",
  ),
}


@router.post("/uploads", status_code=status.HTTP_201_CREATED)
async def upload_image(
  request: Request,
  storage: StorageBackend = Depends(get_storage),
) -> dict[str, str]:
  content_type = request.headers.get("content-type", "").split(";", 1)[0].lower()
  image_type = IMAGE_TYPES.get(content_type)
  if image_type is None:
    raise HTTPException(
      status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
      detail="Only JPEG, PNG, GIF, and WebP images are supported",
    )

  content = bytearray()
  async for chunk in request.stream():
    if len(content) + len(chunk) > settings.max_upload_bytes:
      raise HTTPException(
        status_code=status.HTTP_413_CONTENT_TOO_LARGE,
        detail="Image must be 5 MB or smaller",
      )
    content.extend(chunk)

  extension, signature_check = image_type
  raw_bytes = bytes(content)
  if not raw_bytes or not signature_check(raw_bytes):
    raise HTTPException(
      status_code=status.HTTP_400_BAD_REQUEST,
      detail="Image data does not match its content type",
    )

  filename = f"{secrets.token_hex(16)}{extension}"
  url = storage.save(filename, raw_bytes, content_type)
  return {"url": url, "content_type": content_type}