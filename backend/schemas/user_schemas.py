# schemas/user_schemas.py
from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field


class UserBase(BaseModel):
    email: EmailStr
    full_name: str | None = Field(default=None, max_length=255)
    avatar_url: str | None = Field(default=None, max_length=500)
    target_overall: float | None = Field(default=None, ge=0.0, le=9.0)
    target_reading: float | None = Field(default=None, ge=0.0, le=9.0)
    target_listening: float | None = Field(default=None, ge=0.0, le=9.0)
    target_writing: float | None = Field(default=None, ge=0.0, le=9.0)
    target_speaking: float | None = Field(default=None, ge=0.0, le=9.0)
    exam_date: date | None = None


class UserRegister(UserBase):
    """Schema for standard registration (password is required and bounded)."""

    password: str = Field(min_length=8, max_length=128)


class UserCreate(UserBase):
    """Schema for internal/OAuth user creation (password remains optional)."""

    password: str | None = None


class UserUpdate(BaseModel):
    """Partial profile update schema (excludes email and role to prevent takeover/escalation)."""

    password: str | None = Field(default=None, min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=255)
    avatar_url: str | None = Field(default=None, max_length=500)
    target_overall: float | None = Field(default=None, ge=0.0, le=9.0)
    target_reading: float | None = Field(default=None, ge=0.0, le=9.0)
    target_listening: float | None = Field(default=None, ge=0.0, le=9.0)
    target_writing: float | None = Field(default=None, ge=0.0, le=9.0)
    target_speaking: float | None = Field(default=None, ge=0.0, le=9.0)
    exam_date: date | None = None


class UserResponse(UserBase):
    id: UUID
    role: str = "student"
    model_config = ConfigDict(from_attributes=True)
