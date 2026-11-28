from datetime import UTC, datetime
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError

from app.modules.auth.authorization.constants import UserRole
from app.modules.auth.sessions.password import hash_password
from app.modules.auth.sessions.repository import SessionRepository
from app.modules.users.constants import (
    DUPLICATE_EMAIL_DETAIL,
    LAST_ACTIVE_ADMIN_DETAIL,
    USER_NOT_FOUND_DETAIL,
    SortOrder,
    UserSortField,
)
from app.modules.users.models import User
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import UserCreateRequest, UserUpdateRequest


def _duplicate_email_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail=DUPLICATE_EMAIL_DETAIL,
    )


class UserService:
    def __init__(
        self,
        user_repository: UserRepository,
        session_repository: SessionRepository,
    ) -> None:
        self._users = user_repository
        self._sessions = session_repository

    async def list_users(
        self,
        *,
        search: str | None = None,
        role: UserRole | None = None,
        is_active: bool | None = None,
        page: int,
        page_size: int,
        sort_by: UserSortField,
        sort_order: SortOrder,
    ) -> tuple[list[User], int]:
        return await self._users.list_users(
            search=search,
            role=role,
            is_active=is_active,
            page=page,
            page_size=page_size,
            sort_by=sort_by,
            sort_order=sort_order,
        )

    async def get_user(self, user_id: UUID) -> User:
        return await self._get_or_404(user_id)

    async def create_user(self, data: UserCreateRequest) -> User:
        if await self._users.get_by_email(data.email) is not None:
            raise _duplicate_email_error()

        user = User(
            email=data.email,
            full_name=data.full_name,
            password_hash=hash_password(data.password),
            role=data.role,
            is_active=True,
        )
        try:
            return await self._users.add(user)
        except IntegrityError as exc:
            await self._users.rollback()
            raise _duplicate_email_error() from exc

    async def update_user(self, user_id: UUID, data: UserUpdateRequest) -> User:
        user = await self._get_or_404(user_id)

        if data.email is not None and data.email != user.email:
            existing = await self._users.get_by_email(data.email)
            if existing is not None and existing.id != user.id:
                raise _duplicate_email_error()
            user.email = data.email
        if data.full_name is not None:
            user.full_name = data.full_name

        try:
            return await self._users.add(user)
        except IntegrityError as exc:
            await self._users.rollback()
            raise _duplicate_email_error() from exc

    async def change_role(self, user_id: UUID, role: UserRole) -> User:
        user = await self._get_or_404(user_id)
        if user.role == role:
            return user

        if user.is_active and user.role == UserRole.ADMIN and role != UserRole.ADMIN:
            await self._ensure_not_last_active_admin()

        user.role = role
        updated = await self._users.add(user)
        await self._sessions.revoke_all_for_user(user_id, datetime.now(UTC))
        return updated

    async def set_active(self, user_id: UUID, is_active: bool) -> User:
        user = await self._get_or_404(user_id)
        if user.is_active == is_active:
            return user

        if user.is_active and not is_active and user.role == UserRole.ADMIN:
            await self._ensure_not_last_active_admin()

        user.is_active = is_active
        updated = await self._users.add(user)
        if not is_active:
            await self._sessions.revoke_all_for_user(user_id, datetime.now(UTC))
        return updated

    async def _get_or_404(self, user_id: UUID) -> User:
        user = await self._users.get_by_id(user_id)
        if user is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=USER_NOT_FOUND_DETAIL,
            )
        return user

    async def _ensure_not_last_active_admin(self) -> None:
        if await self._users.count_active_admins(for_update=True) <= 1:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=LAST_ACTIVE_ADMIN_DETAIL,
            )
