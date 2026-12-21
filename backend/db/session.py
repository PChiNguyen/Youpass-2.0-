# db/session.py
import os
from collections.abc import Generator

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from core.config import settings

if not os.getenv("TESTING"):
    load_dotenv()

DATABASE_URL = (
    os.getenv("DATABASE_URL")
    or getattr(settings, "SQLALCHEMY_DATABASE_URL", None)
    or "sqlite:///./test.db"
)
engine = create_engine(DATABASE_URL, echo=False, pool_pre_ping=True)
Sessionlocal = sessionmaker(bind=engine, autocommit=False, autoflush=False)


def get_db() -> Generator[Session, None, None]:
    db = Sessionlocal()
    try:
        yield db
    finally:
        db.close()
