from dataclasses import dataclass
from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status

from app.core.config import Settings
from app.modules.auth.authentication.constants import INVALID_CREDENTIALS_DETAIL
from app.modules.auth.sessions.models import Session as AuthSession
from app.modules.auth.sessions.repository import SessionRepository
from app.modules.auth.sessions.tokens import (
    derive_csrf_token,
    generate_session_token,
    hash_token,
)
from app.modules.users.models import User


@dataclass(frozen=True, slots=True)
class CreatedSession:
    token: str
    csrf_token: str
    session: AuthSession
    expires_at: datetime


@dataclass(frozen=True, slots=True)
class AuthenticatedPrincipal:
    user: User
    session: AuthSession
    token: str


class SessionService:
    def __init__(self, repository: SessionRepository, settings: Settings) -> None:
        self._repository = repository
        self._settings = settings

    async def create(self, user_id: UUID) -> CreatedSession:
        token = generate_session_token()
        expires_at = datetime.now(UTC) + self._settings.session_ttl
        record = await self._repository.create(user_id, hash_token(token), expires_at)
        return CreatedSession(
            token=token,
            csrf_token=self.csrf_token(token),
            session=record,
            expires_at=expires_at,
        )

    async def validate_session(self, token: str) -> AuthenticatedPrincipal:
        now = datetime.now(UTC)
        record = await self._repository.get_active_by_token_hash(hash_token(token), now)
        if record is None or not record.user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=INVALID_CREDENTIALS_DETAIL,
                headers={"WWW-Authenticate": "Bearer"},
            )
        await self._repository.touch(record, now)
        return AuthenticatedPrincipal(user=record.user, session=record, token=token)

    async def logout(self, token: str) -> None:
        record = await self._repository.get_active_by_token_hash(
            hash_token(token), datetime.now(UTC)
        )
        if record is None:
            return
        await self._repository.revoke(record, datetime.now(UTC))

    def csrf_token(self, token: str) -> str:
        return derive_csrf_token(token, self._settings.auth_secret_bytes)
