from uuid import UUID, uuid4

import pytest
from fastapi import status
from httpx import AsyncClient
from sqlalchemy import select

from app.core.config import get_settings
from app.modules.auth.authorization.constants import UserRole
from app.modules.auth.sessions.models import Session as AuthSession
from app.modules.auth.sessions.password import verify_password
from app.modules.users.constants import LAST_ACTIVE_ADMIN_DETAIL
from app.modules.users.repository import UserRepository
from tests.conftest import ApiTestContext, create_user, login


async def bearer_headers(client: AsyncClient, email: str) -> dict[str, str]:
    response = await login(client, email, "StrongPass123")
    assert response.status_code == status.HTTP_200_OK
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


async def stored_sessions(
    test_context: ApiTestContext, user_id: UUID
) -> list[AuthSession]:
    async with test_context.session_factory() as session:
        result = await session.execute(
            select(AuthSession).where(AuthSession.user_id == user_id)
        )
        return list(result.scalars().all())


@pytest.mark.asyncio
async def test_admin_can_list_get_create_and_update_users(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    employee = await create_user(
        test_context.session_factory,
        "employee@example.com",
        full_name="Ada Lovelace",
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")

    list_response = await test_context.client.get("/api/v1/users", headers=headers)
    assert list_response.status_code == status.HTTP_200_OK
    body = list_response.json()
    assert body["total"] == 2
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert len(body["items"]) == 2
    assert all("password_hash" not in user for user in body["items"])

    get_response = await test_context.client.get(
        f"/api/v1/users/{employee.id}", headers=headers
    )
    assert get_response.status_code == status.HTTP_200_OK
    assert get_response.json()["email"] == "employee@example.com"
    assert "password_hash" not in get_response.json()

    missing_response = await test_context.client.get(
        f"/api/v1/users/{uuid4()}", headers=headers
    )
    assert missing_response.status_code == status.HTTP_404_NOT_FOUND

    create_response = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "new@example.com",
            "full_name": "New User",
            "password": "AnotherPass123",
        },
    )
    assert create_response.status_code == status.HTTP_201_CREATED
    assert create_response.json()["role"] == "EMPLOYEE"
    assert "password_hash" not in create_response.json()

    update_response = await test_context.client.patch(
        f"/api/v1/users/{create_response.json()['id']}",
        headers=headers,
        json={"email": "Renamed@Example.com", "full_name": "Renamed User"},
    )
    assert update_response.status_code == status.HTTP_200_OK
    assert update_response.json()["email"] == "renamed@example.com"
    assert update_response.json()["full_name"] == "Renamed User"


@pytest.mark.asyncio
async def test_employee_cannot_use_user_management_endpoints(
    test_context: ApiTestContext,
) -> None:
    await create_user(test_context.session_factory, "employee@example.com")
    target = await create_user(test_context.session_factory, "target@example.com")
    headers = await bearer_headers(test_context.client, "employee@example.com")

    responses = [
        await test_context.client.get("/api/v1/users", headers=headers),
        await test_context.client.get(
            f"/api/v1/users/{target.id}", headers=headers
        ),
        await test_context.client.post(
            "/api/v1/users",
            headers=headers,
            json={
                "email": "another@example.com",
                "full_name": "Another User",
                "password": "AnotherPass123",
            },
        ),
        await test_context.client.patch(
            f"/api/v1/users/{target.id}",
            headers=headers,
            json={"full_name": "Changed Name"},
        ),
        await test_context.client.patch(
            f"/api/v1/users/{target.id}/role",
            headers=headers,
            json={"role": "ADMIN"},
        ),
        await test_context.client.patch(
            f"/api/v1/users/{target.id}/status",
            headers=headers,
            json={"is_active": False},
        ),
    ]

    assert all(
        response.status_code == status.HTTP_403_FORBIDDEN for response in responses
    )


