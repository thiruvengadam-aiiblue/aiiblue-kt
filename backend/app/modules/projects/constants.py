from enum import StrEnum
from typing import Literal


class ProjectStatus(StrEnum):
    PLANNING = "PLANNING"
    IN_DEVELOPMENT = "IN_DEVELOPMENT"
    ACTIVE = "ACTIVE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class ProjectFileCategory(StrEnum):
    DOCUMENTATION = "DOCUMENTATION"
    ARCHITECTURE = "ARCHITECTURE"
    API_DOCUMENTATION = "API_DOCUMENTATION"
    DESIGN = "DESIGN"
    MEDIA = "MEDIA"
    TECHNICAL = "TECHNICAL"
    OTHER = "OTHER"


ProjectSortField = Literal[
    "created_at",
    "name",
    "project_type",
    "start_date",
    "status",
]
SortOrder = Literal["asc", "desc"]

DEFAULT_PAGE = 1
DEFAULT_PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
DEFAULT_SORT_FIELD: ProjectSortField = "created_at"
DEFAULT_SORT_ORDER: SortOrder = "desc"

PROJECT_NOT_FOUND_DETAIL = "Project not found"
PROJECT_FILE_NOT_FOUND_DETAIL = "Project file not found"
PROJECT_MEMBER_NOT_FOUND_DETAIL = "Project member not found"
INVALID_PROJECT_DATE_RANGE_DETAIL = "End date must be on or after start date"
INVALID_PROJECT_FILE_NAME_DETAIL = "Invalid project file name"
PROJECT_FILE_TOO_LARGE_DETAIL = "File exceeds the maximum allowed size"
UNSUPPORTED_PROJECT_FILE_TYPE_DETAIL = "Unsupported file type"
TOO_MANY_PROJECT_FILES_DETAIL = "Provide between 1 and 10 files"
PROJECT_MEMBER_INVALID_DETAIL = "Only active employee users can be assigned to projects"
DUPLICATE_PROJECT_MEMBER_DETAIL = "User is already assigned to this project"

MAX_ORIGINAL_FILENAME_LENGTH = 255
MAX_PROJECT_FILE_DESCRIPTION_LENGTH = 500
MAX_FILES_PER_UPLOAD = 10

TEXT_FILE_EXTENSIONS = frozenset({".csv", ".json", ".md", ".txt"})
ALLOWED_PROJECT_FILE_TYPES: dict[str, frozenset[str]] = {
    ".csv": frozenset({"text/csv", "text/plain"}),
    ".gif": frozenset({"image/gif"}),
    ".json": frozenset({"application/json"}),
    ".jpg": frozenset({"image/jpeg"}),
    ".jpeg": frozenset({"image/jpeg"}),
    ".md": frozenset({"text/markdown", "text/plain"}),
    ".pdf": frozenset({"application/pdf"}),
    ".png": frozenset({"image/png"}),
    ".txt": frozenset({"text/plain"}),
    ".webp": frozenset({"image/webp"}),
}
