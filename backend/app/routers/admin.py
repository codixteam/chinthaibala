from typing import Optional

from io import BytesIO

from PIL import Image, ImageOps, UnidentifiedImageError
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.config import get_settings
from app.database import get_db
from app.models import (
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
from app.pagination import PaginatedResponse, paginate, slugify
from app.schemas import (
    AdminStatsOut,
    AnnouncementIn,
    AnnouncementOut,
    CategoryIn,
    CategoryOut,
    CourseIn,
    CourseOut,
    EnquiryOut,
    EnquiryUpdate,
    ImportantQuestionIn,
    ImportantQuestionOut,
    PdfOut,
    PdfUpdate,
    PortfolioIn,
    PortfolioOut,
    PromotionIn,
    PromotionOut,
    PublishToggleIn,
    QuestionBankIn,
    QuestionBankOut,
    QuestionIn,
    QuestionOut,
    QuestionUpdate,
    ReelIn,
    ReelOut,
    SiteSettingUpdate,
    SubjectIn,
    SubjectOut,
)
from app.security import require_admin
from app.serializers import serialize_important_question, serialize_pdf, serialize_question_bank
from app.storage import get_storage, validate_pdf_upload

settings = get_settings()
router = APIRouter(
    prefix="/admin",
    tags=["Admin"],
    dependencies=[Depends(require_admin)],
)


def _count(db: Session, model, *filters) -> int:
    stmt = select(func.count()).select_from(model)
    if filters:
        stmt = stmt.where(*filters)
    return int(db.scalar(stmt) or 0)


def _get_or_404(db: Session, model, item_id: int, label: str = "Record"):
    obj = db.get(model, item_id)
    if obj is None:
        raise HTTPException(status_code=404, detail=f"{label} not found.")
    return obj


@router.get("/stats", response_model=AdminStatsOut)
def get_stats(db: Session = Depends(get_db)):
    return {
        "question_banks": _count(db, QuestionBank),
        "published_question_banks": _count(db, QuestionBank, QuestionBank.is_published.is_(True)),
        "questions": _count(db, Question),
        "important_questions": _count(db, ImportantQuestion),
        "pdfs": _count(db, PdfResource),
        "published_pdfs": _count(db, PdfResource, PdfResource.is_published.is_(True)),
        "reels": _count(db, Reel),
        "portfolio_items": _count(db, PortfolioItem),
        "promotions": _count(db, Promotion),
        "announcements": _count(db, Announcement),
        "categories": _count(db, Category),
        "subjects": _count(db, Subject),
        "enquiries_total": _count(db, Enquiry),
        "enquiries_new": _count(db, Enquiry, Enquiry.status == "new"),
    }


# --- Categories ---
@router.get("/categories", response_model=list[CategoryOut])
def admin_list_categories(scope: Optional[str] = None, db: Session = Depends(get_db)):
    stmt = select(Category)
    if scope:
        stmt = stmt.where(Category.scope == scope)
    return list(db.scalars(stmt.order_by(Category.name.asc())).all())


@router.post("/categories", response_model=CategoryOut, status_code=201)
def admin_create_category(payload: CategoryIn, db: Session = Depends(get_db)):
    row = Category(
        name=payload.name.strip(),
        slug=slugify(payload.slug or payload.name),
        scope=payload.scope.strip().lower(),
        description=payload.description.strip(),
        is_active=payload.is_active,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/categories/{item_id}", response_model=CategoryOut)
def admin_update_category(item_id: int, payload: CategoryIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Category, item_id, "Category")
    row.name = payload.name.strip()
    row.slug = slugify(payload.slug or payload.name)
    row.scope = payload.scope.strip().lower()
    row.description = payload.description.strip()
    row.is_active = payload.is_active
    db.commit()
    db.refresh(row)
    return row


@router.delete("/categories/{item_id}", status_code=204)
def admin_delete_category(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Category, item_id, "Category")
    db.delete(row)
    db.commit()


# --- Courses ---
@router.get("/courses", response_model=list[CourseOut])
def admin_list_courses(db: Session = Depends(get_db)):
    return list(db.scalars(select(Course).order_by(Course.title.asc())).all())


@router.post("/courses", response_model=CourseOut, status_code=201)
def admin_create_course(payload: CourseIn, db: Session = Depends(get_db)):
    row = Course(
        title=payload.title.strip(),
        slug=slugify(payload.slug or payload.title),
        description=payload.description.strip(),
        level=payload.level.strip(),
        accent=payload.accent,
        is_published=payload.is_published,
        category_id=payload.category_id,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/courses/{item_id}", response_model=CourseOut)
def admin_update_course(item_id: int, payload: CourseIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Course, item_id, "Course")
    row.title = payload.title.strip()
    row.slug = slugify(payload.slug or payload.title)
    row.description = payload.description.strip()
    row.level = payload.level.strip()
    row.accent = payload.accent
    row.is_published = payload.is_published
    row.category_id = payload.category_id
    db.commit()
    db.refresh(row)
    return row


@router.delete("/courses/{item_id}", status_code=204)
def admin_delete_course(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Course, item_id, "Course")
    db.delete(row)
    db.commit()


# --- Subjects ---
@router.get("/subjects", response_model=list[SubjectOut])
def admin_list_subjects(course_id: Optional[int] = None, db: Session = Depends(get_db)):
    stmt = select(Subject)
    if course_id is not None:
        stmt = stmt.where(Subject.course_id == course_id)
    return list(db.scalars(stmt.order_by(Subject.name.asc())).all())


@router.post("/subjects", response_model=SubjectOut, status_code=201)
def admin_create_subject(payload: SubjectIn, db: Session = Depends(get_db)):
    row = Subject(
        name=payload.name.strip(),
        slug=slugify(payload.slug or payload.name),
        code=payload.code.strip(),
        description=payload.description.strip(),
        is_active=payload.is_active,
        course_id=payload.course_id,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/subjects/{item_id}", response_model=SubjectOut)
def admin_update_subject(item_id: int, payload: SubjectIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Subject, item_id, "Subject")
    row.name = payload.name.strip()
    row.slug = slugify(payload.slug or payload.name)
    row.code = payload.code.strip()
    row.description = payload.description.strip()
    row.is_active = payload.is_active
    row.course_id = payload.course_id
    db.commit()
    db.refresh(row)
    return row


@router.delete("/subjects/{item_id}", status_code=204)
def admin_delete_subject(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Subject, item_id, "Subject")
    db.delete(row)
    db.commit()


# --- Question Banks & Individual Questions ---
@router.get("/question-banks", response_model=PaginatedResponse[QuestionBankOut])
def admin_list_question_banks(
    search: Optional[str] = None,
    difficulty: Optional[str] = None,
    published: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(QuestionBank).options(selectinload(QuestionBank.subject))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(QuestionBank.title.ilike(pattern), QuestionBank.summary.ilike(pattern)))
    if difficulty:
        stmt = stmt.where(QuestionBank.difficulty == difficulty)
    if published is not None:
        stmt = stmt.where(QuestionBank.is_published.is_(published))
    stmt = stmt.order_by(QuestionBank.updated_at.desc())
    return paginate(db, stmt, page, page_size, mapper=lambda qb: serialize_question_bank(db, qb))


@router.post("/question-banks", response_model=QuestionBankOut, status_code=201)
def admin_create_question_bank(payload: QuestionBankIn, db: Session = Depends(get_db)):
    row = QuestionBank(
        title=payload.title.strip(),
        slug=slugify(payload.slug or payload.title),
        exam_tag=payload.exam_tag.strip(),
        difficulty=payload.difficulty,
        summary=payload.summary.strip(),
        accent=payload.accent,
        is_published=payload.is_published,
        subject_id=payload.subject_id,
        category_id=payload.category_id,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize_question_bank(db, row)


@router.put("/question-banks/{item_id}", response_model=QuestionBankOut)
def admin_update_question_bank(item_id: int, payload: QuestionBankIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, QuestionBank, item_id, "Question bank")
    row.title = payload.title.strip()
    row.slug = slugify(payload.slug or payload.title)
    row.exam_tag = payload.exam_tag.strip()
    row.difficulty = payload.difficulty
    row.summary = payload.summary.strip()
    row.accent = payload.accent
    row.is_published = payload.is_published
    row.subject_id = payload.subject_id
    row.category_id = payload.category_id
    db.commit()
    db.refresh(row)
    return serialize_question_bank(db, row)


@router.patch("/question-banks/{item_id}/publish", response_model=QuestionBankOut)
def admin_publish_question_bank(
    item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)
):
    row = _get_or_404(db, QuestionBank, item_id, "Question bank")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return serialize_question_bank(db, row)


@router.delete("/question-banks/{item_id}", status_code=204)
def admin_delete_question_bank(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, QuestionBank, item_id, "Question bank")
    db.delete(row)
    db.commit()


@router.get("/question-banks/{bank_id}/questions", response_model=list[QuestionOut])
def admin_list_questions(bank_id: int, db: Session = Depends(get_db)):
    _get_or_404(db, QuestionBank, bank_id, "Question bank")
    stmt = (
        select(Question)
        .where(Question.question_bank_id == bank_id)
        .order_by(Question.order_index.asc(), Question.id.asc())
    )
    return list(db.scalars(stmt).all())


@router.post("/questions", response_model=QuestionOut, status_code=201)
def admin_create_question(payload: QuestionIn, db: Session = Depends(get_db)):
    _get_or_404(db, QuestionBank, payload.question_bank_id, "Question bank")
    row = Question(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/questions/{item_id}", response_model=QuestionOut)
def admin_update_question(item_id: int, payload: QuestionUpdate, db: Session = Depends(get_db)):
    row = _get_or_404(db, Question, item_id, "Question")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/questions/{item_id}", status_code=204)
def admin_delete_question(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Question, item_id, "Question")
    db.delete(row)
    db.commit()


# --- Important Questions ---
@router.get("/important-questions", response_model=PaginatedResponse[ImportantQuestionOut])
def admin_list_important_questions(
    search: Optional[str] = None,
    priority: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(ImportantQuestion).options(selectinload(ImportantQuestion.subject))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(ImportantQuestion.question.ilike(pattern), ImportantQuestion.topic.ilike(pattern))
        )
    if priority:
        stmt = stmt.where(ImportantQuestion.priority == priority)
    stmt = stmt.order_by(ImportantQuestion.created_at.desc())
    return paginate(db, stmt, page, page_size, mapper=serialize_important_question)


@router.post("/important-questions", response_model=ImportantQuestionOut, status_code=201)
def admin_create_important_question(payload: ImportantQuestionIn, db: Session = Depends(get_db)):
    row = ImportantQuestion(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize_important_question(row)


@router.put("/important-questions/{item_id}", response_model=ImportantQuestionOut)
def admin_update_important_question(
    item_id: int, payload: ImportantQuestionIn, db: Session = Depends(get_db)
):
    row = _get_or_404(db, ImportantQuestion, item_id, "Important question")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return serialize_important_question(row)


@router.patch("/important-questions/{item_id}/publish", response_model=ImportantQuestionOut)
def admin_publish_important_question(
    item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)
):
    row = _get_or_404(db, ImportantQuestion, item_id, "Important question")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return serialize_important_question(row)


@router.delete("/important-questions/{item_id}", status_code=204)
def admin_delete_important_question(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, ImportantQuestion, item_id, "Important question")
    db.delete(row)
    db.commit()


# --- PDF Upload / Management ---
@router.get("/pdfs", response_model=PaginatedResponse[PdfOut])
def admin_list_pdfs(
    search: Optional[str] = None,
    category_id: Optional[int] = None,
    published: Optional[bool] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(PdfResource).options(selectinload(PdfResource.category))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(PdfResource.title.ilike(pattern), PdfResource.description.ilike(pattern)))
    if category_id is not None:
        stmt = stmt.where(PdfResource.category_id == category_id)
    if published is not None:
        stmt = stmt.where(PdfResource.is_published.is_(published))
    stmt = stmt.order_by(PdfResource.created_at.desc())
    return paginate(db, stmt, page, page_size, mapper=serialize_pdf)


@router.post("/pdfs", response_model=PdfOut, status_code=201)
async def admin_upload_pdf(
    title: str = Form(..., min_length=2, max_length=200),
    description: str = Form(default=""),
    pages_label: str = Form(default=""),
    accent: str = Form(default="sky"),
    category_id: Optional[int] = Form(default=None),
    subject_id: Optional[int] = Form(default=None),
    is_published: bool = Form(default=False),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    content = await file.read()
    safe_name = validate_pdf_upload(file, content, settings.max_upload_bytes)
    storage = get_storage()
    storage_key = storage.save_bytes(content, safe_name, prefix="pdfs")

    row = PdfResource(
        title=title.strip(),
        description=description.strip(),
        pages_label=pages_label.strip(),
        accent=accent if accent in {"mint", "sky", "violet", "orange"} else "sky",
        original_filename=safe_name,
        storage_key=storage_key,
        storage_backend=storage.name,
        content_type="application/pdf",
        file_size_bytes=len(content),
        category_id=category_id,
        subject_id=subject_id,
        is_published=is_published,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return serialize_pdf(row)


@router.patch("/pdfs/{item_id}", response_model=PdfOut)
def admin_update_pdf(item_id: int, payload: PdfUpdate, db: Session = Depends(get_db)):
    row = _get_or_404(db, PdfResource, item_id, "PDF resource")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return serialize_pdf(row)


@router.patch("/pdfs/{item_id}/publish", response_model=PdfOut)
def admin_publish_pdf(item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, PdfResource, item_id, "PDF resource")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return serialize_pdf(row)


@router.delete("/pdfs/{item_id}", status_code=204)
def admin_delete_pdf(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, PdfResource, item_id, "PDF resource")
    storage_key = row.storage_key
    db.delete(row)
    db.commit()
    get_storage().delete(storage_key)


# --- Reels ---
@router.get("/reels", response_model=PaginatedResponse[ReelOut])
def admin_list_reels(
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Reel)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(or_(Reel.title.ilike(pattern), Reel.caption.ilike(pattern)))
    stmt = stmt.order_by(Reel.sort_order.asc(), Reel.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.post("/reels", response_model=ReelOut, status_code=201)
def admin_create_reel(payload: ReelIn, db: Session = Depends(get_db)):
    row = Reel(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/reels/{item_id}", response_model=ReelOut)
def admin_update_reel(item_id: int, payload: ReelIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Reel, item_id, "Reel")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/reels/{item_id}/publish", response_model=ReelOut)
def admin_publish_reel(item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Reel, item_id, "Reel")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return row


@router.delete("/reels/{item_id}", status_code=204)
def admin_delete_reel(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Reel, item_id, "Reel")
    db.delete(row)
    db.commit()


# --- Portfolio ---
@router.get("/portfolio", response_model=PaginatedResponse[PortfolioOut])
def admin_list_portfolio(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(PortfolioItem).order_by(PortfolioItem.sort_order.asc(), PortfolioItem.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.post("/portfolio", response_model=PortfolioOut, status_code=201)
def admin_create_portfolio(payload: PortfolioIn, db: Session = Depends(get_db)):
    row = PortfolioItem(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/portfolio/{item_id}", response_model=PortfolioOut)
def admin_update_portfolio(item_id: int, payload: PortfolioIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, PortfolioItem, item_id, "Portfolio item")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/portfolio/{item_id}", status_code=204)
def admin_delete_portfolio(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, PortfolioItem, item_id, "Portfolio item")
    db.delete(row)
    db.commit()


# --- Promotions ---
@router.get("/promotions", response_model=PaginatedResponse[PromotionOut])
def admin_list_promotions(
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Promotion)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(Promotion.brand_name.ilike(pattern), Promotion.offer_title.ilike(pattern))
        )
    stmt = stmt.order_by(Promotion.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.post("/promotions", response_model=PromotionOut, status_code=201)
def admin_create_promotion(payload: PromotionIn, db: Session = Depends(get_db)):
    row = Promotion(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/promotions/{item_id}", response_model=PromotionOut)
def admin_update_promotion(item_id: int, payload: PromotionIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Promotion, item_id, "Promotion")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/promotions/{item_id}/publish", response_model=PromotionOut)
def admin_publish_promotion(item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Promotion, item_id, "Promotion")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return row


@router.delete("/promotions/{item_id}", status_code=204)
def admin_delete_promotion(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Promotion, item_id, "Promotion")
    db.delete(row)
    db.commit()


# --- Announcements ---
@router.get("/announcements", response_model=list[AnnouncementOut])
def admin_list_announcements(db: Session = Depends(get_db)):
    stmt = select(Announcement).order_by(Announcement.is_pinned.desc(), Announcement.created_at.desc())
    return list(db.scalars(stmt).all())


@router.post("/announcements", response_model=AnnouncementOut, status_code=201)
def admin_create_announcement(payload: AnnouncementIn, db: Session = Depends(get_db)):
    row = Announcement(**payload.model_dump())
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@router.put("/announcements/{item_id}", response_model=AnnouncementOut)
def admin_update_announcement(item_id: int, payload: AnnouncementIn, db: Session = Depends(get_db)):
    row = _get_or_404(db, Announcement, item_id, "Announcement")
    for field, value in payload.model_dump().items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.patch("/announcements/{item_id}/publish", response_model=AnnouncementOut)
def admin_publish_announcement(
    item_id: int, payload: PublishToggleIn, db: Session = Depends(get_db)
):
    row = _get_or_404(db, Announcement, item_id, "Announcement")
    row.is_published = payload.is_published
    db.commit()
    db.refresh(row)
    return row


@router.delete("/announcements/{item_id}", status_code=204)
def admin_delete_announcement(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Announcement, item_id, "Announcement")
    db.delete(row)
    db.commit()


# --- Enquiries ---
@router.get("/enquiries", response_model=PaginatedResponse[EnquiryOut])
def admin_list_enquiries(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = None,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    stmt = select(Enquiry)
    if status_filter:
        stmt = stmt.where(Enquiry.status == status_filter)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(Enquiry.name.ilike(pattern), Enquiry.email.ilike(pattern), Enquiry.message.ilike(pattern))
        )
    stmt = stmt.order_by(Enquiry.created_at.desc())
    return paginate(db, stmt, page, page_size)


@router.patch("/enquiries/{item_id}", response_model=EnquiryOut)
def admin_update_enquiry(item_id: int, payload: EnquiryUpdate, db: Session = Depends(get_db)):
    row = _get_or_404(db, Enquiry, item_id, "Enquiry")
    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return row


@router.delete("/enquiries/{item_id}", status_code=204)
def admin_delete_enquiry(item_id: int, db: Session = Depends(get_db)):
    row = _get_or_404(db, Enquiry, item_id, "Enquiry")
    db.delete(row)
    db.commit()


# --- Website Settings & Profile ---
@router.post("/images", status_code=201)
def upload_image(file: UploadFile = File(...)):
    limit = min(settings.max_upload_bytes, 8 * 1024 * 1024)
    content = file.file.read(limit + 1)
    if len(content) > limit:
        raise HTTPException(413, "Image exceeds the upload limit.")
    output = BytesIO()
    try:
        with Image.open(BytesIO(content), formats=["JPEG", "PNG", "WEBP"]) as image:
            if image.width * image.height > 24_000_000:
                raise HTTPException(413, "Image exceeds 24 megapixels.")
            image.thumbnail((1920, 1920))
            clean = ImageOps.exif_transpose(image).convert("RGBA")
            clean.info.clear()
            clean.save(output, format="WEBP", quality=88)
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(400, "Choose a valid JPEG, PNG or WebP image.") from exc
    key = get_storage().save_bytes(output.getvalue(), "image.webp", prefix="images")
    return {"path": f"/public/{key}"}


@router.get("/settings")
def admin_get_settings(db: Session = Depends(get_db)):
    rows = db.scalars(select(SiteSetting)).all()
    return {"settings": {row.key: row.value_json for row in rows}}


@router.put("/settings")
def admin_put_settings(payload: SiteSettingUpdate, db: Session = Depends(get_db)):
    for key, value in payload.settings.items():
        safe_key = key.strip()[:100]
        if not safe_key:
            continue
        val = value if isinstance(value, dict) else {"value": value}
        existing = db.scalar(select(SiteSetting).where(SiteSetting.key == safe_key))
        if existing:
            existing.value_json = val
        else:
            db.add(SiteSetting(key=safe_key, value_json=val))
    db.commit()
    rows = db.scalars(select(SiteSetting)).all()
    return {"settings": {row.key: row.value_json for row in rows}}
