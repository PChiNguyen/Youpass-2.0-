# backend/api/auth.py
from fastapi import APIRouter, Depends, HTTPException, status
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from sqlalchemy.orm import Session

from api.deps import get_current_user
from core import security
from core.config import settings
from core.rate_limiter import RateLimiter
from db.models.user import User
from db.session import get_db
from schemas.auth_schemas import GoogleLoginRequest, LoginRequest
from schemas.user_schemas import UserRegister, UserResponse, UserUpdate
from services.user_service import UserService

router = APIRouter()


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(RateLimiter(requests_limit=10, window_seconds=60))],
)
def register_user(user_in: UserRegister, db: Session = Depends(get_db)) -> User:
    """Registers a new student account with a hashed password."""
    service = UserService(db)
    return service.create_user(user_in)


@router.post(
    "/login",
    dependencies=[Depends(RateLimiter(requests_limit=10, window_seconds=60))],
)
def login(form_data: LoginRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    """Authenticates email/password credentials and returns a Bearer JWT access token."""
    service = UserService(db)
    user = service.authenticate_user(form_data.email, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    access_token = security.create_access_token(subject=user.id)
    return {"message": "Login successful", "access_token": access_token}


@router.post(
    "/google-login",
    dependencies=[Depends(RateLimiter(requests_limit=10, window_seconds=60))],
)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)) -> dict[str, str]:
    """Verifies a Google ID token against GOOGLE_CLIENT_ID and issues an access token."""
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google authentication is not configured.",
        )

    try:
        id_info = id_token.verify_oauth2_token(
            payload.token,
            google_requests.Request(),
            settings.GOOGLE_CLIENT_ID,
        )
    except (ValueError, GoogleAuthError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google token.",
        ) from exc

    if id_info.get("email_verified") not in (True, "true"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account email is not verified.",
        )

    email = id_info.get("email")
    if not isinstance(email, str) or not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google account does not provide an email.",
        )

    raw_name = id_info.get("name")
    raw_picture = id_info.get("picture")
    full_name = raw_name if isinstance(raw_name, str) else None
    avatar_url = raw_picture if isinstance(raw_picture, str) else None

    service = UserService(db)
    user = service.get_or_create_google_user(
        email=email, full_name=full_name, avatar_url=avatar_url
    )

    access_token = security.create_access_token(subject=user.id)
    return {"message": "Google login successful", "access_token": access_token}


@router.get("/me", response_model=UserResponse)
def read_users_me(current_user: User = Depends(get_current_user)) -> User:
    """Returns the profile of the currently authenticated user."""
    return current_user


@router.patch("/me", response_model=UserResponse)
def update_users_me(
    user_in: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> User:
    """Updates target scores, exam date, or profile info for the authenticated user."""
    service = UserService(db)
    return service.update_user(user_id=current_user.id, user_info=user_in)
