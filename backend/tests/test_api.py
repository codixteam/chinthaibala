from pathlib import Path
import secrets

from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.config import get_settings
from app.database import get_db
from app.main import app
from app.models import AdminUser
from app.security import hash_password

SAMPLE_PDF = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n"


@pytest.fixture()
def env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    db_file = tmp_path / "test_phase2.db"
    storage_dir = tmp_path / "uploads"
    db_url = f"sqlite:///{db_file.as_posix()}"

    monkeypatch.setenv("DATABASE_URL", db_url)
    monkeypatch.setenv("STORAGE_BACKEND", "local")
    monkeypatch.setenv("STORAGE_LOCAL_DIR", str(storage_dir))
    monkeypatch.setenv("MAX_UPLOAD_MB", "1")
    monkeypatch.setenv("JWT_SECRET_KEY", secrets.token_urlsafe(32))
    get_settings.cache_clear()

    # Run Alembic upgrade -> downgrade -> upgrade against fresh DB
    alembic_cfg = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    alembic_cfg.set_main_option("script_location", str(Path(__file__).resolve().parents[1] / "alembic"))
    alembic_cfg.set_main_option("sqlalchemy.url", db_url)
    command.upgrade(alembic_cfg, "head")
    command.downgrade(alembic_cfg, "base")
    command.upgrade(alembic_cfg, "head")

    engine = create_engine(db_url, connect_args={"check_same_thread": False}, future=True)

    @event.listens_for(engine, "connect")
    def _fk(dbapi_connection, _record):
        cur = dbapi_connection.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestingSession = sessionmaker(bind=engine, autoflush=False, autocommit=False, future=True)

    admin_email = "admin.test@example.com"
    admin_password = secrets.token_urlsafe(14)

    with TestingSession() as db:
        db.add(
            AdminUser(
                email=admin_email,
                full_name="Test Admin",
                password_hash=hash_password(admin_password),
                role="admin",
                is_active=True,
            )
        )
        db.commit()

    def override_get_db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield {
            "client": client,
            "email": admin_email,
            "password": admin_password,
            "storage_dir": storage_dir,
        }

    app.dependency_overrides.clear()
    engine.dispose()
    get_settings.cache_clear()


