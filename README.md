# Chinthai Bala — Phase 1 Web Platform

Personal branding, educational resource, and business promotion website for **Chinthai Bala** ([@chinthaibala](https://www.instagram.com/chinthaibala/)).

## Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS v4, Motion, React Router, Lucide Icons
- **Backend:** FastAPI, SQLAlchemy, PostgreSQL (`psycopg` v3), Pydantic Settings

## Local Setup

### Frontend
```powershell
cd frontend
npm install
npm run dev
```
Runs at `http://localhost:5173`. Uses centralized mock API data (`VITE_USE_MOCK_API=true`) in Phase 1.

### Backend
```powershell
cd backend
python -m pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Health check: `http://127.0.0.1:8000/api/health`. Copy `.env.example` to `.env` and update `DATABASE_URL` when local PostgreSQL is running.

## Client Assets Notice
Only verified client details (`Chinthai Bala`, `@chinthaibala`, and `https://www.instagram.com/chinthaibala/`) are included as factual data. Missing assets (portrait, bio copy, PDFs, reel embeds, sponsor details, and contact endpoints) are clearly marked as placeholders for Phase 2 replacement.
