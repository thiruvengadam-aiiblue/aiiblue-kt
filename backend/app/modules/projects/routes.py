from typing import Annotated
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, File, Form, Query, Response, UploadFile, status

from app.api.openapi import protected_operation_openapi
from app.modules.auth.authentication.schemas import ErrorResponse
from app.modules.auth.authorization.dependencies import CurrentUser
from app.modules.projects.constants import (
    DEFAULT_PAGE,
    DEFAULT_PAGE_SIZE,
    DEFAULT_SORT_FIELD,
    DEFAULT_SORT_ORDER,
    DUPLICATE_PROJECT_MEMBER_DETAIL,
    INVALID_PROJECT_DATE_RANGE_DETAIL,
    INVALID_PROJECT_FILE_NAME_DETAIL,
    MAX_PAGE_SIZE,
    MAX_PROJECT_FILE_DESCRIPTION_LENGTH,
    PROJECT_FILE_NOT_FOUND_DETAIL,
    PROJECT_FILE_TOO_LARGE_DETAIL,
    PROJECT_NOT_FOUND_DETAIL,
    TOO_MANY_PROJECT_FILES_DETAIL,
    UNSUPPORTED_PROJECT_FILE_TYPE_DETAIL,
    ProjectFileCategory,
    ProjectSortField,
    ProjectStatus,
    SortOrder,
)
from app.modules.projects.dependencies import (
    ManageProjectsDep,
    ProjectAccessDep,
    ProjectServiceDep,
)
from app.modules.projects.schemas import (
    ProjectCreateRequest,
    ProjectDetailResponse,
    ProjectFileListResponse,
    ProjectFileRead,
    ProjectFileUploadResponse,
    ProjectListResponse,
    ProjectMemberIdsRequest,
    ProjectMemberRead,
    ProjectRead,
    ProjectUpdateRequest,
)
from app.modules.users.models import ProjectMembership

router = APIRouter(prefix="/projects", tags=["Projects"])

AUTH_ERROR_RESPONSES = {
    status.HTTP_401_UNAUTHORIZED: {
        "model": ErrorResponse,
        "description": "Authentication required.",
    },
    status.HTTP_403_FORBIDDEN: {
        "model": ErrorResponse,
        "description": "Permission, CSRF, or project access validation failed.",
    },
}

NOT_FOUND_RESPONSE = {
    status.HTTP_404_NOT_FOUND: {
        "model": ErrorResponse,
        "description": "Project, member, or file not found.",
        "content": {
            "application/json": {"example": {"detail": PROJECT_NOT_FOUND_DETAIL}}
        },
    }
}

BAD_REQUEST_RESPONSE = {
    status.HTTP_400_BAD_REQUEST: {
        "model": ErrorResponse,
        "description": "Invalid input.",
        "content": {
            "application/json": {
                "example": {"detail": INVALID_PROJECT_DATE_RANGE_DETAIL}
            }
        },
    }
}

CONFLICT_RESPONSE = {
    status.HTTP_409_CONFLICT: {
        "model": ErrorResponse,
        "description": "The user is already assigned to the project.",
        "content": {
            "application/json": {
                "example": {"detail": DUPLICATE_PROJECT_MEMBER_DETAIL}
            }
        },
    }
}

FILE_ERROR_RESPONSES = {
    status.HTTP_400_BAD_REQUEST: {
        "model": ErrorResponse,
        "description": "Invalid filename or file count.",
        "content": {
            "application/json": {
                "examples": {
                    "filename": {
                        "value": {"detail": INVALID_PROJECT_FILE_NAME_DETAIL}
                    },
                    "count": {"value": {"detail": TOO_MANY_PROJECT_FILES_DETAIL}},
                }
            }
        },
    },
    status.HTTP_413_CONTENT_TOO_LARGE: {
        "model": ErrorResponse,
        "description": "A file exceeds the configured maximum size.",
        "content": {
            "application/json": {
                "example": {"detail": PROJECT_FILE_TOO_LARGE_DETAIL}
            }
        },
    },
    status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: {
        "model": ErrorResponse,
        "description": "Extension, declared MIME type, or content is unsupported.",
        "content": {
            "application/json": {
                "example": {"detail": UNSUPPORTED_PROJECT_FILE_TYPE_DETAIL}
            }
        },
    },
}

UploadedFiles = Annotated[list[UploadFile], File()]
FileCategoryForm = Annotated[ProjectFileCategory, Form()]
FileDescriptionForm = Annotated[
    str | None,
    Form(max_length=MAX_PROJECT_FILE_DESCRIPTION_LENGTH),
]


