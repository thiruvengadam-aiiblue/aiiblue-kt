from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.auth.sessions.models import Session as AuthSession


class SessionRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def create(
        self, user_id: UUID, token_hash: str, expires_at: datetime
    ) -> AuthSession:
        record = AuthSession(
            user_id=user_id,
            token_hash=token_hash,
            expires_at=expires_at,
        )
        self._session.add(record)
        await self._session.commit()
        await self._session.refresh(record)
        return record

    async def get_by_token_hash(self, token_hash: str) -> AuthSession | None:
        result = await self._session.execute(
            select(AuthSession)
            .options(selectinload(AuthSession.user))
            .where(AuthSession.token_hash == token_hash)
        )
        return result.scalar_one_or_none()

    async def get_active_by_token_hash(
        self, token_hash: str, now: datetime
    ) -> AuthSession | None:
        result = await self._session.execute(
            select(AuthSession)
            .options(selectinload(AuthSession.user))
            .where(
                AuthSession.token_hash == token_hash,
                AuthSession.revoked_at.is_(None),
                AuthSession.expires_at > now,
            )
        )
        return result.scalar_one_or_none()

    async def touch(self, record: AuthSession, now: datetime) -> None:
        record.last_used_at = now
        await self._session.commit()

    async def revoke(self, record: AuthSession, now: datetime) -> None:
        record.revoked_at = now
        await self._session.commit()

    async def revoke_all_for_user(self, user_id: UUID, now: datetime) -> None:
        records = await self._session.scalars(
            select(AuthSession).where(
                AuthSession.user_id == user_id,
                AuthSession.revoked_at.is_(None),
            )
        )
        for record in records:
            record.revoked_at = now
        await self._session.commit()
