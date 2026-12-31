import logging
from datetime import UTC, datetime

from fastapi import Depends, FastAPI, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from api import auth, submission_api, test_api, writing_rubric_api
from core.config import settings
from core.exception_handlers import register_exception_handlers
from db.session import get_db

# 1. LOGGING CONFIGURATION
logging.basicConfig(level=logging.INFO, format="%(asctime)s - [%(levelname)s] - %(message)s")
logger = logging.getLogger("uvicorn.error")

# 2. FASTAPI APPLICATION INITIALIZATION
app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Backend API for YouPass 2.0 IELTS preparation platform.",
    version="2.0.0",
)

# 3. CORS CONFIGURATION
allowed_origins = [
    origin.strip().rstrip("/") for origin in settings.BACKEND_CORS_ORIGINS if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
register_exception_handlers(app)
app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(test_api.router, prefix="/api/tests", tags=["Tests"])
app.include_router(submission_api.router, prefix="/api/submissions", tags=["Submissions"])
app.include_router(
    writing_rubric_api.router,
    prefix="/api/writing/rubrics",
    tags=["Writing Rubrics"],
)


# 4. BASIC HEALTH CHECK ENDPOINTS
@app.get("/", tags=["Health Check"])
def root() -> dict[str, str]:
    """Root endpoint verifying API availability."""
    return {"message": "YouPass 2.0 API is live!"}


@app.get("/health", tags=["System Health"])
def health_check(db: Session = Depends(get_db)) -> JSONResponse:
    """Checks API availability and database connectivity."""
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError:
        logger.exception("Health check database query failed")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "status": "unhealthy",
                "database": "disconnected",
                "version": "2.0.0",
                "timestamp": datetime.now(UTC).isoformat(),
            },
        )

    return JSONResponse(
        status_code=status.HTTP_200_OK,
        content={
            "status": "operational",
            "database": "connected",
            "version": "2.0.0",
            "timestamp": datetime.now(UTC).isoformat(),
        },
    )