def member_read(membership: ProjectMembership) -> ProjectMemberRead:
    return ProjectMemberRead(
        id=membership.id,
        user_id=membership.user_id,
        email=membership.user.email,
        full_name=membership.user.full_name,
        role=membership.user.role,
        assigned_at=membership.assigned_at,
    )


@router.get(
    "",
    response_model=ProjectListResponse,
    summary="List projects",
    description=(
        "Return a paginated project list with a total count. Administrators see all "
        "projects; employees see only projects they are assigned to."
    ),
    responses=AUTH_ERROR_RESPONSES,
    openapi_extra=protected_operation_openapi(),
)
async def list_projects(
    user: CurrentUser,
    service: ProjectServiceDep,
    search: Annotated[str | None, Query(max_length=320)] = None,
    status_filter: Annotated[ProjectStatus | None, Query(alias="status")] = None,
    project_type: Annotated[str | None, Query(max_length=64)] = None,
    page: Annotated[int, Query(ge=1)] = DEFAULT_PAGE,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
    sort_by: ProjectSortField = DEFAULT_SORT_FIELD,
    sort_order: SortOrder = DEFAULT_SORT_ORDER,
) -> ProjectListResponse:
    projects, total = await service.list_projects(
        user,
        search=search,
        status_filter=status_filter,
        project_type=project_type,
        page=page,
        page_size=page_size,
        sort_by=sort_by,
        sort_order=sort_order,
    )
    return ProjectListResponse(
        items=[ProjectRead.model_validate(project) for project in projects],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.post(
    "",
    response_model=ProjectRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create project",
    description=(
        "Create a project with basic, technical, and scheduling details. "
        "`project_type` is a validated extensible string rather than a closed enum."
    ),
    responses={**AUTH_ERROR_RESPONSES, **BAD_REQUEST_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def create_project(
    payload: ProjectCreateRequest,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> ProjectRead:
    del admin
    project = await service.create_project(payload)
    return ProjectRead.model_validate(project)


@router.get(
    "/{project_id}",
    response_model=ProjectDetailResponse,
    summary="Get project details",
    description=(
        "Return full project details including assigned members. Administrators may "
        "read any project; employees may read only assigned projects."
    ),
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(),
)
async def get_project(
    project_id: UUID,
    user: ProjectAccessDep,
    service: ProjectServiceDep,
) -> ProjectDetailResponse:
    del user
    project, members = await service.get_project_details(project_id)
    return ProjectDetailResponse(
        **ProjectRead.model_validate(project).model_dump(),
        members=[member_read(membership) for membership in members],
    )


@router.patch(
    "/{project_id}",
    response_model=ProjectRead,
    summary="Update project",
    description=(
        "Update one or more project fields. Use `PATCH /projects/{project_id}/archive` "
        "for archival."
    ),
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE, **BAD_REQUEST_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdateRequest,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> ProjectRead:
    del admin
    project = await service.update_project(project_id, payload)
    return ProjectRead.model_validate(project)


@router.patch(
    "/{project_id}/archive",
    response_model=ProjectRead,
    summary="Archive project",
    description="Set the project status to ARCHIVED.",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def archive_project(
    project_id: UUID,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> ProjectRead:
    del admin
    project = await service.archive_project(project_id)
    return ProjectRead.model_validate(project)


@router.get(
    "/{project_id}/members",
    response_model=list[ProjectMemberRead],
    summary="List project members",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(),
)
async def list_project_members(
    project_id: UUID,
    user: ProjectAccessDep,
    service: ProjectServiceDep,
) -> list[ProjectMemberRead]:
    del user
    _, members = await service.list_members(project_id)
    return [member_read(membership) for membership in members]


@router.post(
    "/{project_id}/members",
    response_model=list[ProjectMemberRead],
    status_code=status.HTTP_201_CREATED,
    summary="Assign employees to project",
    description=(
        "Assign one or more active EMPLOYEE users. Existing assignments are ignored. "
        "Administrators already have access to all projects and cannot be members."
    ),
    responses={
        **AUTH_ERROR_RESPONSES,
        **NOT_FOUND_RESPONSE,
        **BAD_REQUEST_RESPONSE,
        **CONFLICT_RESPONSE,
    },
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def add_project_members(
    project_id: UUID,
    payload: ProjectMemberIdsRequest,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> list[ProjectMemberRead]:
    del admin
    members = await service.add_members(project_id, payload.user_ids)
    return [member_read(membership) for membership in members]


@router.delete(
    "/{project_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    summary="Remove employee from project",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def remove_project_member(
    project_id: UUID,
    user_id: UUID,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> Response:
    del admin
    await service.remove_member(project_id, user_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{project_id}/files",
    response_model=ProjectFileUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload project files",
    description=(
        "Upload one to ten files as `multipart/form-data`. Send one `files` part per "
        "file, a `category` form field, and an optional `description` form field. "
        "Allowed file types: .csv, .gif, .json, .jpg, .jpeg, .md, .pdf, .png, .txt, "
        ".webp. File content is inspected server-side; client MIME types alone are "
        "not trusted. Storage paths are never returned."
    ),
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE, **FILE_ERROR_RESPONSES},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def upload_project_files(
    project_id: UUID,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
    files: UploadedFiles,
    category: FileCategoryForm,
    description: FileDescriptionForm = None,
) -> ProjectFileUploadResponse:
    uploaded = await service.upload_files(
        project_id,
        files,
        category,
        description,
        admin.id,
    )
    return ProjectFileUploadResponse(
        items=[ProjectFileRead.model_validate(file) for file in uploaded]
    )


@router.get(
    "/{project_id}/files",
    response_model=ProjectFileListResponse,
    summary="List project files",
    description="Return paginated file metadata without exposing storage paths.",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(),
)
async def list_project_files(
    project_id: UUID,
    user: ProjectAccessDep,
    service: ProjectServiceDep,
    category: ProjectFileCategory | None = None,
    page: Annotated[int, Query(ge=1)] = DEFAULT_PAGE,
    page_size: Annotated[int, Query(ge=1, le=MAX_PAGE_SIZE)] = DEFAULT_PAGE_SIZE,
) -> ProjectFileListResponse:
    del user
    files, total = await service.list_files(
        project_id,
        category=category,
        page=page,
        page_size=page_size,
    )
    return ProjectFileListResponse(
        items=[ProjectFileRead.model_validate(file) for file in files],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/{project_id}/files/{file_id}",
    response_model=ProjectFileRead,
    summary="Get project file metadata",
    responses={
        **AUTH_ERROR_RESPONSES,
        "404": {
            "model": ErrorResponse,
            "description": "Project or file not found.",
            "content": {
                "application/json": {
                    "example": {"detail": PROJECT_FILE_NOT_FOUND_DETAIL}
                }
            },
        },
    },
    openapi_extra=protected_operation_openapi(),
)
async def get_project_file(
    project_id: UUID,
    file_id: UUID,
    user: ProjectAccessDep,
    service: ProjectServiceDep,
) -> ProjectFileRead:
    del user
    file = await service.get_file(project_id, file_id)
    return ProjectFileRead.model_validate(file)


@router.get(
    "/{project_id}/files/{file_id}/download",
    response_class=Response,
    summary="Download or view project file",
    description=(
        "Return the stored bytes with original filename. Use `download=true` for an "
        "attachment response; the default is inline viewing."
    ),
    responses={
        **AUTH_ERROR_RESPONSES,
        "404": {
            "model": ErrorResponse,
            "description": "Project or file not found.",
            "content": {
                "application/json": {
                    "example": {"detail": PROJECT_FILE_NOT_FOUND_DETAIL}
                }
            },
        },
        "200": {
            "description": "File contents.",
            "content": {
                "application/octet-stream": {
                    "schema": {"type": "string", "format": "binary"}
                }
            },
        },
    },
    openapi_extra=protected_operation_openapi(),
)
async def download_project_file(
    project_id: UUID,
    file_id: UUID,
    user: ProjectAccessDep,
    service: ProjectServiceDep,
    download: Annotated[bool, Query()] = False,
) -> Response:
    del user
    file, content = await service.read_file(project_id, file_id)
    encoded_name = quote(file.original_filename)
    disposition_type = "attachment" if download else "inline"
    return Response(
        content=content,
        media_type=file.mime_type,
        headers={
            "Content-Disposition": (
                f"{disposition_type}; filename=\"{encoded_name}\"; "
                f"filename*=UTF-8''{encoded_name}"
            )
        },
    )


@router.delete(
    "/{project_id}/files/{file_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    summary="Delete project file",
    description="Delete file metadata and its stored contents.",
    responses={**AUTH_ERROR_RESPONSES, **NOT_FOUND_RESPONSE},
    openapi_extra=protected_operation_openapi(csrf=True),
)
async def delete_project_file(
    project_id: UUID,
    file_id: UUID,
    admin: ManageProjectsDep,
    service: ProjectServiceDep,
) -> Response:
    del admin
    await service.delete_file(project_id, file_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
