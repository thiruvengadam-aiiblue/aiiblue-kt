from typing import Annotated

from fastapi import APIRouter, Body, Response, status

from app.api.openapi import protected_operation_openapi
from app.core.config import get_settings
from app.modules.auth.authentication.examples import (
    AUTHENTICATION_REQUIRED_EXAMPLE,
    CSRF_RESPONSE_EXAMPLE,
    CSRF_VALIDATION_FAILED_EXAMPLE,
    CURRENT_USER_RESPONSE_ADMIN_EXAMPLE,
    CURRENT_USER_RESPONSE_EMPLOYEE_EXAMPLE,
    INVALID_CREDENTIALS_EXAMPLE,
    LOGIN_REQUEST_EXAMPLE,
    LOGIN_RESPONSE_ADMIN_EXAMPLE,
    LOGIN_RESPONSE_EMPLOYEE_EXAMPLE,
    LOGOUT_RESPONSE_EXAMPLE,
    VALIDATION_ERROR_EXAMPLE,
)
from app.modules.auth.authentication.schemas import (
    CsrfResponse,
    CurrentUserResponse,
    ErrorResponse,
    LoginRequest,
    LoginResponse,
    MessageResponse,
)
from app.modules.auth.authorization.dependencies import (
    AuthServiceDep,
    PrincipalDep,
    SessionServiceDep,
)
from app.modules.auth.sessions.cookies import clear_session_cookies, set_session_cookies
from app.modules.users.schemas import UserRead

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/login",
    response_model=LoginResponse,
    summary="Log in",
    description=(
        "Create a session and set the session and CSRF cookies. The session cookie is "
        "HttpOnly and is sent automatically by the browser on later requests. Use the "
        "returned csrf_token in the X-CSRF-Token header for cookie-authenticated unsafe "
        "requests."
    ),
    responses={
        status.HTTP_200_OK: {
            "model": LoginResponse,
            "description": "Successful login with user information, CSRF token and expiry.",
            "content": {
                "application/json": {
                    "examples": {
                        "admin": {
                            "summary": "Administrator",
                            "value": LOGIN_RESPONSE_ADMIN_EXAMPLE,
                        },
                        "employee": {
                            "summary": "Employee",
                            "value": LOGIN_RESPONSE_EMPLOYEE_EXAMPLE,
                        },
                    }
                }
            },
        },
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Invalid credentials.",
            "content": {
                "application/json": {
                    "example": INVALID_CREDENTIALS_EXAMPLE,
                }
            },
        },
    },
    openapi_extra={
        "responses": {
            "422": {
                "content": {
                    "application/json": {"example": VALIDATION_ERROR_EXAMPLE}
                }
            }
        }
    },
)
async def login(
    payload: Annotated[
        LoginRequest,
        Body(
            openapi_examples={
                "default": {
                    "summary": "Administrator credentials",
                    "value": LOGIN_REQUEST_EXAMPLE,
                }
            }
        ),
    ],
    response: Response,
    service: AuthServiceDep,
) -> LoginResponse:
    settings = get_settings()
    result = await service.login(payload.email, payload.password)
    set_session_cookies(response, result.token, result.csrf_token, settings)
    return LoginResponse(
        access_token=result.token,
        expires_in=settings.session_ttl_seconds,
        csrf_token=result.csrf_token,
        user=UserRead.model_validate(result.user),
    )


@router.post(
    "/logout",
    response_model=MessageResponse,
    summary="Log out",
    description=(
        "Revoke the current session and clear both the session and CSRF cookies. "
        "Cookie-authenticated requests must include the X-CSRF-Token header."
    ),
    responses={
        status.HTTP_200_OK: {
            "model": MessageResponse,
            "description": "Successful logout.",
            "content": {"application/json": {"example": LOGOUT_RESPONSE_EXAMPLE}},
        },
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Authentication required.",
            "content": {
                "application/json": {"example": AUTHENTICATION_REQUIRED_EXAMPLE}
            },
        },
        status.HTTP_403_FORBIDDEN: {
            "model": ErrorResponse,
            "description": "CSRF token is missing or invalid.",
            "content": {
                "application/json": {"example": CSRF_VALIDATION_FAILED_EXAMPLE}
            },
        },
    },
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def logout(
    response: Response,
    principal: PrincipalDep,
    service: AuthServiceDep,
) -> MessageResponse:
    await service.logout(principal.token)
    clear_session_cookies(response, get_settings())
    return MessageResponse(message="Logged out successfully")


@router.get(
    "/me",
    response_model=CurrentUserResponse,
    summary="Get current user",
    description="Return the user for the current session and its CSRF token.",
    responses={
        status.HTTP_200_OK: {
            "model": CurrentUserResponse,
            "description": "Current authenticated user.",
            "content": {
                "application/json": {
                    "examples": {
                        "admin": {
                            "summary": "Administrator",
                            "value": CURRENT_USER_RESPONSE_ADMIN_EXAMPLE,
                        },
                        "employee": {
                            "summary": "Employee",
                            "value": CURRENT_USER_RESPONSE_EMPLOYEE_EXAMPLE,
                        },
                    }
                }
            },
        },
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Authentication required or session expired.",
            "content": {
                "application/json": {"example": AUTHENTICATION_REQUIRED_EXAMPLE}
            },
        },
    },
    openapi_extra=protected_operation_openapi(),
)
async def current_user(
    principal: PrincipalDep,
    sessions: SessionServiceDep,
) -> CurrentUserResponse:
    return CurrentUserResponse(
        user=UserRead.model_validate(principal.user),
        csrf_token=sessions.csrf_token(principal.token),
    )


@router.get(
    "/csrf",
    response_model=CsrfResponse,
    summary="Get CSRF token",
    description=(
        "Return the CSRF token for the current session. Send it in the X-CSRF-Token "
        "header on cookie-authenticated unsafe requests."
    ),
    responses={
        status.HTTP_200_OK: {
            "model": CsrfResponse,
            "description": "CSRF token.",
            "content": {"application/json": {"example": CSRF_RESPONSE_EXAMPLE}},
        },
        status.HTTP_401_UNAUTHORIZED: {
            "model": ErrorResponse,
            "description": "Authentication required or session expired.",
            "content": {
                "application/json": {"example": AUTHENTICATION_REQUIRED_EXAMPLE}
            },
        },
    },
    openapi_extra=protected_operation_openapi(),
)
async def csrf_token(
    principal: PrincipalDep,
    sessions: SessionServiceDep,
) -> CsrfResponse:
    return CsrfResponse(csrf_token=sessions.csrf_token(principal.token))
