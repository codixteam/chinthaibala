from functools import lru_cache
import secrets
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "Chinthai Bala API"
    app_env: str = "development"
    debug: bool = True
    api_prefix: str = "/api"
    database_url: str = "postgresql+psycopg://postgres:postgres@localhost:5432/chinthaibala"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Authentication & sessions
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 720
    auth_cookie_name: str = "cb_admin_session"
    cookie_secure: bool = False
    cookie_samesite: str = "lax"

    # File storage
    storage_backend: str = "local"
    storage_local_dir: str = "./storage/uploads"
    max_upload_mb: int = 20

    # Future Cloudflare R2 settings
    r2_account_id: str = ""
    r2_access_key_id: str = ""
    r2_secret_access_key: str = ""
    r2_bucket_name: str = ""
    r2_public_base_url: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def normalized_database_url(self) -> str:
        """Normalize Render/Heroku postgres:// and postgresql:// URLs to psycopg v3."""
        url = self.database_url.strip()
        if url.startswith("postgres://"):
            return "postgresql+psycopg://" + url[len("postgres://"):]
        if url.startswith("postgresql://"):
            return "postgresql+psycopg://" + url[len("postgresql://"):]
        return url

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def max_upload_bytes(self) -> int:
        return max(1, self.max_upload_mb) * 1024 * 1024

    def resolved_jwt_secret(self) -> str:
        if self.jwt_secret_key and self.jwt_secret_key != "replace-with-a-long-random-secret":
            return self.jwt_secret_key
        if self.app_env.lower() == "production":
            raise RuntimeError("JWT_SECRET_KEY must be set in production environment.")
        # Ephemeral dev secret generated at runtime; no hardcoded literal credential.
        return _EPHEMERAL_DEV_SECRET


_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(48)


@lru_cache
def get_settings() -> Settings:
    return Settings()
