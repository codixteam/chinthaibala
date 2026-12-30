from datetime import datetime
from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

AccentType = Literal["mint", "sky", "violet", "orange"]
DifficultyType = Literal["Foundation", "Intermediate", "Advanced"]
PriorityType = Literal["High", "Must Revise", "Concept Core"]
TierType = Literal["Featured", "Partner", "Sponsored"]
EnquiryStatusType = Literal["new", "in_review", "replied", "archived"]


class OrmModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# --- Auth ---
class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class AdminUserOut(OrmModel):
    id: int
    email: EmailStr
    full_name: str
    role: str
    is_active: bool
    last_login_at: Optional[datetime] = None


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_at: datetime
    user: AdminUserOut


# --- Categories ---
class CategoryIn(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    slug: Optional[str] = Field(default=None, max_length=120)
    scope: str = Field(default="general", max_length=40)
    description: str = ""
    is_active: bool = True


class CategoryOut(OrmModel):
    id: int
    name: str
    slug: str
    scope: str
    description: str
    is_active: bool
    created_at: datetime


# --- Courses ---
class CourseIn(BaseModel):
    title: str = Field(min_length=2, max_length=160)
    slug: Optional[str] = Field(default=None, max_length=180)
    description: str = ""
    level: str = ""
    accent: AccentType = "sky"
    is_published: bool = True
    category_id: Optional[int] = None


class CourseOut(OrmModel):
    id: int
    title: str
    slug: str
    description: str
    level: str
    accent: str
    is_published: bool
    category_id: Optional[int] = None
    created_at: datetime


# --- Subjects ---
class SubjectIn(BaseModel):
    name: str = Field(min_length=2, max_length=140)
    slug: Optional[str] = Field(default=None, max_length=160)
    code: str = Field(default="", max_length=40)
    description: str = ""
    is_active: bool = True
    course_id: Optional[int] = None


class SubjectOut(OrmModel):
    id: int
    name: str
    slug: str
    code: str
    description: str
    is_active: bool
    course_id: Optional[int] = None
    created_at: datetime


# --- Question Banks & Questions ---
class QuestionBankIn(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    slug: Optional[str] = Field(default=None, max_length=200)
    exam_tag: str = Field(default="General", max_length=100)
    difficulty: DifficultyType = "Foundation"
    summary: str = ""
    accent: AccentType = "mint"
    is_published: bool = False
    subject_id: Optional[int] = None
    category_id: Optional[int] = None


class QuestionBankOut(OrmModel):
    id: int
    title: str
    slug: str
    exam_tag: str
    difficulty: str
    summary: str
    accent: str
    is_published: bool
    subject_id: Optional[int] = None
    subject_name: Optional[str] = None
    category_id: Optional[int] = None
    question_count: int = 0
    created_at: datetime
    updated_at: datetime


class QuestionIn(BaseModel):
    question_bank_id: int
    prompt: str = Field(min_length=3)
    options_json: Optional[list[str]] = None
    correct_answer: str = ""
    explanation: str = ""
    marks: int = Field(default=1, ge=1, le=100)
    order_index: int = Field(default=0, ge=0)
    is_published: bool = True


class QuestionUpdate(BaseModel):
    prompt: Optional[str] = Field(default=None, min_length=3)
    options_json: Optional[list[str]] = None
    correct_answer: Optional[str] = None
    explanation: Optional[str] = None
    marks: Optional[int] = Field(default=None, ge=1, le=100)
    order_index: Optional[int] = Field(default=None, ge=0)
    is_published: Optional[bool] = None


class QuestionOut(OrmModel):
    id: int
    question_bank_id: int
    prompt: str
    options_json: Optional[list[str]] = None
    correct_answer: str
    explanation: str
    marks: int
    order_index: int
    is_published: bool
    created_at: datetime


# --- Important Questions ---
class ImportantQuestionIn(BaseModel):
    topic: str = Field(min_length=2, max_length=160)
    question: str = Field(min_length=5)
    answer_outline: str = ""
    priority: PriorityType = "High"
    marks_label: str = Field(default="Marks TBD", max_length=40)
    accent: AccentType = "orange"
    is_published: bool = False
    subject_id: Optional[int] = None


class ImportantQuestionOut(OrmModel):
    id: int
    topic: str
    question: str
    answer_outline: str
    priority: str
    marks_label: str
    accent: str
    is_published: bool
    subject_id: Optional[int] = None
    subject_name: Optional[str] = None
    created_at: datetime


# --- PDF Library ---
class PdfUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    description: Optional[str] = None
    pages_label: Optional[str] = Field(default=None, max_length=60)
    accent: Optional[AccentType] = None
    category_id: Optional[int] = None
    subject_id: Optional[int] = None
    is_published: Optional[bool] = None


class PdfOut(OrmModel):
    id: int
    title: str
    description: str
    pages_label: str
    accent: str
    original_filename: str
    storage_backend: str
    content_type: str
    file_size_bytes: int
    download_count: int
    is_published: bool
    category_id: Optional[int] = None
    category_name: Optional[str] = None
    subject_id: Optional[int] = None
    preview_url: str
    download_url: str
    created_at: datetime
    updated_at: datetime


# --- Reels ---
class ReelIn(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    category_label: str = Field(default="Study Tips", max_length=80)
    duration_label: str = Field(default="0:45", max_length=32)
    caption: str = ""
    instagram_url: str = Field(min_length=8, max_length=500)
    thumbnail_url: Optional[str] = Field(default=None, max_length=500)
    accent: AccentType = "violet"
    is_published: bool = False
    sort_order: int = 0


class ReelOut(OrmModel):
    id: int
    title: str
    category_label: str
    duration_label: str
    caption: str
    instagram_url: str
    thumbnail_url: Optional[str] = None
    accent: str
    is_published: bool
    sort_order: int
    created_at: datetime


# --- Portfolio ---
class PortfolioIn(BaseModel):
    title: str = Field(min_length=2, max_length=180)
    subtitle: str = Field(default="", max_length=220)
    description: str = ""
    category_label: str = Field(default="Project", max_length=80)
    media_url: Optional[str] = Field(default=None, max_length=500)
    external_url: Optional[str] = Field(default=None, max_length=500)
    accent: AccentType = "mint"
    is_published: bool = False
    sort_order: int = 0


class PortfolioOut(OrmModel):
    id: int
    title: str
    subtitle: str
    description: str
    category_label: str
    media_url: Optional[str] = None
    external_url: Optional[str] = None
    accent: str
    is_published: bool
    sort_order: int
    created_at: datetime


# --- Promotions ---
class PromotionIn(BaseModel):
    brand_name: str = Field(min_length=2, max_length=160)
    category_label: str = Field(default="Partner", max_length=80)
    offer_title: str = Field(min_length=2, max_length=200)
    description: str = ""
    cta_label: str = Field(default="Learn More", max_length=60)
    external_url: Optional[str] = Field(default=None, max_length=500)
    tier: TierType = "Partner"
    accent: AccentType = "orange"
    is_published: bool = False
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None


class PromotionOut(OrmModel):
    id: int
    brand_name: str
    category_label: str
    offer_title: str
    description: str
    cta_label: str
    external_url: Optional[str] = None
    tier: str
    accent: str
    is_published: bool
    starts_at: Optional[datetime] = None
    ends_at: Optional[datetime] = None
    created_at: datetime


# --- Announcements ---
class AnnouncementIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    body: str = ""
    badge_label: str = Field(default="Update", max_length=40)
    link_url: Optional[str] = Field(default=None, max_length=500)
    accent: AccentType = "sky"
    is_pinned: bool = False
    is_published: bool = False


class AnnouncementOut(OrmModel):
    id: int
    title: str
    body: str
    badge_label: str
    link_url: Optional[str] = None
    accent: str
    is_pinned: bool
    is_published: bool
    created_at: datetime


# --- Enquiries ---
class EnquiryIn(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    inquiry_type: str = Field(default="General", max_length=60)
    message: str = Field(min_length=10, max_length=4000)


class EnquiryUpdate(BaseModel):
    status: Optional[EnquiryStatusType] = None
    admin_notes: Optional[str] = None


class EnquiryOut(OrmModel):
    id: int
    reference_id: str
    name: str
    email: str
    inquiry_type: str
    message: str
    status: str
    admin_notes: str
    created_at: datetime


class EnquirySubmitResponse(BaseModel):
    ok: bool
    reference_id: str
    message: str


# --- Settings ---
class SiteSettingUpdate(BaseModel):
    settings: dict[str, Any]


class PublishToggleIn(BaseModel):
    is_published: bool


class AdminStatsOut(BaseModel):
    question_banks: int
    published_question_banks: int
    questions: int
    important_questions: int
    pdfs: int
    published_pdfs: int
    reels: int
    portfolio_items: int
    promotions: int
    announcements: int
    categories: int
    subjects: int
    enquiries_total: int
    enquiries_new: int
