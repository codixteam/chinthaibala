import re
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response, StreamingResponse
from sqlalchemy import or_, select
from sqlalchemy.orm import Session, selectinload

from app.database import get_db
from app.models import (
    AdminUser,
    Announcement,
    Category,
    Course,
    Enquiry,
    ImportantQuestion,
    PdfResource,
    PortfolioItem,
    Promotion,
    Question,
    QuestionBank,
    Reel,
    SiteSetting,
    Subject,
)
from app.pagination import PaginatedResponse, paginate
from app.schemas import (
    AnnouncementOut,
    CategoryOut,
    CourseOut,
    EnquiryIn,
    EnquirySubmitResponse,
    ImportantQuestionOut,
    PdfOut,
    PortfolioOut,
    PromotionOut,
    QuestionBankOut,
    QuestionOut,
    ReelOut,
    SubjectOut,
)
from app.security import get_optional_admin
from app.serializers import serialize_important_question, serialize_pdf, serialize_question_bank
from app.storage import get_storage

router = APIRouter(prefix="/public", tags=["Public"])


@router.get("/profile")
def get_public_profile(db: Session = Depends(get_db)):
    rows = db.scalars(select(SiteSetting)).all()
    data = {row.key: row.value_json for row in rows}
    return data.get(
        "profile",
        {
            "name": "Chinthai Bala",
            "handle": "@chinthaibala",
            "instagram_url": "https://www.instagram.com/chinthaibala/",
            "tagline": "Learning, exam prep, reels, and brand collaborations.",
            "bio_summary": "",
            "location_label": "",
            "email": "",
            "phone": "",
        },
    )


@router.get("/categories", response_model=list[CategoryOut])
def list_categories(scope: Optional[str] = None, db: Session = Depends(get_db)):
    stmt = select(Category).where(Category.is_active.is_(True))
    if scope:
        stmt = stmt.where(Category.scope == scope)
    return list(db.scalars(stmt.order_by(Category.name.asc())).all())


@router.get("/courses", response_model=list[CourseOut])
def list_courses(db: Session = Depends(get_db)):
    stmt = select(Course).where(Course.is_published.is_(True)).order_by(Course.title.asc())
    return list(db.scalars(stmt).all())


@router.get("/subjects", response_model=list[SubjectOut])
def list_subjects(course_id: Optional[int] = None, db: Session = Depends(get_db)):
    stmt = select(Subject).where(Subject.is_active.is_(True))
    if course_id is not None:
        stmt = stmt.where(Subject.course_id == course_id)
    return list(db.scalars(stmt.order_by(Subject.name.asc())).all())


@router.get("/question-banks", response_model=PaginatedResponse[QuestionBankOut])
def list_question_banks(
    search: Optional[str] = None,
    difficulty: Optional[str] = None,
    subject_id: Optional[int] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = (
        select(QuestionBank)
        .options(selectinload(QuestionBank.subject))
        .where(QuestionBank.is_published.is_(True))
    )
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(QuestionBank.title.ilike(pattern), QuestionBank.summary.ilike(pattern)))
    if difficulty:
        stmt = stmt.where(QuestionBank.difficulty == difficulty)
    if subject_id is not None:
        stmt = stmt.where(QuestionBank.subject_id == subject_id)
    stmt = stmt.order_by(QuestionBank.created_at.desc())
    return paginate(db, stmt, page, page_size, mapper=lambda qb: serialize_question_bank(db, qb))


@router.get("/question-banks/{bank_id}/questions", response_model=list[QuestionOut])
def list_bank_questions(bank_id: int, db: Session = Depends(get_db)):
    qb = db.get(QuestionBank, bank_id)
    if not qb or not qb.is_published:
        raise HTTPException(status_code=404, detail="Question bank not found.")
    stmt = (
        select(Question)
        .where(Question.question_bank_id == bank_id, Question.is_published.is_(True))
        .order_by(Question.order_index.asc(), Question.id.asc())
    )
    return list(db.scalars(stmt).all())


@router.get("/important-questions", response_model=PaginatedResponse[ImportantQuestionOut])
def list_important_questions(
    search: Optional[str] = None,
    priority: Optional[str] = None,
    subject_id: Optional[int] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = (
        select(ImportantQuestion)
        .options(selectinload(ImportantQuestion.subject))
        .where(ImportantQuestion.is_published.is_(True))
    )
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(ImportantQuestion.question.ilike(pattern), ImportantQuestion.topic.ilike(pattern))
        )
    if priority:
        stmt = stmt.where(ImportantQuestion.priority == priority)
    if subject_id is not None:
        stmt = stmt.where(ImportantQuestion.subject_id == subject_id)
    stmt = stmt.order_by(ImportantQuestion.created_at.desc())
    return paginate(db, stmt, page, page_size, mapper=serialize_important_question)


