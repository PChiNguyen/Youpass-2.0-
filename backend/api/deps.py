# api/deps.py
import uuid

from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from pydantic import ValidationError
from sqlalchemy.orm import Session

from core.config import settings
from db.models.user import User
from db.session import get_db
from schemas.auth_schemas import TokenPayload

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")
optional_oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login", auto_error=False)


def _decode_user_id(token: str) -> uuid.UUID:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        sub = payload.get("sub")
        if not isinstance(sub, str) or not sub:
            raise credentials_exception

        token_data = TokenPayload(sub=sub)
        parsed_user_id = uuid.UUID(sub)
    except (JWTError, ValidationError, ValueError) as e:
        raise credentials_exception from e

    if not token_data.sub:
        raise credentials_exception
    return parsed_user_id


def get_current_user(
    db: Session = Depends(get_db),
    token: str = Depends(oauth2_scheme),
) -> User:
    parsed_user_id = _decode_user_id(token)
    user = db.query(User).filter(User.id == parsed_user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user


def get_optional_current_user(
    db: Session = Depends(get_db),
    token: str | None = Depends(optional_oauth2_scheme),
) -> User | None:
    """Returns the authenticated user if a valid Bearer token is sent, else None."""
    if not token:
        return None
    try:
        parsed_user_id = _decode_user_id(token)
    except HTTPException:
        return None
    return db.query(User).filter(User.id == parsed_user_id).first()


def require_admin(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin privileges required",
        )
    return current_user
