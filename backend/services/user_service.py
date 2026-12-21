# services/user_service.py
import uuid

from sqlalchemy.orm import Session

from core.exceptions import ConflictError, ResourceNotFoundError
from core.security import get_password_hash, verify_password
from db.models.user import User
from repo.user_repo import UserRepo
from schemas.user_schemas import UserCreate, UserRegister, UserUpdate


class UserService:
    def __init__(self, db_session: Session):
        self.user_repo = UserRepo(db_session)

    def create_user(self, user_info: UserRegister) -> User:
        """Hashes password and creates a new user; raises ConflictError on duplicate email."""
        if self.user_repo.get_by_email(user_info.email):
            raise ConflictError(message="Email address is already in use.")

        user_data = user_info.model_dump(exclude_unset=True)
        if user_data.get("password"):
            user_data["password"] = get_password_hash(user_data["password"])

        return self.user_repo.create(**user_data)

    def authenticate_user(self, email: str, password: str) -> User | None:
        """Verifies user credentials against stored bcrypt hash."""
        user = self.user_repo.get_by_email(email)
        if not user or not user.password:
            return None
        if not verify_password(password, user.password):
            return None
        return user

    def get_user_by_id(self, user_id: uuid.UUID) -> User:
        """Retrieves a user by ID or raises ResourceNotFoundError."""
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise ResourceNotFoundError(message=f"User with ID '{user_id}' not found.")
        return user

    def get_or_create_google_user(
        self, email: str, full_name: str | None, avatar_url: str | None
    ) -> User:
        """Finds an existing user or creates a passwordless OAuth user."""
        user = self.user_repo.get_by_email(email)
        if user:
            return user

        user_in = UserCreate(
            email=email,
            full_name=full_name,
            avatar_url=avatar_url,
            password=None,
        )
        user_data = user_in.model_dump(exclude_unset=True)
        return self.user_repo.create(**user_data)

    def get_user_by_email(self, email: str) -> User:
        """Retrieves a user by email address or raises ResourceNotFoundError."""
        user = self.user_repo.get_by_email(email)
        if not user:
            raise ResourceNotFoundError(message=f"User with email '{email}' not found.")
        return user

    def update_user(self, user_id: uuid.UUID, user_info: UserUpdate) -> User:
        """Updates profile fields and hashes password if a new non-empty password is provided."""
        user_data = user_info.model_dump(exclude_unset=True)
        if user_data.get("password"):
            user_data["password"] = get_password_hash(user_data["password"])

        return self.user_repo.update(user_id, **user_data)

    def delete_user(self, user_id: uuid.UUID) -> bool:
        """Deletes user record by ID."""
        return self.user_repo.delete(user_id)
