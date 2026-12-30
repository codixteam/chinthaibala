import math
import re
from typing import Any, Generic, TypeVar

from pydantic import BaseModel, ConfigDict
from sqlalchemy import func, select
from sqlalchemy.orm import Session

T = TypeVar("T")


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", (value or "").lower()).strip("-")
    return slug or "item"


class PaginatedResponse(BaseModel, Generic[T]):
    model_config = ConfigDict(from_attributes=True)

    items: list[T]
    total: int
    page: int
    page_size: int
    total_pages: int


def paginate(
    db: Session,
    stmt,
    page: int = 1,
    page_size: int = 20,
    mapper=None,
) -> dict[str, Any]:
    safe_page = max(1, page)
    safe_size = max(1, min(100, page_size))
    count_stmt = select(func.count()).select_from(stmt.order_by(None).subquery())
    total = int(db.scalar(count_stmt) or 0)
    rows = list(db.scalars(stmt.offset((safe_page - 1) * safe_size).limit(safe_size)).all())
    items = [mapper(row) for row in rows] if mapper else rows
    total_pages = max(1, math.ceil(total / safe_size)) if total > 0 else 1
    return {
        "items": items,
        "total": total,
        "page": safe_page,
        "page_size": safe_size,
        "total_pages": total_pages,
    }
