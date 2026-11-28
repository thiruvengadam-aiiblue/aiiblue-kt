from collections.abc import Awaitable, Callable
from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.database.session import get_db
from app.modules.auth.authentication.service import AuthService
from app.modules.auth.authorization.constants import (
    AUTHENTICATION_REQUIRED_DETAIL,
    CSRF_VALIDATION_FAILED_DETAIL,
    PERMISSION_DENIED_DETAIL,
    PROJECT_ACCESS_DENIED_DETAIL,
    UNSAFE_HTTP_METHODS,
    Permission,
)
from app.modules.auth.authorization.permissions import has_permission
from app.modules.auth.sessions.repository import SessionRepository
from app.modules.auth.sessions.service import AuthenticatedPrincipal, SessionService
from app.modules.auth.sessions.tokens import derive_csrf_token, tokens_match
from app.modules.users.models import User
from app.modules.users.repository import ProjectMembershipRepository, UserRepository

DbSession = Annotated[AsyncSession, Depends(get_db)]


def get_session_service(db: DbSession) -> SessionService:
    return SessionService(SessionRepository(db), get_settings())


SessionServiceDep = Annotated[SessionService, Depends(get_session_service)]


def get_auth_service(db: DbSession, sessions: SessionServiceDep) -> AuthService:
    return AuthService(UserRepository(db), sessions)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def extract_token(request: Request, settings: Settings) -> tuple[str | None, bool]:
    authorization = request.headers.get("Authorization")
    if authorization is not None:
        if authorization.lower().startswith("bearer "):
            return authorization[7:].strip() or None, True
        return None, True
    return request.cookies.get(settings.session_cookie_name), False


def validate_csrf(request: Request, token: str, settings: Settings) -> None:
    if request.method not in UNSAFE_HTTP_METHODS:
        return
    header_token = request.headers.get(settings.csrf_header_name)
    cookie_token = request.cookies.get(settings.csrf_cookie_name)
    expected_token = derive_csrf_token(token, settings.auth_secret_bytes)
    if (
        not header_token
        or not cookie_token
        or not tokens_match(header_token, cookie_token)
        or not tokens_match(cookie_token, expected_token)
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=CSRF_VALIDATION_FAILED_DETAIL,
        )


async def get_authenticated_principal(
    request: Request,
    service: SessionServiceDep,
) -> AuthenticatedPrincipal:
    settings = get_settings()
    token, via_bearer = extract_token(request, settings)
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=AUTHENTICATION_REQUIRED_DETAIL,
            headers={"WWW-Authenticate": "Bearer"},
        )
    principal = await service.validate_session(token)
    if not via_bearer:
        validate_csrf(request, token, settings)
    return principal


PrincipalDep = Annotated[
    AuthenticatedPrincipal,
    Depends(get_authenticated_principal),
]


async def get_current_user(principal: PrincipalDep) -> User:
    return principal.user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_permission(
    permission: Permission,
) -> Callable[..., Awaitable[User]]:
    async def permission_dependency(user: CurrentUser) -> User:
        if not has_permission(user, permission):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=PERMISSION_DENIED_DETAIL,
            )
        return user

    return permission_dependency


async def require_project_access(
    project_id: UUID,
    user: CurrentUser,
    db: DbSession,
) -> User:
    if has_permission(user, Permission.ACCESS_ALL_PROJECTS):
        return user
    membership_repository = ProjectMembershipRepository(db)
    if await membership_repository.is_member(user.id, project_id):
        return user
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail=PROJECT_ACCESS_DENIED_DETAIL,
    )


require_manage_users = require_permission(Permission.MANAGE_USERS)
require_general_chat_access = require_permission(Permission.ACCESS_GENERAL_CHAT)