@pytest.mark.asyncio
async def test_list_users_filters_search_sorts_and_paginates(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
        full_name="Admin User",
    )
    await create_user(
        test_context.session_factory,
        "ada@example.com",
        full_name="Ada Lovelace",
    )
    await create_user(
        test_context.session_factory,
        "grace@example.com",
        full_name="Grace Hopper",
    )
    await create_user(
        test_context.session_factory,
        "linus@example.com",
        full_name="Linus Torvalds",
        is_active=False,
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")

    filtered = await test_context.client.get(
        "/api/v1/users?search=ada&role=EMPLOYEE&is_active=true"
        "&page=1&page_size=1&sort_by=email&sort_order=asc",
        headers=headers,
    )
    assert filtered.status_code == status.HTTP_200_OK
    body = filtered.json()
    assert body["total"] == 1
    assert [user["email"] for user in body["items"]] == ["ada@example.com"]

    inactive = await test_context.client.get(
        "/api/v1/users?is_active=false", headers=headers
    )
    assert inactive.json()["total"] == 1
    assert inactive.json()["items"][0]["email"] == "linus@example.com"

    admins = await test_context.client.get(
        "/api/v1/users?role=ADMIN", headers=headers
    )
    assert admins.json()["total"] == 1

    wildcard = await test_context.client.get(
        "/api/v1/users?search=%25", headers=headers
    )
    assert wildcard.json()["total"] == 0

    sorted_users = await test_context.client.get(
        "/api/v1/users?sort_by=full_name&sort_order=desc&page_size=100",
        headers=headers,
    )
    emails = [user["email"] for user in sorted_users.json()["items"]]
    assert emails[0] == "linus@example.com"
    assert emails[-1] == "ada@example.com"

    for query in (
        "?page=0",
        "?page_size=101",
        "?sort_by=unknown",
        "?role=MANAGER",
    ):
        invalid = await test_context.client.get(
            f"/api/v1/users{query}", headers=headers
        )
        assert invalid.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
async def test_list_sorting_uses_stable_id_tie_breaker(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    first = await create_user(
        test_context.session_factory,
        "first@example.com",
        full_name="Same Name",
    )
    second = await create_user(
        test_context.session_factory,
        "second@example.com",
        full_name="Same Name",
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")

    response = await test_context.client.get(
        "/api/v1/users?sort_by=full_name&sort_order=asc&page_size=100",
        headers=headers,
    )
    tied_ids = [
        UUID(user["id"])
        for user in response.json()["items"]
        if user["full_name"] == "Same Name"
    ]

    assert tied_ids == sorted([first.id, second.id])


@pytest.mark.asyncio
async def test_create_user_hashes_password_and_rejects_duplicate_email(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")
    payload = {
        "email": "Mixed@Example.com",
        "full_name": "Mixed Case",
        "password": "StrongPass123",
    }

    response = await test_context.client.post(
        "/api/v1/users", headers=headers, json=payload
    )
    assert response.status_code == status.HTTP_201_CREATED
    assert response.json()["email"] == "mixed@example.com"
    assert "password_hash" not in response.json()

    async with test_context.session_factory() as session:
        stored = await UserRepository(session).get_by_email("mixed@example.com")
    assert stored is not None
    assert stored.password_hash != "StrongPass123"
    assert verify_password("StrongPass123", stored.password_hash)

    duplicate = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={**payload, "email": "mixed@example.com"},
    )
    assert duplicate.status_code == status.HTTP_409_CONFLICT


@pytest.mark.asyncio
async def test_update_user_profile_validates_fields_and_duplicate_email(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    employee = await create_user(
        test_context.session_factory, "employee@example.com"
    )
    await create_user(test_context.session_factory, "other@example.com")
    headers = await bearer_headers(test_context.client, "admin@example.com")

    response = await test_context.client.patch(
        f"/api/v1/users/{employee.id}",
        headers=headers,
        json={"email": "Updated@Example.com", "full_name": "Updated Name"},
    )
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["email"] == "updated@example.com"
    assert response.json()["full_name"] == "Updated Name"

    duplicate = await test_context.client.patch(
        f"/api/v1/users/{employee.id}",
        headers=headers,
        json={"email": "admin@example.com"},
    )
    assert duplicate.status_code == status.HTTP_409_CONFLICT

    empty = await test_context.client.patch(
        f"/api/v1/users/{employee.id}", headers=headers, json={}
    )
    assert empty.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT

    role_via_profile = await test_context.client.patch(
        f"/api/v1/users/{employee.id}",
        headers=headers,
        json={"role": "ADMIN"},
    )
    assert role_via_profile.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
async def test_role_change_revokes_existing_sessions(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    employee = await create_user(
        test_context.session_factory, "employee@example.com"
    )
    admin_headers = await bearer_headers(test_context.client, "admin@example.com")
    employee_headers = await bearer_headers(test_context.client, "employee@example.com")

    before = await stored_sessions(test_context, employee.id)
    assert len(before) == 1
    assert before[0].revoked_at is None

    response = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/role",
        headers=admin_headers,
        json={"role": "ADMIN"},
    )
    assert response.status_code == status.HTTP_200_OK
    assert response.json()["role"] == "ADMIN"

    after = await stored_sessions(test_context, employee.id)
    assert all(session.revoked_at is not None for session in after)

    me_response = await test_context.client.get(
        "/api/v1/auth/me", headers=employee_headers
    )
    assert me_response.status_code == status.HTTP_401_UNAUTHORIZED

    invalid = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/role",
        headers=admin_headers,
        json={"role": "MANAGER"},
    )
    assert invalid.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
async def test_last_active_admin_cannot_be_demoted_or_deactivated(
    test_context: ApiTestContext,
) -> None:
    admin = await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")

    demote = await test_context.client.patch(
        f"/api/v1/users/{admin.id}/role",
        headers=headers,
        json={"role": "EMPLOYEE"},
    )
    deactivate = await test_context.client.patch(
        f"/api/v1/users/{admin.id}/status",
        headers=headers,
        json={"is_active": False},
    )
    assert demote.status_code == status.HTTP_409_CONFLICT
    assert demote.json()["detail"] == LAST_ACTIVE_ADMIN_DETAIL
    assert deactivate.status_code == status.HTTP_409_CONFLICT
    assert deactivate.json()["detail"] == LAST_ACTIVE_ADMIN_DETAIL

    second_admin = await create_user(
        test_context.session_factory,
        "second-admin@example.com",
        role=UserRole.ADMIN,
    )
    demote_second = await test_context.client.patch(
        f"/api/v1/users/{second_admin.id}/role",
        headers=headers,
        json={"role": "EMPLOYEE"},
    )
    assert demote_second.status_code == status.HTTP_200_OK

    deactivate_last = await test_context.client.patch(
        f"/api/v1/users/{admin.id}/status",
        headers=headers,
        json={"is_active": False},
    )
    assert deactivate_last.status_code == status.HTTP_409_CONFLICT


@pytest.mark.asyncio
async def test_deactivation_revokes_sessions_and_activation_allows_login(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    employee = await create_user(
        test_context.session_factory, "employee@example.com"
    )
    admin_headers = await bearer_headers(test_context.client, "admin@example.com")
    employee_headers = await bearer_headers(test_context.client, "employee@example.com")

    deactivate = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/status",
        headers=admin_headers,
        json={"is_active": False},
    )
    assert deactivate.status_code == status.HTTP_200_OK
    assert deactivate.json()["is_active"] is False
    assert all(
        session.revoked_at is not None
        for session in await stored_sessions(test_context, employee.id)
    )

    me_response = await test_context.client.get(
        "/api/v1/auth/me", headers=employee_headers
    )
    assert me_response.status_code == status.HTTP_401_UNAUTHORIZED

    activate = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/status",
        headers=admin_headers,
        json={"is_active": True},
    )
    assert activate.status_code == status.HTTP_200_OK
    assert activate.json()["is_active"] is True

    relogin = await login(test_context.client, "employee@example.com", "StrongPass123")
    assert relogin.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_cookie_auth_requires_csrf_for_role_and_status_changes(
    test_context: ApiTestContext,
) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    employee = await create_user(
        test_context.session_factory, "employee@example.com"
    )
    login_response = await login(test_context.client, "admin@example.com", "StrongPass123")
    csrf_token = login_response.json()["csrf_token"]
    csrf_header = get_settings().csrf_header_name

    no_csrf_role = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/role", json={"role": "ADMIN"}
    )
    no_csrf_status = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/status", json={"is_active": False}
    )
    assert no_csrf_role.status_code == status.HTTP_403_FORBIDDEN
    assert no_csrf_status.status_code == status.HTTP_403_FORBIDDEN

    with_csrf_role = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/role",
        headers={csrf_header: csrf_token},
        json={"role": "ADMIN"},
    )
    with_csrf_status = await test_context.client.patch(
        f"/api/v1/users/{employee.id}/status",
        headers={csrf_header: csrf_token},
        json={"is_active": False},
    )
    assert with_csrf_role.status_code == status.HTTP_200_OK
    assert with_csrf_status.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_unauthenticated_user_management_denied(
    test_context: ApiTestContext,
) -> None:
    responses = [
        await test_context.client.get("/api/v1/users"),
        await test_context.client.get(f"/api/v1/users/{uuid4()}"),
        await test_context.client.post(
            "/api/v1/users",
            json={
                "email": "new@example.com",
                "full_name": "New User",
                "password": "StrongPass123",
            },
        ),
        await test_context.client.patch(
            f"/api/v1/users/{uuid4()}", json={"full_name": "New Name"}
        ),
        await test_context.client.patch(
            f"/api/v1/users/{uuid4()}/role", json={"role": "ADMIN"}
        ),
        await test_context.client.patch(
            f"/api/v1/users/{uuid4()}/status", json={"is_active": False}
        ),
    ]

    assert all(
        response.status_code == status.HTTP_401_UNAUTHORIZED for response in responses
    )
