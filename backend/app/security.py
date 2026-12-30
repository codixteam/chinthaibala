from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from typing import Optional

import bcrypt
from fastapi import Cookie, Depends, HTTPException, Request, status
import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import AdminSession, AdminUser

settings = get_settings()


def hash_password(password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(password.encode("utf-8"), password_hash.encode("utf-8"))
    except ValueError:
        return False


def hash_jti(jti: str) -> str:
    return hashlib.sha256(jti.encode("utf-8")).hexdigest()


def create_session_token(db: Session, user: AdminUser) -> tuple[str, datetime]:
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.access_token_expire_minutes)
    jti = secrets.token_urlsafe(32)

    session_row = AdminSession(
        user_id=user.id,
        jti_hash=hash_jti(jti),
        expires_at=expires_at,
    )
    db.add(session_row)
    user.last_login_at = now
    db.commit()

    payload = {
        "sub": str(user.id),
        "email": user.email,
        "role": user.role,
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    token = jwt.encode(
        payload,
        settings.resolved_jwt_secret(),
        algorithm=settings.jwt_algorithm,
    )
    return token, expires_at


def extract_token(
    request: Request,
    cookie_token: Optional[str] = None,
) -> Optional[str]:
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    if cookie_token:
        return cookie_token
    return None


def _as_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def resolve_admin_from_token(db: Session, token: str) -> tuple[AdminUser, AdminSession]:
    try:
        payload = jwt.decode(
            token,
            settings.resolved_jwt_secret(),
            algorithms=[settings.jwt_algorithm],
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc

    user_id = payload.get("sub")
    jti = payload.get("jti")
    if not user_id or not jti:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed authentication token.",
        )

    session_row = db.scalar(
        select(AdminSession).where(AdminSession.jti_hash == hash_jti(str(jti)))
    )
    if (
        session_row is None
        or session_row.revoked_at is not None
        or _as_utc(session_row.expires_at) <= datetime.now(timezone.utc)
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session is revoked or expired.",
        )

    user = db.get(AdminUser, int(user_id))
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Admin account is inactive or unavailable.",
        )
    return user, session_row


def get_optional_admin(
    request: Request,
    db: Session = Depends(get_db),
    session_cookie: Optional[str] = Cookie(default=None, alias=settings.auth_cookie_name),
) -> Optional[AdminUser]:
    token = extract_token(request, session_cookie)
    if not token:
        return None
    try:
        user, _ = resolve_admin_from_token(db, token)
        return user
    except HTTPException:
        return None


def require_admin(
    request: Request,
    db: Session = Depends(get_db),
    session_cookie: Optional[str] = Cookie(default=None, alias=settings.auth_cookie_name),
) -> tuple[AdminUser, AdminSession]:
    token = extract_token(request, session_cookie)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    return resolve_admin_from_token(db, token)


def revoke_session(db: Session, session_row: AdminSession) -> None:
    session_row.revoked_at = datetime.now(timezone.utc)
    db.commit()
