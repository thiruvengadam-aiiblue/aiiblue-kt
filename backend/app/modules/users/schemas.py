from datetime import datetime
from typing import Annotated, Self
from uuid import UUID

from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    EmailStr,
    Field,
    StringConstraints,
    model_validator,
)

from app.modules.auth.authentication.constants import (
    PASSWORD_MAX_BYTES,
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
)
from app.modules.auth.authorization.constants import UserRole


def normalize_email(value: object) -> object:
    if isinstance(value, str):
        return value.strip().lower()
    return value


def validate_password_policy(value: str) -> str:
    if len(value.encode("utf-8")) > PASSWORD_MAX_BYTES:
        raise ValueError("Password must not exceed 72 bytes")
    if not any(char.isalpha() for char in value):
        raise ValueError("Password must contain at least one letter")
    if not any(char.isdigit() for char in value):
        raise ValueError("Password must contain at least one digit")
    return value


EmailAddress = Annotated[EmailStr, BeforeValidator(normalize_email)]
SecurePassword = Annotated[
    str,
    StringConstraints(
        min_length=PASSWORD_MIN_LENGTH,
        max_length=PASSWORD_MAX_LENGTH,
    ),
    AfterValidator(validate_password_policy),
]


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: EmailAddress
    full_name: str
    role: UserRole
    is_active: bool
    created_at: datetime


class UserCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailAddress
    full_name: str = Field(min_length=1, max_length=120)
    password: SecurePassword
    role: UserRole = UserRole.EMPLOYEE


class AdminProvisionRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: EmailAddress
    full_name: str = Field(min_length=1, max_length=120)
    password: SecurePassword


class UserUpdateRequest(BaseModel):
    """Profile fields an administrator may change directly."""

    model_config = ConfigDict(extra="forbid")

    email: EmailAddress | None = None
    full_name: str | None = Field(default=None, min_length=1, max_length=120)

    @model_validator(mode="after")
    def require_at_least_one_field(self) -> Self:
        if self.email is None and self.full_name is None:
            raise ValueError("At least one profile field must be provided")
        return self


class UserRoleUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    role: UserRole


class UserStatusUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    is_active: bool


class UserListResponse(BaseModel):
    items: list[UserRead]
    total: int = Field(ge=0)
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
