from enum import StrEnum


class UserRole(StrEnum):
    ADMIN = "ADMIN"
    EMPLOYEE = "EMPLOYEE"


class Permission(StrEnum):
    MANAGE_PROJECTS = "projects:manage"
    ASSIGN_EMPLOYEES = "projects:assign"
    ACCESS_ALL_PROJECTS = "projects:read:all"
    MANAGE_DOCUMENTS = "documents:manage"
    ACCESS_GENERAL_CHAT = "chat:general:read"
    ACCESS_ALL_CHATS = "chat:read:all"
    MANAGE_USERS = "users:manage"


AUTHENTICATION_REQUIRED_DETAIL = "Authentication required"
PERMISSION_DENIED_DETAIL = "You do not have permission to perform this action"
PROJECT_ACCESS_DENIED_DETAIL = "You do not have access to this project"
CSRF_VALIDATION_FAILED_DETAIL = "CSRF token is missing or invalid"
UNSAFE_HTTP_METHODS = frozenset({"POST", "PUT", "PATCH", "DELETE"})

ROLE_PERMISSIONS: dict[UserRole, frozenset[Permission]] = {
    UserRole.ADMIN: frozenset(Permission),
    UserRole.EMPLOYEE: frozenset({Permission.ACCESS_GENERAL_CHAT}),
}
