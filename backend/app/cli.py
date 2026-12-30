"""CLI utilities for local admin bootstrapping (no hardcoded credentials).

Usage:
    python -m app.cli create-admin
Uses ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME from environment or prompts interactively.
"""

import argparse
import getpass
import os
import sys

from sqlalchemy import select

from app.database import SessionLocal
from app.models import AdminUser
from app.security import hash_password


def create_admin() -> None:
    email = (os.getenv("ADMIN_EMAIL") or input("Admin email: ")).strip().lower()
    full_name = (os.getenv("ADMIN_NAME") or input("Admin full name [Chinthai Bala Admin]: ")).strip()
    if not full_name:
        full_name = "Chinthai Bala Admin"
    password = os.getenv("ADMIN_PASSWORD") or getpass.getpass("Admin password (min 10 chars): ")

    if not email or "@" not in email:
        print("Error: valid email is required.", file=sys.stderr)
        sys.exit(1)
    if len(password) < 10:
        print("Error: password must be at least 10 characters.", file=sys.stderr)
        sys.exit(1)

    with SessionLocal() as db:
        existing = db.scalar(select(AdminUser).where(AdminUser.email == email))
        if existing:
            print(f"Admin user already exists: {email}")
            return
        user = AdminUser(
            email=email,
            full_name=full_name,
            password_hash=hash_password(password),
            role="admin",
            is_active=True,
        )
        db.add(user)
        db.commit()
        print(f"Created admin user: {email}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Chinthai Bala backend CLI")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("create-admin", help="Bootstrap an admin user from env vars or prompt")
    args = parser.parse_args()
    if args.command == "create-admin":
        create_admin()


if __name__ == "__main__":
    main()
