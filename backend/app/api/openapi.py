"""OpenAPI configuration shared by the API routers."""

from typing import Any

from fastapi import FastAPI
from fastapi.openapi.utils import get_openapi

from app.core.config import get_settings

SESSION_COOKIE_SCHEME = "SessionCookie"
BEARER_SCHEME = "BearerAuth"


def configure_openapi(app: FastAPI) -> None:
    """Add the authentication schemes used by the real session implementation."""

    def custom_openapi() -> dict[str, Any]:
        if app.openapi_schema:
            return app.openapi_schema

        settings = get_settings()
        schema = get_openapi(
            title=app.title,
            version=app.version,
            description=app.description,
            routes=app.routes,
            tags=app.openapi_tags,
            servers=app.servers,
        )
        schemes = schema.setdefault("components", {}).setdefault(
            "securitySchemes", {}
        )
        schemes[SESSION_COOKIE_SCHEME] = {
            "type": "apiKey",
            "in": "cookie",
            "name": settings.session_cookie_name,
            "description": (
                "Session token set by POST /api/v1/auth/login. The browser stores the "
                "HttpOnly cookie automatically. Leave this field empty when testing in "
                "Scalar, log in first, and use the same browser session."
            ),
        }
        schemes[BEARER_SCHEME] = {
            "type": "http",
            "scheme": "bearer",
            "description": (
                "Session token returned by POST /api/v1/auth/login. Requests made with "
                "this scheme do not require a CSRF header."
            ),
        }
        app.openapi_schema = schema
        return schema

    app.openapi = custom_openapi  # type: ignore[method-assign]


def protected_operation_openapi(*, csrf: bool = False) -> dict[str, Any]:
    """OpenAPI metadata for operations that accept cookie or bearer sessions."""
    extra: dict[str, Any] = {
        "security": [{SESSION_COOKIE_SCHEME: []}, {BEARER_SCHEME: []}]
    }
    if csrf:
        extra["parameters"] = [csrf_header_parameter()]
    return extra


def csrf_header_parameter() -> dict[str, Any]:
    """Describe the CSRF header required by cookie-authenticated unsafe requests."""
    return {
        "name": get_settings().csrf_header_name,
        "in": "header",
        "required": False,
        "description": (
            "CSRF token returned by GET /api/v1/auth/csrf or POST /api/v1/auth/login. "
            "Required for POST, PUT, PATCH and DELETE requests authenticated with the "
            "session cookie. Not required for Bearer-authenticated requests."
        ),
        "schema": {"type": "string", "minLength": 1},
    }
