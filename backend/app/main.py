from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import check_database_connection
from app.errors import register_exception_handlers
from app.routers import admin, auth, public

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    debug=settings.debug,
)

register_exception_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.api_prefix)
app.include_router(public.router, prefix=settings.api_prefix)
app.include_router(admin.router, prefix=settings.api_prefix)


@app.get("/")
def root():
    return {
        "name": settings.app_name,
        "version": "0.2.0",
        "docs": "/docs",
        "health": f"{settings.api_prefix}/health",
    }


@app.get(f"{settings.api_prefix}/health")
def health_check():
    db_status = check_database_connection()
    return {
        "status": "ok",
        "service": settings.app_name,
        "environment": settings.app_env,
        "storage_backend": settings.storage_backend,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": db_status,
    }
