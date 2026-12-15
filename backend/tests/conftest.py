import os
from pathlib import Path
import sys
import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

# Ensure required env vars exist before importing app modules
os.environ.setdefault(
    "DATABASE_URL",
    os.getenv(
        "TEST_DATABASE_URL",
        "postgresql+psycopg://postgres:postgres@localhost:5432/ctf",
    ),
)
os.environ.setdefault(
    "JWT_SECRET_KEY",
    "test-super-secret-key-at-least-32-bytes-long-for-pytest",
)
os.environ.setdefault("STORAGE_BACKEND", "local")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine, text  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402

from src.auth import create_access_token, hash_password  # noqa: E402
from src.config import settings  # noqa: E402
from src.database import Base, get_db  # noqa: E402
from src.main import app  # noqa: E402
from src.models import User  # noqa: E402
from src.storage import LocalStorage, get_storage  # noqa: E402

test_engine = create_engine(settings.database_url, pool_pre_ping=True)
TestingSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    expire_on_commit=False,
    bind=test_engine,
)


@pytest.fixture(scope="session", autouse=True)
def _prepare_database():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    yield
    Base.metadata.drop_all(bind=test_engine)


@pytest.fixture(autouse=True)
def _clean_tables_and_uploads(tmp_path: Path):
    upload_dir = tmp_path / "uploads"
    upload_dir.mkdir(parents=True, exist_ok=True)
    test_storage = LocalStorage(upload_dir=str(upload_dir), url_prefix="/uploads")
    app.dependency_overrides[get_storage] = lambda: test_storage

    with test_engine.begin() as conn:
        conn.execute(
            text("TRUNCATE TABLE comments, posts, users RESTART IDENTITY CASCADE")
        )

    yield
    app.dependency_overrides.pop(get_storage, None)


@pytest.fixture()
def db_session() -> Session:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session: Session) -> TestClient:
    def _override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.pop(get_db, None)


@pytest.fixture()
def regular_user(db_session: Session) -> User:
    user = User(
        username="hacker1",
        email="hacker1@example.com",
        hashed_password=hash_password("StrongPass123!"),
        role="user",
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


@pytest.fixture()
def admin_user(db_session: Session) -> User:
    admin = User(
        username="admin",
        email="admin@example.com",
        hashed_password=hash_password("AdminPass123!"),
        role="admin",
    )
    db_session.add(admin)
    db_session.commit()
    db_session.refresh(admin)
    return admin


def auth_header(user: User) -> dict[str, str]:
    token = create_access_token(user.id)
    return {"Authorization": f"Bearer {token}"}