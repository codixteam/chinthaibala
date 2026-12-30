from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models import ImportantQuestion, PdfResource, Question, QuestionBank

settings = get_settings()


def serialize_question_bank(db: Session, qb: QuestionBank) -> dict:
    q_count = int(
        db.scalar(select(func.count(Question.id)).where(Question.question_bank_id == qb.id)) or 0
    )
    return {
        "id": qb.id,
        "title": qb.title,
        "slug": qb.slug,
        "exam_tag": qb.exam_tag,
        "difficulty": qb.difficulty,
        "summary": qb.summary,
        "accent": qb.accent,
        "is_published": qb.is_published,
        "subject_id": qb.subject_id,
        "subject_name": qb.subject.name if qb.subject else None,
        "category_id": qb.category_id,
        "question_count": q_count,
        "created_at": qb.created_at,
        "updated_at": qb.updated_at,
    }


def serialize_important_question(iq: ImportantQuestion) -> dict:
    return {
        "id": iq.id,
        "topic": iq.topic,
        "question": iq.question,
        "answer_outline": iq.answer_outline,
        "priority": iq.priority,
        "marks_label": iq.marks_label,
        "accent": iq.accent,
        "is_published": iq.is_published,
        "subject_id": iq.subject_id,
        "subject_name": iq.subject.name if iq.subject else None,
        "created_at": iq.created_at,
    }


def serialize_pdf(pdf: PdfResource) -> dict:
    prefix = settings.api_prefix
    return {
        "id": pdf.id,
        "title": pdf.title,
        "description": pdf.description,
        "pages_label": pdf.pages_label,
        "accent": pdf.accent,
        "original_filename": pdf.original_filename,
        "storage_backend": pdf.storage_backend,
        "content_type": pdf.content_type,
        "file_size_bytes": pdf.file_size_bytes,
        "download_count": pdf.download_count,
        "is_published": pdf.is_published,
        "category_id": pdf.category_id,
        "category_name": pdf.category.name if pdf.category else None,
        "subject_id": pdf.subject_id,
        "preview_url": f"{prefix}/public/pdfs/{pdf.id}/preview",
        "download_url": f"{prefix}/public/pdfs/{pdf.id}/download",
        "created_at": pdf.created_at,
        "updated_at": pdf.updated_at,
    }
