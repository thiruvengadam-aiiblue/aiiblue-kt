from typing import Any

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app
from app.main import settings as app_settings


def test_auth_security_schemes_documented() -> None:
    schema = app.openapi()
    schemes = schema["components"]["securitySchemes"]
    settings = get_settings()

    assert schemes["SessionCookie"]["type"] == "apiKey"
    assert schemes["SessionCookie"]["in"] == "cookie"
    assert schemes["SessionCookie"]["name"] == settings.session_cookie_name
    assert schemes["BearerAuth"]["type"] == "http"
    assert schemes["BearerAuth"]["scheme"] == "bearer"


def test_login_examples_documented() -> None:
    schema = app.openapi()
    operation = schema["paths"]["/api/v1/auth/login"]["post"]

    request_examples = operation["requestBody"]["content"]["application/json"][
        "examples"
    ]
    assert request_examples["default"]["value"] == {
        "email": "admin@example.com",
        "password": "YourPassword123!",
    }

    success = operation["responses"]["200"]["content"]["application/json"]
    assert success["schema"] == {"$ref": "#/components/schemas/LoginResponse"}
    assert success["examples"]["admin"]["value"]["user"]["role"] == "ADMIN"
    assert success["examples"]["employee"]["value"]["user"]["role"] == "EMPLOYEE"

    unauthorized = operation["responses"]["401"]["content"]["application/json"]
    assert unauthorized["schema"] == {"$ref": "#/components/schemas/ErrorResponse"}
    assert unauthorized["example"] == {"detail": "Invalid email or password"}

    validation = operation["responses"]["422"]["content"]["application/json"]
    assert validation["schema"] == {"$ref": "#/components/schemas/HTTPValidationError"}
    assert validation["example"]["detail"][0]["loc"] == ["body", "password"]


def test_protected_endpoint_examples_and_csrf_documented() -> None:
    schema = app.openapi()
    settings = get_settings()
    expected_security = [{"SessionCookie": []}, {"BearerAuth": []}]

    for path in (
        "/api/v1/auth/me",
        "/api/v1/auth/csrf",
        "/api/v1/auth/logout",
    ):
        operation = schema["paths"][path]["get" if path.endswith(("me", "csrf")) else "post"]
        assert operation["security"] == expected_security

    me_success = schema["paths"]["/api/v1/auth/me"]["get"]["responses"]["200"]
    me_examples = me_success["content"]["application/json"]["examples"]
    assert me_examples["admin"]["value"]["user"]["role"] == "ADMIN"
    assert me_examples["employee"]["value"]["user"]["role"] == "EMPLOYEE"

    csrf_success = schema["paths"]["/api/v1/auth/csrf"]["get"]["responses"]["200"]
    assert "csrf_token" in csrf_success["content"]["application/json"]["example"]

    logout_operation = schema["paths"]["/api/v1/auth/logout"]["post"]
    assert logout_operation["responses"]["200"]["content"]["application/json"][
        "example"
    ] == {"message": "Logged out successfully"}
    assert logout_operation["responses"]["403"]["content"]["application/json"][
        "example"
    ] == {"detail": "CSRF token is missing or invalid"}

    csrf_parameters = [
        parameter
        for parameter in logout_operation["parameters"]
        if parameter["name"] == settings.csrf_header_name
    ]
    assert len(csrf_parameters) == 1
    assert csrf_parameters[0]["in"] == "header"
    assert "session cookie" in csrf_parameters[0]["description"]

    for path, method in (
        ("/api/v1/users", "post"),
        ("/api/v1/users/{user_id}", "patch"),
        ("/api/v1/users/{user_id}/role", "patch"),
        ("/api/v1/users/{user_id}/status", "patch"),
    ):
        names = [
            parameter["name"]
            for parameter in schema["paths"][path][method]["parameters"]
        ]
        assert settings.csrf_header_name in names


def test_user_list_response_documented() -> None:
    operation = app.openapi()["paths"]["/api/v1/users"]["get"]

    assert operation["responses"]["200"]["content"]["application/json"]["schema"] == {
        "$ref": "#/components/schemas/UserListResponse"
    }


def test_openapi_schema_references_resolve() -> None:
    schema = app.openapi()
    schemas = schema["components"]["schemas"]

    def collect_refs(value: Any) -> list[str]:
        if isinstance(value, dict):
            refs = [value["$ref"]] if "$ref" in value else []
            for nested in value.values():
                refs.extend(collect_refs(nested))
            return refs
        if isinstance(value, list):
            return [ref for item in value for ref in collect_refs(item)]
        return []

    for ref in collect_refs(schema):
        assert ref.startswith("#/components/schemas/")
        assert ref.removeprefix("#/components/schemas/") in schemas


def test_scalar_reference_configured_for_local_auth_testing() -> None:
    client = TestClient(app)
    response = client.get("/reference")

    assert response.status_code == 200
    persist_auth_enabled = app_settings.environment == "development"
    assert ('"persistAuth": true' in response.text) is persist_auth_enabled
    assert '"expandAllResponses": true' in response.text
    assert '"url": "/openapi.json"' in response.text
