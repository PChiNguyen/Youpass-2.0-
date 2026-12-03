# schemas/user_schemas.py
from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr


class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = None
    avatar_url: str | None = None
    target_overall: float | None = None
    target_reading: float | None = None
    target_listening: float | None = None
    target_writing: float | None = None
    target_speaking: float | None = None
    exam_date: date | None = None


# 🟢 1. Schema for standard registration (Password is REQUIRED)
class UserRegister(UserBase):
    password: str


# 🟢 2. Schema for internal/OAuth user creation (Password remains optional)
class UserCreate(UserBase):
    password: str | None = None


class UserUpdate(BaseModel):
    email: EmailStr | None = None
    password: str | None = None
    full_name: str | None = None
    avatar_url: str | None = None
    target_overall: float | None = None
    target_reading: float | None = None
    target_listening: float | None = None
    target_writing: float | None = None
    target_speaking: float | None = None
    exam_date: date | None = None


class UserResponse(UserBase):
    id: UUID
    model_config = ConfigDict(from_attributes=True)
