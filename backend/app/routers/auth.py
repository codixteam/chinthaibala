from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models import AdminSession, AdminUser
from app.schemas import AdminUserOut, LoginRequest, LoginResponse
from app.security import create_session_token, require_admin, revoke_session, verify_password

settings = get_settings()
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    email = payload.email.strip().lower()
    user = db.scalar(select(AdminUser).where(AdminUser.email == email))
    if not user or not user.is_active or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token, expires_at = create_session_token(db, user)
    response.set_cookie(
        key=settings.auth_cookie_name,
        value=token,
        httponly=True,
        secure=settings.cookie_secure,
        samesite=settings.cookie_samesite,  # type: ignore[arg-type]
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "expires_at": expires_at,
        "user": user,
    }


@router.post("/logout")
def logout(
    response: Response,
    db: Session = Depends(get_db),
    admin_ctx: tuple[AdminUser, AdminSession] = Depends(require_admin),
):
    _, session_row = admin_ctx
    revoke_session(db, session_row)
    response.delete_cookie(key=settings.auth_cookie_name, path="/")
    return {"ok": True, "message": "Signed out successfully."}


@router.get("/me", response_model=AdminUserOut)
def me(admin_ctx: tuple[AdminUser, AdminSession] = Depends(require_admin)):
    user, _ = admin_ctx
    return user
