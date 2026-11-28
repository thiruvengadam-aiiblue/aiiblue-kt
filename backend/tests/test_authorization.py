from uuid import uuid4

import pytest
from fastapi import status
from httpx import AsyncClient

from app.modules.auth.authorization.constants import UserRole
from tests.conftest import ApiTestContext, create_membership, create_user, login


async def bearer_headers(client: AsyncClient, email: str) -> dict[str, str]:
    response = await login(client, email, "StrongPass123")
    assert response.status_code == status.HTTP_200_OK
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.mark.asyncio
async def test_admin_can_manage_users(test_context: ApiTestContext) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")

    create_response = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "employee@example.com",
            "full_name": "New Employee",
            "password": "AnotherPass123",
            "role": "EMPLOYEE",
        },
    )
    list_response = await test_context.client.get("/api/v1/users", headers=headers)
    assert create_response.status_code == status.HTTP_201_CREATED
    assert list_response.status_code == status.HTTP_200_OK
    assert any(
        user["email"] == "employee@example.com"
        for user in list_response.json()["items"]
    )

    user_id = create_response.json()["id"]
    update_response = await test_context.client.patch(
        f"/api/v1/users/{user_id}",
        headers=headers,
        json={"full_name": "Renamed Employee"},
    )
    assert update_response.status_code == status.HTTP_200_OK
    assert update_response.json()["full_name"] == "Renamed Employee"


@pytest.mark.asyncio
async def test_employee_cannot_manage_users(test_context: ApiTestContext) -> None:
    employee = await create_user(test_context.session_factory, "employee@example.com")
    headers = await bearer_headers(test_context.client, "employee@example.com")

    list_response = await test_context.client.get("/api/v1/users", headers=headers)
    create_response = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "another@example.com",
            "full_name": "Another Employee",
            "password": "AnotherPass123",
        },
    )
    idor_response = await test_context.client.patch(
        f"/api/v1/users/{employee.id}",
        headers=headers,
        json={"role": "ADMIN"},
    )

    for response in (list_response, create_response, idor_response):
        assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.asyncio
async def test_unauthenticated_user_management_denied(
    test_context: ApiTestContext,
) -> None:
    response = await test_context.client.get("/api/v1/users")

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


@pytest.mark.asyncio
async def test_employee_cannot_promote_self(test_context: ApiTestContext) -> None:
    employee = await create_user(test_context.session_factory, "employee@example.com")
    headers = await bearer_headers(test_context.client, "employee@example.com")

    response = await test_context.client.patch(
        f"/api/v1/users/{employee.id}",
        headers=headers,
        json={"role": "ADMIN"},
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN


@pytest.mark.asyncio
async def test_both_roles_can_access_general_chat(test_context: ApiTestContext) -> None:
    await create_user(test_context.session_factory, "employee@example.com")
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )

    employee_headers = await bearer_headers(test_context.client, "employee@example.com")
    admin_headers = await bearer_headers(test_context.client, "admin@example.com")

    employee_response = await test_context.client.get(
        "/test/general-chat",
        headers=employee_headers,
    )
    admin_response = await test_context.client.get(
        "/test/general-chat",
        headers=admin_headers,
    )

    assert employee_response.status_code == status.HTTP_200_OK
    assert admin_response.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_admin_can_access_unassigned_project(test_context: ApiTestContext) -> None:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    headers = await bearer_headers(test_context.client, "admin@example.com")
    project_id = uuid4()

    response = await test_context.client.get(
        f"/test/projects/{project_id}",
        headers=headers,
    )

    assert response.status_code == status.HTTP_200_OK


@pytest.mark.asyncio
async def test_employee_project_membership_access(test_context: ApiTestContext) -> None:
    employee = await create_user(test_context.session_factory, "employee@example.com")
    headers = await bearer_headers(test_context.client, "employee@example.com")
    assigned_project_id = uuid4()
    unassigned_project_id = uuid4()
    await create_membership(
        test_context.session_factory,
        employee.id,
        assigned_project_id,
    )

    assigned_response = await test_context.client.get(
        f"/test/projects/{assigned_project_id}",
        headers=headers,
    )
    unassigned_response = await test_context.client.get(
        f"/test/projects/{unassigned_project_id}",
        headers=headers,
    )

    assert assigned_response.status_code == status.HTTP_200_OK
    assert unassigned_response.status_code == status.HTTP_403_FORBIDDEN
