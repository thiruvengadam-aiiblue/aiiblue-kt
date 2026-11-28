"""Realistic OpenAPI examples for the authentication endpoints."""

ADMIN_USER_EXAMPLE = {
    "id": "3f4a9c28-1d6b-4f8a-9c2e-7b5d0a1e6f34",
    "email": "admin@example.com",
    "full_name": "Ada Administrator",
    "role": "ADMIN",
    "is_active": True,
    "created_at": "2026-01-12T09:30:00Z",
}

EMPLOYEE_USER_EXAMPLE = {
    "id": "9b1d7e53-8a2c-4d61-b0f4-2e6c8a5d3f17",
    "email": "employee@example.com",
    "full_name": "Sam Employee",
    "role": "EMPLOYEE",
    "is_active": True,
    "created_at": "2026-02-03T14:15:00Z",
}

LOGIN_REQUEST_EXAMPLE = {
    "email": "admin@example.com",
    "password": "YourPassword123!",
}

ADMIN_SESSION_TOKEN_EXAMPLE = "R7p9Wm2KvQ8yT4nL6sJ0hF3dA1cB5eU9iO2rXaZgC4w"
EMPLOYEE_SESSION_TOKEN_EXAMPLE = "T2vN8kQ4mZ6rS0pL7xJ3hF9wA5cB1dE8gU2iO6yRaZb"
ADMIN_CSRF_TOKEN_EXAMPLE = (
    "b7f4c2a9e1d86f305a2c9b7e4d1f8063c5a7e9b2d4f6018a3c5e7d9b0f2a4c61"
)
EMPLOYEE_CSRF_TOKEN_EXAMPLE = (
    "e3a91c7d5b0f2846a1c9e7d3b5f80246d9c1e7a3b5f08624c7d9e1a3f5b708c2"
)

LOGIN_RESPONSE_ADMIN_EXAMPLE = {
    "access_token": ADMIN_SESSION_TOKEN_EXAMPLE,
    "token_type": "bearer",
    "expires_in": 604800,
    "csrf_token": ADMIN_CSRF_TOKEN_EXAMPLE,
    "user": ADMIN_USER_EXAMPLE,
}

LOGIN_RESPONSE_EMPLOYEE_EXAMPLE = {
    "access_token": EMPLOYEE_SESSION_TOKEN_EXAMPLE,
    "token_type": "bearer",
    "expires_in": 604800,
    "csrf_token": EMPLOYEE_CSRF_TOKEN_EXAMPLE,
    "user": EMPLOYEE_USER_EXAMPLE,
}

CURRENT_USER_RESPONSE_ADMIN_EXAMPLE = {
    "user": ADMIN_USER_EXAMPLE,
    "csrf_token": ADMIN_CSRF_TOKEN_EXAMPLE,
}

CURRENT_USER_RESPONSE_EMPLOYEE_EXAMPLE = {
    "user": EMPLOYEE_USER_EXAMPLE,
    "csrf_token": EMPLOYEE_CSRF_TOKEN_EXAMPLE,
}

CSRF_RESPONSE_EXAMPLE = {"csrf_token": ADMIN_CSRF_TOKEN_EXAMPLE}

LOGOUT_RESPONSE_EXAMPLE = {"message": "Logged out successfully"}

INVALID_CREDENTIALS_EXAMPLE = {"detail": "Invalid email or password"}
AUTHENTICATION_REQUIRED_EXAMPLE = {"detail": "Authentication required"}
CSRF_VALIDATION_FAILED_EXAMPLE = {"detail": "CSRF token is missing or invalid"}

VALIDATION_ERROR_EXAMPLE = {
    "detail": [
        {
            "type": "missing",
            "loc": ["body", "password"],
            "msg": "Field required",
            "input": {"email": "admin@example.com"},
        }
    ]
}
