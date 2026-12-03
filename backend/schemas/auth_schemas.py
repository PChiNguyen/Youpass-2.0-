# schemas/auth_schemas.py

from pydantic import BaseModel, EmailStr


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenPayload(BaseModel):
    sub: str | None = None


from pydantic import BaseModel


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# 🟢 Add this schema for Google Login request payload
class GoogleLoginRequest(BaseModel):
    token: str  # The Google ID token (credential) received from frontend
