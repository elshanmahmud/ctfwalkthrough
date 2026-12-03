from pydantic import EmailStr, TypeAdapter, ValidationError

from .auth import hash_password
from .config import settings
from .database import Base, SessionLocal, engine
from .models import User


def init_schema() -> None:
  # Create only tables and indexes declared in the SQLAlchemy models.
  Base.metadata.create_all(bind=engine)


def seed_bootstrap_admin() -> None:
  username = settings.admin_bootstrap_username
  email = settings.admin_bootstrap_email
  password = settings.admin_bootstrap_password

  if not any((username, email, password)):
    return
  if not all((username, email, password)):
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_USERNAME, ADMIN_BOOTSTRAP_EMAIL, and "
      "ADMIN_BOOTSTRAP_PASSWORD must all be set together"
    )

  cleaned_username = username.strip()
  if not cleaned_username:
    raise RuntimeError("ADMIN_BOOTSTRAP_USERNAME cannot be blank")

  try:
    cleaned_email = str(
      TypeAdapter(EmailStr).validate_python(email.strip())
    ).lower()
  except ValidationError:
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_EMAIL must be a valid email address"
    ) from None

  if not 8 <= len(password) <= 128:
    raise RuntimeError(
      "ADMIN_BOOTSTRAP_PASSWORD must be between 8 and 128 characters"
    )

  db = SessionLocal()
  try:
    by_username = db.query(User).filter(User.username == cleaned_username).first()
    by_email = db.query(User).filter(User.email == cleaned_email).first()

    if by_username and by_email and by_username.id != by_email.id:
      raise RuntimeError(
        "Bootstrap admin username and email belong to different users"
      )

    admin = by_username or by_email
    if admin is None:
      db.add(
        User(
          username=cleaned_username,
          email=cleaned_email,
          hashed_password=hash_password(password),
          role="admin",
        )
      )
    elif admin.username != cleaned_username or admin.email not in (
      None,
      cleaned_email,
    ):
      raise RuntimeError(
        "Bootstrap admin username and email must match the existing user"
      )
    else:
      admin.email = cleaned_email
      if not admin.hashed_password:
        admin.hashed_password = hash_password(password)
      admin.role = "admin"

    db.commit()
  finally:
    db.close()
