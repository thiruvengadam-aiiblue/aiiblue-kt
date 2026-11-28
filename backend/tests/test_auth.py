from datetime import UTC, datetime, timedelta

import pytest
from fastapi import status
from sqlalchemy import select

from app.core.config import get_settings
from app.modules.auth.sessions.models import Session as AuthSession
from app.modules.auth.sessions.tokens import hash_token
from tests.conftest import ApiTestContext, create_session, create_user, login


@pytest.mark.asyncio
async def test_successful_login(test_context: ApiTestContext) -> None:
    await create_user(test_context.session_factory, "admin@example.com")
    response = await login(test_context.client, "ADMIN@example.com", "StrongPass123")

    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["access_token"]
    assert body["csrf_token"]
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 604800
    assert body["user"]["email"] == "admin@example.com"
    assert "password_hash" not in body["user"]

    cookies = response.headers.get_list("set-cookie")
    assert any("aiikt_session=" in cookie and "HttpOnly" in cookie for cookie in cookies)
    assert any("aiikt_csrf_token=" in cookie and "HttpOnly" not in cookie for cookie in cookies)


@pytest.mark.asyncio
async def test_login_ttl_matches_database_and_cookies(
    test_context: ApiTestContext,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("SESSION_TTL_VALUE", "2")
    monkeypatch.setenv("SESSION_TTL_UNIT", "hours")
    get_settings.cache_clear()
    await create_user(test_context.session_factory, "user@example.com")

    before_login = datetime.now(UTC)
    response = await login(test_context.client, "user@example.com", "StrongPass123")
    after_login = datetime.now(UTC)

    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["expires_in"] == 7200

    cookies = response.headers.get_list("set-cookie")
    session_cookie = next(cookie for cookie in cookies if "aiikt_session=" in cookie)
    csrf_cookie = next(cookie for cookie in cookies if "aiikt_csrf_token=" in cookie)
    assert "Max-Age=7200" in session_cookie
    assert "Max-Age=7200" in csrf_cookie

    async with test_context.session_factory() as session:
        record = await session.scalar(
            select(AuthSession).where(
                AuthSession.token_hash == hash_token(body["access_token"])
            )
        )
    assert record is not None
    expires_at = record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=UTC)
    assert before_login + timedelta(hours=2) <= expires_at
    assert expires_at <= after_login + timedelta(hours=2)


@pytest.mark.asyncio
@pytest.mark.parametrize(
    ("email", "password"),
    [
        ("missing@example.com", "StrongPass123"),
        ("user@example.com", "WrongPassword123"),
    ],
)
async def test_invalid_credentials(
    test_context: ApiTestContext,
    email: str,
    password: str,
) -> None:
    await create_user(test_context.session_factory, "user@example.com")
    response = await login(test_context.client, email, password)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response.json() == {"detail": "Invalid email or password"}


@pytest.mark.asyncio
async def test_inactive_user_cannot_log_in(test_context: ApiTestContext) -> None:
    await create_user(
        test_context.session_factory,
        "inactive@example.com",
        is_active=False,
    )
    response = await login(test_context.client, "inactive@example.com", "StrongPass123")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response.json() == {"detail": "Invalid email or password"}


@pytest.mark.asyncio
async def test_unauthenticated_access_denied(test_context: ApiTestContext) -> None:
    response = await test_context.client.get("/api/v1/auth/me")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response.json() == {"detail": "Authentication required"}


@pytest.mark.asyncio
async def test_current_user_endpoint(test_context: ApiTestContext) -> None:
    await create_user(test_context.session_factory, "user@example.com")
    login_response = await login(
        test_context.client, "user@example.com", "StrongPass123"
    )
    token = login_response.json()["access_token"]

    response = await test_context.client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == status.HTTP_200_OK
    body = response.json()
    assert body["user"]["email"] == "user@example.com"
    assert body["csrf_token"] == login_response.json()["csrf_token"]
    assert "password_hash" not in body["user"]


