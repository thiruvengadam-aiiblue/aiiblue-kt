from typing import Literal

UserSortField = Literal["created_at", "email", "full_name", "role", "is_active"]
SortOrder = Literal["asc", "desc"]

DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
DEFAULT_SORT_FIELD: UserSortField = "created_at"
DEFAULT_SORT_ORDER: SortOrder = "asc"

USER_NOT_FOUND_DETAIL = "User not found"
DUPLICATE_EMAIL_DETAIL = "A user with this email already exists"
LAST_ACTIVE_ADMIN_DETAIL = "Cannot deactivate or demote the last active admin"
