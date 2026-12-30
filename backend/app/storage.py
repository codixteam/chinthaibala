from pathlib import Path
import re
from typing import BinaryIO, Protocol
import uuid

from fastapi import HTTPException, UploadFile, status

from app.config import Settings, get_settings

ALLOWED_PDF_MIME = {"application/pdf", "application/x-pdf"}
PDF_MAGIC = b"%PDF-"


def sanitize_filename(name: str) -> str:
    base = Path(name or "document.pdf").name
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base).strip("._")
    if not cleaned:
        cleaned = "document.pdf"
    if not cleaned.lower().endswith(".pdf"):
        cleaned = f"{cleaned}.pdf"
    return cleaned[:160]


def validate_pdf_upload(file: UploadFile, content: bytes, max_bytes: int) -> str:
    filename = sanitize_filename(file.filename or "document.pdf")
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF files (.pdf) are allowed.",
        )
    if file.content_type and file.content_type.lower() not in ALLOWED_PDF_MIME:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported content type: {file.content_type}. Expected application/pdf.",
        )
    if len(content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if len(content) > max_bytes:
        max_mb = max_bytes // (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds the maximum allowed size of {max_mb} MB.",
        )
    if not content[:5] == PDF_MAGIC:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid PDF signature. File contents do not match a valid PDF document.",
        )
    return filename


class StorageBackend(Protocol):
    name: str

    def save_bytes(self, content: bytes, safe_filename: str, prefix: str = "pdfs") -> str: ...
    def open_file(self, storage_key: str) -> BinaryIO: ...
    def delete(self, storage_key: str) -> None: ...
    def exists(self, storage_key: str) -> bool: ...


class LocalStorageBackend:
    """Safe local disk storage for development with path-traversal protection."""

    name = "local"

    def __init__(self, root_dir: str):
        self.root = Path(root_dir).resolve()
        self.root.mkdir(parents=True, exist_ok=True)

    def _resolve_key(self, storage_key: str) -> Path:
        if ".." in storage_key or storage_key.startswith(("/", "\\")):
            raise HTTPException(status_code=400, detail="Invalid storage key.")
        target = (self.root / storage_key).resolve()
        try:
            target.relative_to(self.root)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="Storage path escapes configured root.") from exc
        return target

    def save_bytes(self, content: bytes, safe_filename: str, prefix: str = "pdfs") -> str:
        safe_prefix = re.sub(r"[^a-z0-9_-]", "", prefix.lower()) or "pdfs"
        storage_key = f"{safe_prefix}/{uuid.uuid4().hex}_{safe_filename}"
        dest = self._resolve_key(storage_key)
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
        return storage_key

    def open_file(self, storage_key: str) -> BinaryIO:
        path = self._resolve_key(storage_key)
        if not path.is_file():
            raise HTTPException(status_code=404, detail="Stored file not found.")
        return path.open("rb")

    def delete(self, storage_key: str) -> None:
        path = self._resolve_key(storage_key)
        if path.is_file():
            path.unlink()

    def exists(self, storage_key: str) -> bool:
        path = self._resolve_key(storage_key)
        return path.is_file()


class R2StorageBackend:
    """Placeholder Cloudflare R2 adapter for Phase 3 cloud storage cutover."""

    name = "r2"

    def __init__(self, settings: Settings):
        missing = [
            name
            for name, val in [
                ("R2_ACCOUNT_ID", settings.r2_account_id),
                ("R2_ACCESS_KEY_ID", settings.r2_access_key_id),
                ("R2_SECRET_ACCESS_KEY", settings.r2_secret_access_key),
                ("R2_BUCKET_NAME", settings.r2_bucket_name),
            ]
            if not val
        ]
        if missing:
            raise RuntimeError(
                f"Cloudflare R2 storage selected but missing env vars: {', '.join(missing)}"
            )
        self.bucket = settings.r2_bucket_name

    def save_bytes(self, content: bytes, safe_filename: str, prefix: str = "pdfs") -> str:
        raise NotImplementedError("Install boto3 and enable R2 client operations to use STORAGE_BACKEND=r2.")

    def open_file(self, storage_key: str) -> BinaryIO:
        raise NotImplementedError("Install boto3 and enable R2 client operations to use STORAGE_BACKEND=r2.")

    def delete(self, storage_key: str) -> None:
        raise NotImplementedError("Install boto3 and enable R2 client operations to use STORAGE_BACKEND=r2.")

    def exists(self, storage_key: str) -> bool:
        raise NotImplementedError("Install boto3 and enable R2 client operations to use STORAGE_BACKEND=r2.")


def get_storage() -> StorageBackend:
    settings = get_settings()
    if settings.storage_backend.lower() == "r2":
        return R2StorageBackend(settings)
    return LocalStorageBackend(settings.storage_local_dir)
