from email.message import EmailMessage
import logging
import smtplib
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, status
import jwt
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..auth import (
    create_access_token,
    create_password_reset_token,
    get_current_user,
    hash_password,
    require_admin,
    verify_password,
)
from ..config import settings
from ..database import get_db
from ..models import User
from ..schemas import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ResetPasswordRequest,
    TokenResponse,
    UserCreate,
    UserResponse,
    UserUpdate,
)

router = APIRouter(tags=["auth-users"])
logger = logging.getLogger(__name__)

SMTP_TIMEOUT_SECONDS = 10


def _smtp_is_configured() -> bool:
    return bool(settings.smtp_host and settings.smtp_from_email)


def _send_password_reset_email(email: str, link: str) -> bool:
    message = EmailMessage()
    message["Subject"] = "Reset your CTF Walkthrough password"
    message["From"] = settings.smtp_from_email
    message["To"] = email
    message.set_content(
        f"Use this link to reset your password. It expires in "
        f"{settings.password_reset_expire_minutes} minutes:\n\n{link}\n"
    )

    try:
        if settings.smtp_port == 465:
            with smtplib.SMTP_SSL(
                settings.smtp_host,
                settings.smtp_port,
                timeout=SMTP_TIMEOUT_SECONDS,
            ) as server:
                if settings.smtp_username and settings.smtp_password:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(message)
        else:
            with smtplib.SMTP(
                settings.smtp_host,
                settings.smtp_port,
                timeout=SMTP_TIMEOUT_SECONDS,
            ) as server:
                server.starttls()
                if settings.smtp_username and settings.smtp_password:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(message)
        return True
    except (smtplib.SMTPException, OSError, TimeoutError) as exc:
        logger.warning(
            "Failed to send password reset email to %s: %s",
            email,
            exc,
        )
        return False


@router.post("/token", response_model=TokenResponse)
def login(credentials: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    email = str(credentials.email).strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if user is None or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return TokenResponse(access_token=create_access_token(user.id))


@router.post("/auth/forgot-password")
def forgot_password(
    payload: ForgotPasswordRequest, db: Session = Depends(get_db)
) -> dict[str, str]:
    email = str(payload.email).strip().lower()
    user = db.query(User).filter(User.email == email).first()
    if user and user.hashed_password:
        token = create_password_reset_token(user.id)
        link = f"{settings.frontend_url}/reset-password?token={quote(token)}"
        if _smtp_is_configured():
            _send_password_reset_email(email, link)
        else:
            logger.warning(
                "SMTP is not configured; skipped sending password reset email for user_id=%s",
                user.id,
            )
    return {
        "detail": "If an account exists for that email, reset instructions have been sent."
    }


@router.post("/auth/reset-password")
def reset_password(
    payload: ResetPasswordRequest, db: Session = Depends(get_db)
) -> dict[str, str]:
    try:
        claims = jwt.decode(
            payload.token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        if claims.get("purpose") != "password_reset":
            raise jwt.InvalidTokenError
        user_id = int(claims["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token",
        ) from None

    user = db.query(User).filter(User.id == user_id).first()
    if user is None or user.hashed_password is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token",
        )
    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Password has been reset."}


@router.post("/users", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserCreate, db: Session = Depends(get_db)) -> User:
    username = payload.username.strip()
    email = str(payload.email).strip().lower()
    existing = (
        db.query(User)
        .filter(or_(User.username == username, User.email == email))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username or email already exists",
        )

    new_user = User(
        username=username,
        email=email,
        hashed_password=hash_password(payload.password),
        role="user",
    )
    db.add(new_user)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username or email already exists",
        )
    db.refresh(new_user)
    return new_user


@router.get(
    "/users",
    response_model=list[UserResponse],
    dependencies=[Depends(require_admin)],
)
def list_users(db: Session = Depends(get_db)) -> list[User]:
    return db.query(User).order_by(User.id).all()


@router.get("/users/me", response_model=UserResponse)
def get_current_user_profile(
    current_user: User = Depends(get_current_user),
) -> User:
    return current_user


@router.patch("/users/me", response_model=UserResponse)
def update_current_user_profile(
    payload: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one profile field must be provided",
        )
    if any(
        field in updates and updates[field] is None
        for field in ("username", "email")
    ):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Username and email cannot be blank",
        )
    if "username" in updates:
        current_user.username = updates["username"].strip()
    if "email" in updates:
        current_user.email = str(updates["email"]).strip().lower()
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A user with this username or email already exists",
        ) from None
    db.refresh(current_user)
    return current_user


@router.post("/users/me/change-password")
def change_current_user_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> dict[str, str]:
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect",
        )
    current_user.hashed_password = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Password has been changed."}


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> User:
    if current_user.id != user_id and current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own user profile",
        )
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No user found with that ID",
        )
    return user