def _login(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    token = res.json()["access_token"]
    assert token
    return token


def test_unauthorized_admin_access_is_blocked(env):
    client = env["client"]
    assert client.get("/api/admin/stats").status_code == 401
    assert client.get("/api/auth/me").status_code == 401
    assert client.post("/api/admin/categories", json={"name": "Nope"}).status_code == 401


def test_auth_login_me_and_logout_revocation(env):
    client = env["client"]
    bad = client.post("/api/auth/login", json={"email": env["email"], "password": "wrong-password-123"})
    assert bad.status_code == 401
    assert "error" in bad.json()

    token = _login(client, env["email"], env["password"])
    headers = {"Authorization": f"Bearer {token}"}

    me = client.get("/api/auth/me", headers=headers)
    assert me.status_code == 200
    assert me.json()["email"] == env["email"]

    logout = client.post("/api/auth/logout", headers=headers)
    assert logout.status_code == 200

    # Token must be rejected after session revocation
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_crud_publish_pagination_and_enquiries(env):
    client = env["client"]
    token = _login(client, env["email"], env["password"])
    h = {"Authorization": f"Bearer {token}"}

    # Category -> Course -> Subject
    cat = client.post("/api/admin/categories", json={"name": "Exam Notes", "scope": "pdf"}, headers=h)
    assert cat.status_code == 201
    cat_id = cat.json()["id"]

    course = client.post(
        "/api/admin/courses",
        json={"title": "Core Track", "level": "UG", "category_id": cat_id, "is_published": True},
        headers=h,
    )
    assert course.status_code == 201

    subject = client.post(
        "/api/admin/subjects",
        json={"name": "Mathematics", "code": "M101", "course_id": course.json()["id"]},
        headers=h,
    )
    assert subject.status_code == 201
    subject_id = subject.json()["id"]

    # Question Bank (draft initially)
    qb = client.post(
        "/api/admin/question-banks",
        json={
            "title": "Algebra Mastery",
            "exam_tag": "Midterm",
            "difficulty": "Intermediate",
            "summary": "Core practice set",
            "subject_id": subject_id,
            "is_published": False,
        },
        headers=h,
    )
    assert qb.status_code == 201
    qb_id = qb.json()["id"]

    # Draft bank hidden from public
    assert client.get("/api/public/question-banks").json()["total"] == 0

    # Add individual question
    q = client.post(
        "/api/admin/questions",
        json={
            "question_bank_id": qb_id,
            "prompt": "Solve 2x + 4 = 10",
            "options_json": ["2", "3", "4", "5"],
            "correct_answer": "3",
            "marks": 2,
        },
        headers=h,
    )
    assert q.status_code == 201

    # Publish bank and verify search/filter
    pub = client.patch(
        f"/api/admin/question-banks/{qb_id}/publish",
        json={"is_published": True},
        headers=h,
    )
    assert pub.status_code == 200
    assert pub.json()["is_published"] is True
    assert pub.json()["question_count"] == 1

    pub_list = client.get("/api/public/question-banks?search=Algebra&difficulty=Intermediate")
    assert pub_list.status_code == 200
    assert pub_list.json()["total"] == 1
    assert len(client.get(f"/api/public/question-banks/{qb_id}/questions").json()) == 1

    # Important question, Reel, Portfolio, Promotion, Announcement
    iq = client.post(
        "/api/admin/important-questions",
        json={"topic": "Linear Eq", "question": "Define slope intercept form.", "is_published": True},
        headers=h,
    )
    assert iq.status_code == 201
    assert client.get("/api/public/important-questions").json()["total"] == 1

    reel = client.post(
        "/api/admin/reels",
        json={
            "title": "Quick Tip 1",
            "instagram_url": "https://www.instagram.com/chinthaibala/",
            "is_published": True,
        },
        headers=h,
    )
    assert reel.status_code == 201
    assert client.get("/api/public/reels").json()["total"] == 1

    pf = client.post(
        "/api/admin/portfolio",
        json={"title": "Workshop Series", "is_published": True},
        headers=h,
    )
    assert pf.status_code == 201
    assert client.get("/api/public/portfolio").json()["total"] == 1

    promo = client.post(
        "/api/admin/promotions",
        json={
            "brand_name": "EduPartner",
            "offer_title": "Launch Discount",
            "is_published": True,
        },
        headers=h,
    )
    assert promo.status_code == 201
    assert client.get("/api/public/promotions").json()["total"] == 1

    ann = client.post(
        "/api/admin/announcements",
        json={"title": "Phase 2 Live", "body": "Fresh notes added", "is_pinned": True, "is_published": True},
        headers=h,
    )
    assert ann.status_code == 201
    assert len(client.get("/api/public/announcements").json()) == 1

    # Public enquiry -> Admin review
    enq = client.post(
        "/api/public/enquiries",
        json={
            "name": "Asha Student",
            "email": "asha@example.com",
            "inquiry_type": "Student Help",
            "message": "Looking for Algebra revision PDFs please.",
        },
    )
    assert enq.status_code == 201
    assert enq.json()["reference_id"].startswith("CB-")

    admin_enq = client.get("/api/admin/enquiries?status=new", headers=h).json()
    assert admin_enq["total"] == 1
    enq_id = admin_enq["items"][0]["id"]
    upd_enq = client.patch(
        f"/api/admin/enquiries/{enq_id}",
        json={"status": "replied", "admin_notes": "Sent link"},
        headers=h,
    )
    assert upd_enq.status_code == 200
    assert upd_enq.json()["status"] == "replied"

    # Settings update -> reflected in public profile
    put_s = client.put(
        "/api/admin/settings",
        json={"settings": {"profile": {"name": "Chinthai Bala", "handle": "@chinthaibala", "tagline": "Updated tagline"}}},
        headers=h,
    )
    assert put_s.status_code == 200
    assert client.get("/api/public/profile").json()["tagline"] == "Updated tagline"

    stats = client.get("/api/admin/stats", headers=h).json()
    assert stats["question_banks"] == 1
    assert stats["questions"] == 1
    assert stats["enquiries_total"] == 1


def test_pdf_upload_validation_preview_download_and_delete(env):
    client = env["client"]
    token = _login(client, env["email"], env["password"])
    h = {"Authorization": f"Bearer {token}"}

    # Reject bad MIME / signature
    bad_mime = client.post(
        "/api/admin/pdfs",
        data={"title": "Invalid TXT"},
        files={"file": ("notes.txt", b"hello", "text/plain")},
        headers=h,
    )
    assert bad_mime.status_code == 400

    bad_magic = client.post(
        "/api/admin/pdfs",
        data={"title": "Fake PDF"},
        files={"file": ("fake.pdf", b"not-a-pdf", "application/pdf")},
        headers=h,
    )
    assert bad_magic.status_code == 400

    # Upload valid draft PDF
    up = client.post(
        "/api/admin/pdfs",
        data={"title": "Unit 1 Guide", "description": "Summary PDF", "is_published": "false"},
        files={"file": ("unit-1.pdf", SAMPLE_PDF, "application/pdf")},
        headers=h,
    )
    assert up.status_code == 201, up.text
    pdf_id = up.json()["id"]

    # Draft PDF blocked for unauthenticated client (no cookies), allowed for admin
    with TestClient(app) as anon:
        assert anon.get(f"/api/public/pdfs/{pdf_id}/preview").status_code == 403
    admin_prev = client.get(f"/api/public/pdfs/{pdf_id}/preview", headers=h)
    assert admin_prev.status_code == 200
    assert "inline" in admin_prev.headers["content-disposition"]

    # Publish -> public preview & download increments count
    assert client.patch(f"/api/admin/pdfs/{pdf_id}/publish", json={"is_published": True}, headers=h).status_code == 200
    with TestClient(app) as anon:
        pub_prev = anon.get(f"/api/public/pdfs/{pdf_id}/preview")
        assert pub_prev.status_code == 200
        pub_dl = anon.get(f"/api/public/pdfs/{pdf_id}/download")
        assert pub_dl.status_code == 200
        assert "attachment" in pub_dl.headers["content-disposition"]
        assert pub_dl.content.startswith(b"%PDF-")

    listed = client.get("/api/public/pdfs").json()
    assert listed["items"][0]["download_count"] == 1

    # Delete removes DB row and stored file
    stored_files = list(env["storage_dir"].rglob("*.pdf"))
    assert len(stored_files) == 1
    assert client.delete(f"/api/admin/pdfs/{pdf_id}", headers=h).status_code == 204
    assert client.get(f"/api/public/pdfs/{pdf_id}/preview").status_code == 404
    assert list(env["storage_dir"].rglob("*.pdf")) == []
