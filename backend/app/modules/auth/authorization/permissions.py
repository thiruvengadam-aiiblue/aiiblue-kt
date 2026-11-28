from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.auth.authorization.constants import (
    PERMISSION_DENIED_DETAIL,
    PROJECT_ACCESS_DENIED_DETAIL,
    ROLE_PERMISSIONS,
    Permission,
)
from app.modules.users.models import User
from app.modules.users.repository import ProjectMembershipRepository


def has_permission(user: User, permission: Permission) -> bool:
    return permission in ROLE_PERMISSIONS.get(user.role, frozenset())


def require_permission(user: User, permission: Permission) -> None:
    if not has_permission(user, permission):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=PERMISSION_DENIED_DETAIL,
        )


async def can_access_project(
    session: AsyncSession, user: User, project_id: UUID
) -> bool:
    if has_permission(user, Permission.ACCESS_ALL_PROJECTS):
        return True
    return await ProjectMembershipRepository(session).is_member(user.id, project_id)


async def require_project_access(
    session: AsyncSession, user: User, project_id: UUID
) -> None:
    if not await can_access_project(session, user, project_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=PROJECT_ACCESS_DENIED_DETAIL,
        )


def require_general_chat_access(user: User) -> None:
    require_permission(user, Permission.ACCESS_GENERAL_CHAT)