@pytest.mark.asyncio
async def test_logout_revokes_session(test_context: ApiTestContext) -> None:
    await create_user(test_context.session_factory, "user@example.com")
    login_response = await login(
        test_context.client, "user@example.com", "StrongPass123"
    )
    token = login_response.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    logout_response = await test_context.client.post(
        "/api/v1/auth/logout",
        headers=headers,
    )
    me_response = await test_context.client.get(
        "/api/v1/auth/me",
        headers=headers,
    )

    assert logout_response.status_code == status.HTTP_200_OK
    assert logout_response.json() == {"message": "Logged out successfully"}
    assert me_response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_expired_session_denied(test_context: ApiTestContext) -> None:
    user = await create_user(test_context.session_factory, "user@example.com")
    token = await create_session(
        test_context.session_factory,
        user.id,
        expires_at=datetime.now(UTC) - timedelta(minutes=1),
    )

    response = await test_context.client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_revoked_session_denied(test_context: ApiTestContext) -> None:
    user = await create_user(test_context.session_factory, "user@example.com")
    token = await create_session(
        test_context.session_factory,
        user.id,
        revoked_at=datetime.now(UTC),
    )

    response = await test_context.client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_csrf_required_for_cookie_auth(test_context: ApiTestContext) -> None:
    await create_user(test_context.session_factory, "user@example.com")
    login_response = await login(
        test_context.client, "user@example.com", "StrongPass123"
    )
    csrf_token = login_response.json()["csrf_token"]

    missing_header = await test_context.client.post("/api/v1/auth/logout")
    valid_request = await test_context.client.post(
        "/api/v1/auth/logout",
        headers={"X-CSRF-Token": csrf_token},
    )

    assert missing_header.status_code == status.HTTP_403_FORBIDDEN
    assert valid_request.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_cookie_session_accesses_protected_endpoints(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role="ADMIN",
    )
    login_response = await login(
        test_context.client, "admin@example.com", "StrongPass123"
    )
    csrf_token = login_response.json()["csrf_token"]

    me_response = await test_context.client.get("/api/v1/auth/me")
    csrf_response = await test_context.client.get("/api/v1/auth/csrf")
    users_response = await test_context.client.get("/api/v1/users")

    assert me_response.status_code == status.HTTP_200_OK
    assert me_response.json()["user"]["email"] == "admin@example.com"
    assert me_response.json()["csrf_token"] == csrf_token
    assert csrf_response.status_code == status.HTTP_200_OK
    assert csrf_response.json()["csrf_token"] == csrf_token
    assert users_response.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_cookie_auth_requires_csrf_for_user_creation(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role="ADMIN",
    )
    login_response = await login(
        test_context.client, "admin@example.com", "StrongPass123"
    )
    csrf_token = login_response.json()["csrf_token"]
    payload = {
        "email": "newuser@example.com",
        "full_name": "New User",
        "password": "AnotherPass123",
    }

    missing_header = await test_context.client.post("/api/v1/users", json=payload)
    valid_request = await test_context.client.post(
        "/api/v1/users",
        headers={get_settings().csrf_header_name: csrf_token},
        json=payload,
    )

    assert missing_header.status_code == status.HTTP_403_FORBIDDEN
    assert valid_request.status_code == status.HTTP_201_CREATED


@pytest.mark.asyncio
async def test_logout_clears_both_cookies_and_revokes_session(
    test_context: ApiTestContext,
) -> None:
    await create_user(test_context.session_factory, "user@example.com")
    login_response = await login(
        test_context.client, "user@example.com", "StrongPass123"
    )
    csrf_token = login_response.json()["csrf_token"]

    logout_response = await test_context.client.post(
        "/api/v1/auth/logout",
        headers={get_settings().csrf_header_name: csrf_token},
    )
    me_response = await test_context.client.get("/api/v1/auth/me")

    assert logout_response.status_code == status.HTTP_200_OK
    cookies = logout_response.headers.get_list("set-cookie")
    session_cookie = next(
        cookie
        for cookie in cookies
        if cookie.startswith(f"{get_settings().session_cookie_name}=")
    )
    csrf_cookie = next(
        cookie
        for cookie in cookies
        if cookie.startswith(f"{get_settings().csrf_cookie_name}=")
    )
    assert "Max-Age=0" in session_cookie
    assert "Max-Age=0" in csrf_cookie
    assert me_response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_expired_cookie_session_denied(test_context: ApiTestContext) -> None:
    user = await create_user(test_context.session_factory, "user@example.com")
    token = await create_session(
        test_context.session_factory,
        user.id,
        expires_at=datetime.now(UTC) - timedelta(minutes=1),
    )
    test_context.client.cookies.set(get_settings().session_cookie_name, token)

    response = await test_context.client.get("/api/v1/auth/me")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
