# repo/user_repo.py
import uuid

from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from core.exceptions import ConflictError, DatabaseValidationError, ResourceNotFoundError
from db.models.user import User

_NULLABLE_UPDATE_FIELDS = frozenset(
    {
        "full_name",
        "avatar_url",
        "target_overall",
        "target_reading",
        "target_listening",
        "target_writing",
        "target_speaking",
        "exam_date",
    }
)


class UserRepo:
    def __init__(self, db: Session):
        self.db = db

    def create(self, **kwargs) -> User:
        """Creates a new user record in the database."""
        try:
            user = User(**kwargs)
            self.db.add(user)
            self.db.commit()
            self.db.refresh(user)
            return user
        except IntegrityError as e:
            self.db.rollback()
            raise ConflictError(message="A user with this email already exists.") from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to create user: {e!s}") from e

    def get_by_id(self, user_id: uuid.UUID) -> User | None:
        """Retrieves a single user by primary key."""
        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> User | None:
        """Retrieves a single user by email address."""
        return self.db.query(User).filter(User.email == email).first()

    def update(self, user_id: uuid.UUID, **kwargs) -> User:
        """Updates attributes of an existing user (allowing explicit None on nullable fields)."""
        user = self.get_by_id(user_id)
        if not user:
            raise ResourceNotFoundError(message=f"User with ID '{user_id}' not found.")

        for key, value in kwargs.items():
            if not hasattr(user, key):
                continue
            if value is not None or key in _NULLABLE_UPDATE_FIELDS:
                setattr(user, key, value)

        try:
            self.db.commit()
            self.db.refresh(user)
            return user
        except IntegrityError as e:
            self.db.rollback()
            raise ConflictError(
                message="Email address is already in use by another account."
            ) from e
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to update user: {e!s}") from e

    def delete(self, user_id: uuid.UUID) -> bool:
        """Deletes a user record by ID."""
        user = self.get_by_id(user_id)
        if not user:
            raise ResourceNotFoundError(message=f"User with ID '{user_id}' not found.")

        try:
            self.db.delete(user)
            self.db.commit()
            return True
        except SQLAlchemyError as e:
            self.db.rollback()
            raise DatabaseValidationError(message=f"Failed to delete user: {e!s}") from e
