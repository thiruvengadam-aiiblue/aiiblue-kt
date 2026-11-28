from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query, status

from app.api.openapi import protected_operation_openapi
from app.modules.auth.authentication.schemas import ErrorResponse
from app.modules.auth.authorization.constants import UserRole
from app.modules.users.constants import (
    DEFAULT_PAGE,
    DEFAULT_PAGE_SIZE,
    DEFAULT_SORT_FIELD,
    DEFAULT_SORT_ORDER,
    DUPLICATE_EMAIL_DETAIL,
    LAST_ACTIVE_ADMIN_DETAIL,
    MAX_PAGE_SIZE,
    USER_NOT_FOUND_DETAIL,
    SortOrder,
    UserSortField,
)
from app.modules.users.dependencies import ManageUsersDep, UserServiceDep
from app.modules.users.schemas import (
    UserCreateRequest,
    UserListResponse,
    UserRead,
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
    UserUpdateRequest,
)

router = APIRouter(prefix="/users", tags=["Users"])

AUTH_ERROR_RESPONSES = {
    status.HTTP_401_UNAUTHORIZED: {
        "model": ErrorResponse,
        "description": "Authentication required.",
    },
    status.HTTP_403_FORBIDDEN: {
        "model": ErrorResponse,
        "description": "Administrator permission or CSRF validation failed.",
    },
}
NOT_FOUND_RESPONSE = {
    status.HTTP_404_NOT_FOUND: {
        "model": ErrorResponse,
        "description": "User not found.",
        "content": {"application/json": {"example": {"detail": USER_NOT_FOUND_DETAIL}}},
    }
}
DUPLICATE_EMAIL_RESPONSE = {
    status.HTTP_409_CONFLICT: {
        "model": ErrorResponse,
        "description": "A user with this email already exists.",
        "content": {
            "application/json": {"example": {"detail": DUPLICATE_EMAIL_DETAIL}}
        },
    }
}
LAST_ADMIN_RESPONSE = {
    status.HTTP_409_CONFLICT: {
        "model": ErrorResponse,
        "description": "The last active administrator cannot be demoted or deactivated.",
        "content": {
            "application/json": {"example": {"detail": LAST_ACTIVE_ADMIN_DETAIL}}
        },
    }
}


@router.get(
    "",
    response_model=UserListResponse,
    summary="List users",
    description=(
        "Return a paginated user list with a total count. Supports name/email search, "
        "role and account-status filters, and stable sorting."
    ),
    responses=AUTH_ERROR_RESPONSES,
    openapi_extra=protected_operation_openapi(),
)
async def list_users(
    admin: ManageUsersDep,
    service: UserServiceDep,
    search: Annotated[str | None, Query(max_length=320)] = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
    page: Annotated[int, Query(ge=1)] = DEFAULT_PAGE,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
    sort_by: UserSortField = DEFAULT_SORT_FIELD,
    sort_order: SortOrder = DEFAULT_SORT_ORDER,
) -> UserListResponse:
    users, total = await service.list_users(
        search=search,
        role=role,
        is_active=is_active,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return UserListResponse(
        items=[UserRead.model_validate(user) for user in users],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{user_id}",
    response_model=UserRead,
    summary="Get user by ID",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(),
)
async def get_user(
    user_id: UUID,
    admin: ManageUsersDep,
    service: UserServiceDep,
) -> UserRead:
    user = await service.get_user(user_id)
    return UserRead.model_validate(user)


@router.post(
    "",
    response_model=UserRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create user",
    description=(
        "Create a user with a securely hashed password. Client-supplied role is limited "
        "to ADMIN or EMPLOYEE."
    ),
    responses={**AUTH_ERROR_RESPONSES, **DUPLICATE_EMAIL_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def create_user(
    payload: UserCreateRequest,
    admin: ManageUsersDep,
    service: UserServiceDep,
) -> UserRead:
    user = await service.create_user(payload)
    return UserRead.model_validate(user)


@router.patch(
    "/{user_id}",
    response_model=UserRead,
    summary="Update user profile",
    description=(
        "Update email and full name. Use the dedicated role and status endpoints for "
        "privilege and account-status changes."
    ),
    responses={
        **AUTH_ERROR_RESPONSES,
        **NOT_FOUND_RESPONSE,
        **DUPLICATE_EMAIL_RESPONSE,
    },
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def update_user(
    user_id: UUID,
    payload: UserUpdateRequest,
    admin: ManageUsersDep,
    service: UserServiceDep,
) -> UserRead:
    user = await service.update_user(user_id, payload)
    return UserRead.model_validate(user)


@router.patch(
    "/{user_id}/role",
    response_model=UserRead,
    summary="Change user role",
    description=(
        "Change a user between ADMIN and EMPLOYEE. All existing sessions for that user "
        "are revoked, and the last active ADMIN cannot be demoted."
    ),
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE, **LAST_ADMIN_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def change_user_role(
    user_id: UUID,
    payload: UserRoleUpdateRequest,
    admin: ManageUsersDep,
    service: UserServiceDep,
) -> UserRead:
    user = await service.change_role(user_id, payload.role)
    return UserRead.model_validate(user)


@router.patch(
    "/{user_id}/status",
    response_model=UserRead,
    summary="Activate or deactivate user",
    description=(
        "Activate a user or deactivate their account. Deactivation revokes all existing "
        "sessions, and the last active ADMIN cannot be deactivated."
    ),
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE, **LAST_ADMIN_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def change_user_status(
    user_id: UUID,
    payload: UserStatusUpdateRequest,
    admin: ManageUsersDep,
    service: UserServiceDep,
) -> UserRead:
    user = await service.set_active(user_id, payload.is_active)
    return UserRead.model_validate(user)
