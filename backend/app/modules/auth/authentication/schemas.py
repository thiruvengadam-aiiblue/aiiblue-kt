from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.modules.auth.authentication.constants import PASSWORD_MAX_BYTES
from app.modules.users.schemas import EmailAddress, UserRead


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailAddress
    password: str = Field(min_length=1, max_length=PASSWORD_MAX_BYTES)


class LoginResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    expires_in: int
    csrf_token: str
    user: UserRead


class CurrentUserResponse(BaseModel):
    user: UserRead
    csrf_token: str


class CsrfResponse(BaseModel):
    csrf_token: str


class MessageResponse(BaseModel):
    message: str


class ErrorResponse(BaseModel):
    detail: str
