import pytest
from fastapi import status

from app.modules.auth.authorization.constants import UserRole
from tests.conftest import ApiTestContext, create_user, login


async def admin_headers(test_context: ApiTestContext) -> dict[str, str]:
    await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
    )
    response = await login(test_context.client, "admin@example.com", "StrongPass123")
    assert response.status_code == status.HTTP_200_OK
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "payload",
    [
        {"email": "not-an-email", "password": "StrongPass123"},
        {"email": "user@example.com"},
        {"password": "StrongPass123"},
        {
            "email": "user@example.com",
            "password": "StrongPass123",
            "role": "ADMIN",
        },
    ],
)
async def test_login_input_validation(
    test_context: ApiTestContext,
    payload: dict[str, str],
) -> None:
    response = await test_context.client.post(
        "/api/v1/auth/login",
        json=payload,
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "password",
    [
        "short1",
        "OnlyLettersHere",
        "123456789012",
    ],
)
async def test_password_policy(
    test_context: ApiTestContext,
    password: str,
) -> None:
    headers = await admin_headers(test_context)

    response = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "newuser@example.com",
            "full_name": "New User",
            "password": password,
        },
    )

    assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
async def test_user_create_validation(test_context: ApiTestContext) -> None:
    headers = await admin_headers(test_context)

    invalid_email = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "invalid-email",
            "full_name": "New User",
            "password": "StrongPass123",
        },
    )
    missing_fields = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={"email": "newuser@example.com"},
    )
    invalid_role = await test_context.client.post(
        "/api/v1/users",
        headers=headers,
        json={
            "email": "newuser@example.com",
            "full_name": "New User",
            "password": "StrongPass123",
            "role": "MANAGER",
        },
    )

    for response in (invalid_email, missing_fields, invalid_role):
        assert response.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT
