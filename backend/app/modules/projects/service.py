import logging
from datetime import date
from uuid import UUID

from fastapi import HTTPException, UploadFile, status
from sqlalchemy.exc import IntegrityError

from app.modules.auth.authorization.constants import Permission, UserRole
from app.modules.auth.authorization.permissions import has_permission
from app.modules.projects.constants import (
    DUPLICATE_PROJECT_MEMBER_DETAIL,
    INVALID_PROJECT_DATE_RANGE_DETAIL,
    MAX_FILES_PER_UPLOAD,
    PROJECT_FILE_NOT_FOUND_DETAIL,
    PROJECT_MEMBER_INVALID_DETAIL,
    PROJECT_MEMBER_NOT_FOUND_DETAIL,
    PROJECT_NOT_FOUND_DETAIL,
    TOO_MANY_PROJECT_FILES_DETAIL,
    ProjectFileCategory,
    ProjectSortField,
    ProjectStatus,
    SortOrder,
)
from app.modules.projects.file_validation import validate_project_file
from app.modules.projects.models import Project, ProjectFile
from app.modules.projects.repository import ProjectFileRepository, ProjectRepository
from app.modules.projects.schemas import ProjectCreateRequest, ProjectUpdateRequest
from app.modules.projects.storage import ProjectFileStorage
from app.modules.users.models import ProjectMembership, User
from app.modules.users.repository import ProjectMembershipRepository, UserRepository

logger = logging.getLogger("app")


def _project_not_found_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=PROJECT_NOT_FOUND_DETAIL,
    )


def _project_file_not_found_error() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=PROJECT_FILE_NOT_FOUND_DETAIL,
    )


class ProjectService:
    def __init__(
        self,
        projects: ProjectRepository,
        memberships: ProjectMembershipRepository,
        users: UserRepository,
        files: ProjectFileRepository,
        storage: ProjectFileStorage,
        max_upload_bytes: int,
    ) -> None:
        self._projects = projects
        self._memberships = memberships
        self._users = users
        self._files = files
        self._storage = storage
        self._max_upload_bytes = max_upload_bytes

    async def list_projects(
        self,
        user: User,
        *,
        search: str | None,
        status_filter: ProjectStatus | None,
        project_type: str | None,
        page: int,
        page_size: int,
        sort_by: ProjectSortField,
        sort_order: SortOrder,
    ) -> tuple[list[Project], int]:
        member_user_id = (
            None if has_permission(user, Permission.ACCESS_ALL_PROJECTS) else user.id
        )
        return await self._projects.list_projects(
            member_user_id=member_user_id,
            search=search,
            status=status_filter,
            project_type=project_type,
            page=page,
            page_size=page_size,
            sort_by=sort_by,
            sort_order=sort_order,
        )

    async def get_project(self, project_id: UUID) -> Project:
        return await self._get_project_or_404(project_id)

    async def get_project_details(
        self, project_id: UUID
    ) -> tuple[Project, list[ProjectMembership]]:
        project = await self._get_project_or_404(project_id)
        members = await self._memberships.list_for_project(project_id)
        return project, members

    async def create_project(self, data: ProjectCreateRequest) -> Project:
        project = Project(**data.model_dump())
        return await self._projects.add(project)

    async def update_project(
        self, project_id: UUID, data: ProjectUpdateRequest
    ) -> Project:
        project = await self._get_project_or_404(project_id)
        updates = data.model_dump(exclude_unset=True)

        start_date: date | None = updates.get("start_date", project.start_date)
        end_date: date | None = updates.get("end_date", project.end_date)
        if start_date is None or (
            end_date is not None and end_date < start_date
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=INVALID_PROJECT_DATE_RANGE_DETAIL,
            )

        for field, value in updates.items():
            setattr(project, field, value)
        return await self._projects.add(project)

    async def archive_project(self, project_id: UUID) -> Project:
        project = await self._get_project_or_404(project_id)
        project.status = ProjectStatus.ARCHIVED
        return await self._projects.add(project)

    async def list_members(
        self, project_id: UUID
    ) -> tuple[Project, list[ProjectMembership]]:
        project = await self._get_project_or_404(project_id)
        members = await self._memberships.list_for_project(project_id)
        return project, members

    async def add_members(
        self, project_id: UUID, user_ids: list[UUID]
    ) -> list[ProjectMembership]:
        await self._get_project_or_404(project_id)

        users: list[User] = []
        for user_id in user_ids:
            user = await self._users.get_by_id(user_id)
            if (
                user is None
                or user.role != UserRole.EMPLOYEE
                or not user.is_active
            ):
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=PROJECT_MEMBER_INVALID_DETAIL,
                )
            users.append(user)

        existing_ids = {
            membership.user_id
            for membership in await self._memberships.list_for_project(project_id)
        }
        new_memberships = [
            ProjectMembership(user_id=user.id, project_id=project_id)
            for user in users
            if user.id not in existing_ids
        ]
        if not new_memberships:
            return await self._memberships.list_for_project(project_id)

        try:
            await self._memberships.add_many(new_memberships)
        except IntegrityError as exc:
            await self._memberships.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=DUPLICATE_PROJECT_MEMBER_DETAIL,
            ) from exc
        return await self._memberships.list_for_project(project_id)

    async def remove_member(self, project_id: UUID, user_id: UUID) -> None:
        await self._get_project_or_404(project_id)
        membership = await self._memberships.get(user_id, project_id)
        if membership is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=PROJECT_MEMBER_NOT_FOUND_DETAIL,
            )
        await self._memberships.delete(membership)

    async def upload_files(
        self,
        project_id: UUID,
        uploads: list[UploadFile],
        category: ProjectFileCategory,
        description: str | None,
        uploaded_by: UUID,
    ) -> list[ProjectFile]:
        await self._get_project_or_404(project_id)
        if not uploads or len(uploads) > MAX_FILES_PER_UPLOAD:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=TOO_MANY_PROJECT_FILES_DETAIL,
            )

        saved_keys: list[str] = []
        files: list[ProjectFile] = []
        try:
            for upload in uploads:
                content = await upload.read(self._max_upload_bytes + 1)
                extension, mime_type = validate_project_file(
                    upload.filename,
                    upload.content_type,
                    content,
                    self._max_upload_bytes,
                )
                storage_key = self._storage.save(project_id, extension, content)
                saved_keys.append(storage_key)
                files.append(
                    ProjectFile(
                        project_id=project_id,
                        original_filename=upload.filename or "file",
                        storage_key=storage_key,
                        mime_type=mime_type,
                        file_size=len(content),
                        category=category,
                        description=description,
                        uploaded_by=uploaded_by,
                    )
                )
            await self._files.add_many(files)
        except Exception:
            await self._files.rollback()
            for storage_key in saved_keys:
                self._storage.delete(storage_key)
            raise
        return files

    async def list_files(
        self,
        project_id: UUID,
        *,
        category: ProjectFileCategory | None,
        page: int,
        page_size: int,
    ) -> tuple[list[ProjectFile], int]:
        await self._get_project_or_404(project_id)
        return await self._files.list_for_project(
            project_id,
            category=category,
            page=page,
            page_size=page_size,
        )

    async def get_file(self, project_id: UUID, file_id: UUID) -> ProjectFile:
        await self._get_project_or_404(project_id)
        return await self._get_project_file_or_404(project_id, file_id)

    async def read_file(self, project_id: UUID, file_id: UUID) -> tuple[ProjectFile, bytes]:
        file = await self.get_file(project_id, file_id)
        try:
            return file, self._storage.read(file.storage_key)
        except (FileNotFoundError, ValueError) as exc:
            logger.warning("Stored project file is missing: %s", file.id)
            raise _project_file_not_found_error() from exc

    async def delete_file(self, project_id: UUID, file_id: UUID) -> None:
        file = await self.get_file(project_id, file_id)
        await self._files.delete(file)
        try:
            self._storage.delete(file.storage_key)
        except (OSError, ValueError):
            logger.warning("Could not remove stored project file: %s", file.id)

    async def _get_project_or_404(self, project_id: UUID) -> Project:
        project = await self._projects.get_by_id(project_id)
        if project is None:
            raise _project_not_found_error()
        return project

    async def _get_project_file_or_404(
        self, project_id: UUID, file_id: UUID
    ) -> ProjectFile:
        file = await self._files.get_by_id(file_id)
        if file is None or file.project_id != project_id:
            raise _project_file_not_found_error()
        return file
