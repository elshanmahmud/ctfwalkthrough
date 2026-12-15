from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .bootstrap import init_schema, seed_bootstrap_admin
from .config import settings
from .routers import auth, comments, posts, uploads


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None, None]:
  del _app
  init_schema()
  seed_bootstrap_admin()
  yield


app = FastAPI(title="CTF Walkthrough", version="1.0.0", lifespan=lifespan)

app.include_router(auth.router)
app.include_router(posts.router)
app.include_router(comments.router)
app.include_router(uploads.router)

if settings.storage_backend == "local":
  app.mount(
    settings.upload_url_prefix,
    StaticFiles(directory=settings.upload_dir, check_dir=False),
    name="uploaded-files",
  )


@app.get("/health")
def health() -> dict[str, str]:
  return {"status": "ok"}