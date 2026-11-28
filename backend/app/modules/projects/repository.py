from typing import Any
from uuid import UUID

from sqlalchemy import ColumnElement, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.projects.constants import (
    ProjectFileCategory,
    ProjectSortField,
    ProjectStatus,
    SortOrder,
)
from app.modules.projects.models import Project, ProjectFile
from app.modules.users.models import ProjectMembership

SORT_COLUMNS: dict[ProjectSortField, ColumnElement[Any]] = {
    "created_at": Project.created_at,
    "name": Project.name,
    "project_type": Project.project_type,
    "start_date": Project.start_date,
    "status": Project.status,
}

SEARCH_ESCAPE = "\\"


def _search_pattern(value: str) -> str:
    escaped = value.strip().replace(SEARCH_ESCAPE, SEARCH_ESCAPE * 2)
    escaped = escaped.replace("%", f"{SEARCH_ESCAPE}%").replace(
        "_", f"{SEARCH_ESCAPE}_"
    )
    return f"%{escaped}%"


class ProjectRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, project_id: UUID) -> Project | None:
        result = await self._session.execute(
            select(Project).where(Project.id == project_id)
        )
        return result.scalar_one_or_none()

    async def list_projects(
        self,
        *,
        member_user_id: UUID | None = None,
        search: str | None = None,
        status: ProjectStatus | None = None,
        project_type: str | None = None,
        page: int,
        page_size: int,
        sort_by: ProjectSortField,
        sort_order: SortOrder,
    ) -> tuple[list[Project], int]:
        conditions: list[ColumnElement[bool]] = []

        if member_user_id is not None:
            conditions.append(
                Project.id.in_(
                    select(ProjectMembership.project_id).where(
                        ProjectMembership.user_id == member_user_id
                    )
                )
            )
        if search and search.strip():
            pattern = _search_pattern(search)
            conditions.append(
                or_(
                    Project.name.ilike(pattern, escape=SEARCH_ESCAPE),
                    Project.short_description.ilike(pattern, escape=SEARCH_ESCAPE),
                    Project.project_type.ilike(pattern, escape=SEARCH_ESCAPE),
                )
            )
        if status is not None:
            conditions.append(Project.status == status)
        if project_type is not None:
            conditions.append(Project.project_type.ilike(project_type.strip()))

        total = await self._session.scalar(
            select(func.count()).select_from(Project).where(*conditions)
        )

        sort_column = SORT_COLUMNS[sort_by]
        primary_ordering = (
            sort_column.asc() if sort_order == "asc" else sort_column.desc()
        )
        id_ordering = Project.id.asc() if sort_order == "asc" else Project.id.desc()
        result = await self._session.execute(
            select(Project)
            .where(*conditions)
            .order_by(primary_ordering, id_ordering)
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(result.scalars().all()), int(total or 0)

    async def add(self, project: Project) -> Project:
        self._session.add(project)
        await self._session.commit()
        await self._session.refresh(project)
        return project

    async def rollback(self) -> None:
        await self._session.rollback()


class ProjectFileRepository:
    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def get_by_id(self, file_id: UUID) -> ProjectFile | None:
        result = await self._session.execute(
            select(ProjectFile).where(ProjectFile.id == file_id)
        )
        return result.scalar_one_or_none()

    async def list_for_project(
        self,
        project_id: UUID,
        *,
        category: ProjectFileCategory | None,
        page: int,
        page_size: int,
    ) -> tuple[list[ProjectFile], int]:
        conditions: list[ColumnElement[bool]] = [
            ProjectFile.project_id == project_id
        ]
        if category is not None:
            conditions.append(ProjectFile.category == category)

        total = await self._session.scalar(
            select(func.count()).select_from(ProjectFile).where(*conditions)
        )
        result = await self._session.execute(
            select(ProjectFile)
            .where(*conditions)
            .order_by(ProjectFile.created_at.desc(), ProjectFile.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        return list(result.scalars().all()), int(total or 0)

    async def add_many(self, files: list[ProjectFile]) -> list[ProjectFile]:
        self._session.add_all(files)
        await self._session.commit()
        for file in files:
            await self._session.refresh(file)
        return files

    async def delete(self, file: ProjectFile) -> None:
        await self._session.delete(file)
        await self._session.commit()

    async def rollback(self) -> None:
        await self._session.rollback()
