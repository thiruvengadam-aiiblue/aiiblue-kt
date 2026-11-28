import os
import secrets
from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

import pytest
import pytest_asyncio
from fastapi import APIRouter, Depends, FastAPI
from httpx import ASGITransport, AsyncClient, Response
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.pool import StaticPool

os.environ.setdefault("DATABASE_URL", "postgresql+asyncpg://test:test@localhost:5432/test")
os.environ.setdefault("AUTH_SECRET_KEY", secrets.token_urlsafe(48))

from app.api.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.database.base import Base
from app.database.session import get_db
from app.modules.auth.authorization.constants import UserRole
from app.modules.auth.authorization.dependencies import (
    require_general_chat_access,
    require_project_access,
)
from app.modules.auth.sessions.models import Session as AuthSession
from app.modules.auth.sessions.password import hash_password
from app.modules.auth.sessions.tokens import generate_session_token, hash_token
from app.modules.users.models import ProjectMembership, User
from app.modules.users.repository import UserRepository

ProjectAccessDep = Annotated[User, Depends(require_project_access)]
GeneralChatDep = Annotated[User, Depends(require_general_chat_access)]


@dataclass
class ApiTestContext:
    app: FastAPI
    client: AsyncClient
    session_factory: async_sessionmaker[AsyncSession]


@pytest.fixture(autouse=True)
def clear_settings_cache():
    from app.core.config import get_settings

    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest_asyncio.fixture
async def test_context() -> AsyncIterator[ApiTestContext]:
    engine = create_async_engine(
        "sqlite+aiosqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    async with engine.begin() as connection:
        await connection.run_sync(Base.metadata.create_all)

    session_factory = async_sessionmaker(engine, expire_on_commit=False)

    async def override_get_db() -> AsyncIterator[AsyncSession]:
        async with session_factory() as session:
            yield session

    test_router = APIRouter()

    @test_router.get("/test/projects/{project_id}")
    async def project_resource(
        project_id: UUID,
        user: ProjectAccessDep,
    ) -> dict[str, str]:
        return {"project_id": str(project_id), "user_id": str(user.id)}

    @test_router.get("/test/general-chat")
    async def general_chat(user: GeneralChatDep) -> dict[str, str]:
        return {"user_id": str(user.id)}

    app = FastAPI()
    app.include_router(api_router)
    app.include_router(test_router)
    register_exception_handlers(app)
    app.dependency_overrides[get_db] = override_get_db

    async with AsyncClient(
        transport=ASGITransport(app=app),
        base_url="http://testserver",
    ) as client:
        yield ApiTestContext(app, client, session_factory)

    app.dependency_overrides.clear()
    await engine.dispose()


async def login(client: AsyncClient, email: str, password: str) -> Response:
    return await client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )


async def create_user(
    session_factory: async_sessionmaker[AsyncSession],
    email: str,
    *,
    password: str = "StrongPass123",
    role: UserRole = UserRole.EMPLOYEE,
    is_active: bool = True,
    full_name: str = "Test User",
) -> User:
    async with session_factory() as session:
        return await UserRepository(session).add(
            User(
                email=email.lower(),
                full_name=full_name,
                password_hash=hash_password(password),
                role=role,
                is_active=is_active,
            )
        )


async def create_session(
    session_factory: async_sessionmaker[AsyncSession],
    user_id: UUID,
    *,
    token: str | None = None,
    expires_at: datetime | None = None,
    revoked_at: datetime | None = None,
) -> str:
    session_token = token or generate_session_token()
    record = AuthSession(
        user_id=user_id,
        token_hash=hash_token(session_token),
        expires_at=expires_at or datetime.now(UTC) + get_settings().session_ttl,
        revoked_at=revoked_at,
    )
    async with session_factory() as session:
        session.add(record)
        await session.commit()
    return session_token


async def create_membership(
    session_factory: async_sessionmaker[AsyncSession],
    user_id: UUID,
    project_id: UUID,
) -> None:
    async with session_factory() as session:
        session.add(ProjectMembership(user_id=user_id, project_id=project_id))
        await session.commit()
