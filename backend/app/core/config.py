import secrets
from datetime import timedelta
from enum import StrEnum
from functools import lru_cache
from typing import Literal

from pydantic import Field, PrivateAttr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class SessionTtlUnit(StrEnum):
    MINUTES = "minutes"
    HOURS = "hours"
    DAYS = "days"


class Settings(BaseSettings):
    app_name: str = "AiiKT Backend"
    app_version: str = "0.1.0"
    environment: Literal["development", "staging", "production"] = "development"
    debug: bool = False
    database_url: str
    database_pool_size: int = 5
    database_max_overflow: int = 10
    database_pool_timeout: int = 30
    log_level: str = "INFO"
    cors_origins: str = "http://localhost:3000"
    auth_secret_key: str | None = None
    session_ttl_value: int = Field(default=7, ge=1)
    session_ttl_unit: SessionTtlUnit = SessionTtlUnit.DAYS
    session_cookie_name: str = "aiikt_session"
    session_cookie_secure: bool = False
    session_cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    session_cookie_domain: str | None = None
    session_cookie_path: str = "/"
    csrf_cookie_name: str = "aiikt_csrf_token"
    csrf_header_name: str = "X-CSRF-Token"
    project_files_dir: str = "storage/project_files"
    project_file_max_size_bytes: int = Field(
        default=10 * 1024 * 1024, ge=1, le=100 * 1024 * 1024
    )

    _ephemeral_auth_secret: bytes = PrivateAttr(
        default_factory=lambda: secrets.token_urlsafe(48).encode("utf-8")
    )

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("environment", mode="before")
    @classmethod
    def normalize_environment(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("session_ttl_unit", mode="before")
    @classmethod
    def normalize_session_ttl_unit(cls, value: object) -> object:
        if isinstance(value, str):
            return value.strip().lower()
        return value

    @field_validator("auth_secret_key")
    @classmethod
    def validate_auth_secret_key(cls, value: str | None) -> str | None:
        if value is not None and len(value) < 32:
            raise ValueError("AUTH_SECRET_KEY must contain at least 32 characters")
        return value

    @model_validator(mode="after")
    def validate_security_settings(self) -> Settings:
        if self.environment in {"staging", "production"}:
            if not self.auth_secret_key:
                raise ValueError("AUTH_SECRET_KEY is required outside development")
            if not self.session_cookie_secure:
                raise ValueError("SESSION_COOKIE_SECURE=true is required outside development")
        if self.session_cookie_samesite == "none" and not self.session_cookie_secure:
            raise ValueError("SameSite=none requires SESSION_COOKIE_SECURE=true")
        if "*" in self.cors_origins_list:
            raise ValueError("Wildcard CORS origins are not allowed with credentials")
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment in {"staging", "production"}

    @property
    def session_ttl(self) -> timedelta:
        return timedelta(**{self.session_ttl_unit.value: self.session_ttl_value})

    @property
    def session_ttl_seconds(self) -> int:
        return int(self.session_ttl.total_seconds())

    @property
    def auth_secret_bytes(self) -> bytes:
        if self.auth_secret_key:
            return self.auth_secret_key.encode("utf-8")
        return self._ephemeral_auth_secret


@lru_cache
def get_settings() -> Settings:
    return Settings()