@router.get("/pdfs", response_model=PaginatedResponse[PdfOut])
def list_pdfs(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    subject_id: Optional[int] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = (
        select(PdfResource)
        .options(selectinload(PdfResource.category))
        .where(PdfResource.is_published.is_(True))
    )
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(PdfResource.title.ilike(pattern), PdfResource.description.ilike(pattern)))
    if category_id is not None:
        stmt = stmt.where(PdfResource.category_id == category_id)
    if subject_id is not None:
        stmt = stmt.where(PdfResource.subject_id == subject_id)
    stmt = stmt.order_by(PdfResource.created_at.desc())
    return paginate(db, stmt, page, page_size, mapper=serialize_pdf)


def _stream_pdf(pdf_id: int, disposition: str, db: Session, admin: Optional[AdminUser]):
    pdf = db.get(PdfResource, pdf_id)
    if not pdf:
        raise HTTPException(status_code=404, detail="PDF resource not found.")
    if not pdf.is_published and admin is None:
        raise HTTPException(status_code=403, detail="This PDF is not published.")

    storage = get_storage()
    stream = storage.open_file(pdf.storage_key)

    if disposition == "attachment":
        pdf.download_count += 1
        db.commit()

    def iter_file():
        with stream:
            while chunk := stream.read(64 * 1024):
                yield chunk

    headers = {
        "Content-Disposition": f'{disposition}; filename="{pdf.original_filename}"',
        "X-Content-Type-Options": "nosniff",
    }
    return StreamingResponse(iter_file(), media_type="application/pdf", headers=headers)


@router.get("/pdfs/{pdf_id}/preview")
def preview_pdf(
    pdf_id: int,
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
):
    return _stream_pdf(pdf_id, "inline", db, admin)


@router.get("/pdfs/{pdf_id}/download")
def download_pdf(
    pdf_id: int,
    db: Session = Depends(get_db),
    admin: Optional[AdminUser] = Depends(get_optional_admin),
):
    return _stream_pdf(pdf_id, "attachment", db, admin)


@router.get("/images/{filename}")
def public_image(filename: str):
    if not re.fullmatch(r"[a-f0-9]{32}_image[.]webp", filename):
        raise HTTPException(404, "Image not found.")
    with get_storage().open_file(f"images/{filename}") as stream:
        return Response(stream.read(), media_type="image/webp", headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        })


@router.get("/reels", response_model=PaginatedResponse[ReelOut])
def list_reels(
    search: Optional[str] = None,
    category: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Reel).where(Reel.is_published.is_(True))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Reel.title.ilike(pattern), Reel.caption.ilike(pattern)))
    if category:
        stmt = stmt.where(Reel.category_label == category)
    stmt = stmt.order_by(Reel.sort_order.asc(), Reel.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.get("/portfolio", response_model=PaginatedResponse[PortfolioOut])
def list_portfolio(
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(PortfolioItem).where(PortfolioItem.is_published.is_(True))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(PortfolioItem.title.ilike(pattern), PortfolioItem.description.ilike(pattern))
        )
    stmt = stmt.order_by(PortfolioItem.sort_order.asc(), PortfolioItem.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.get("/promotions", response_model=PaginatedResponse[PromotionOut])
def list_promotions(
    tier: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Promotion).where(Promotion.is_published.is_(True))
    if tier:
        stmt = stmt.where(Promotion.tier == tier)
    stmt = stmt.order_by(Promotion.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.get("/announcements", response_model=list[AnnouncementOut])
def list_announcements(db: Session = Depends(get_db)):
    stmt = (
        select(Announcement)
        .where(Announcement.is_published.is_(True))
        .order_by(Announcement.is_pinned.desc(), Announcement.created_at.desc())
        .limit(20)
    )
    return list(db.scalars(stmt).all())


@router.post("/enquiries", response_model=EnquirySubmitResponse, status_code=201)
def submit_enquiry(payload: EnquiryIn, db: Session = Depends(get_db)):
    ref = f"CB-{secrets.token_hex(3).upper()}"
    row = Enquiry(
        reference_id=ref,
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        inquiry_type=payload.inquiry_type.strip(),
        message=payload.message.strip(),
        status="new",
    )
    db.add(row)
    db.commit()
    return {
        "ok": True,
        "reference_id": ref,
        "message": "Your enquiry has been received and saved successfully.",
    }
