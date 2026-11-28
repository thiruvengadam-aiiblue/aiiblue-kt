from typing import Any
from uuid import UUID

from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.auth.authorization.constants import UserRole
from app.modules.users.constants import SortOrder, UserSortField
from app.modules.users.models import ProjectMembership, User

SORT_COLUMNS: dict[UserSortField, ColumnElement[Any]] = {
    "created_at": User.created_at,
    "email": User.email,
    "full_name": User.full_name,
    "role": User.role,
    "is_active": User.is_active,
}

SEARCH_ESCAPE = "\\"


def _search_pattern(value: str) -> str:
    escaped = value.strip().replace(SEARCH_ESCAPE, SEARCH_ESCAPE * 2)
    escaped = escaped.replace("%", f"{SEARCH_ESCAPE}%").replace(
        "_", f"{SEARCH_ESCAPE}_"
    )
    return f"%{escaped}%"


class UserRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, user_id: UUID) -> User | None:
        result = await self._session.execute(select(User).where(User.id == user_id))
        return result.scalar_one_or_none()

    async def get_by_email(self, email: str) -> User | None:
        result = await self._session.execute(
            select(User).where(User.email == email.strip().lower())
        )
        return result.scalar_one_or_none()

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
        conditions: list[ColumnElement[bool]] = []
        if search and search.strip():
            pattern = _search_pattern(search)
            conditions.append(
                or_(
                    User.full_name.ilike(pattern, escape=SEARCH_ESCAPE),
                    User.email.ilike(pattern, escape=SEARCH_ESCAPE),
                )
            )
        if role is not None:
            conditions.append(User.role == role)
        if is_active is not None:
            conditions.append(User.is_active.is_(is_active))

        total = await self._session.scalar(
            select(func.count()).select_from(User).where(*conditions)
        )

        sort_column = SORT_COLUMNS[sort_by]
        id_ordering = (
            User.id.asc() if sort_order == "asc" else User.id.desc()
        )
        primary_ordering = (
            sort_column.asc() if sort_order == "asc" else sort_column.desc()
        )
        result = await self._session.execute(
            select(User)
            .where(*conditions)
            .order_by(primary_ordering, id_ordering)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(result.scalars().all()), int(total or 0)

    async def count_active_admins(self, *, for_update: bool = False) -> int:
        query = select(User.id).where(
            User.role == UserRole.ADMIN,
            User.is_active.is_(True),
        )
        if for_update:
            query = query.with_for_update()
        result = await self._session.execute(query)
        return len(result.scalars().all())

    async def add(self, user: User) -> User:
        self._session.add(user)
        await self._session.commit()
        await self._session.refresh(user)
        return user

    async def rollback(self) -> None:
        await self._session.rollback()


class ProjectMembershipRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def is_member(self, user_id: UUID, project_id: UUID) -> bool:
        result = await self._session.execute(
            select(ProjectMembership.id).where(
                ProjectMembership.user_id == user_id,
                ProjectMembership.project_id == project_id,
            )
        )
        return result.scalar_one_or_none() is not None

    async def get(
        self, user_id: UUID, project_id: UUID
    ) -> ProjectMembership | None:
        result = await self._session.execute(
            select(ProjectMembership).where(
                ProjectMembership.user_id == user_id,
                ProjectMembership.project_id == project_id,
            )
        )
        return result.scalar_one_or_none()

    async def list_for_project(
        self, project_id: UUID
    ) -> list[ProjectMembership]:
        result = await self._session.execute(
            select(ProjectMembership)
            .join(User, ProjectMembership.user_id == User.id)
            .options(selectinload(ProjectMembership.user))
            .where(ProjectMembership.project_id == project_id)
            .order_by(
                User.full_name,
                ProjectMembership.assigned_at,
                ProjectMembership.id,
            )
        )
        return list(result.scalars().all())

    async def add_many(
        self, memberships: list[ProjectMembership]
    ) -> list[ProjectMembership]:
        self._session.add_all(memberships)
        await self._session.commit()
        for membership in memberships:
            await self._session.refresh(membership)
        return memberships

    async def delete(self, membership: ProjectMembership) -> None:
        await self._session.delete(membership)
        await self._session.commit()

    async def rollback(self) -> None:
        await self._session.rollback()
