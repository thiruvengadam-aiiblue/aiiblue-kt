from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.database.session import get_db
from app.modules.auth.authorization.constants import Permission
from app.modules.auth.authorization.dependencies import (
    require_permission,
    require_project_access,
)
from app.modules.projects.repository import ProjectFileRepository, ProjectRepository
from app.modules.projects.service import ProjectService
from app.modules.projects.storage import ProjectFileStorage, get_project_file_storage
from app.modules.users.models import User
from app.modules.users.repository import ProjectMembershipRepository, UserRepository

DbSession = Annotated[AsyncSession, Depends(get_db)]
ProjectFileStorageDep = Annotated[
    ProjectFileStorage, Depends(get_project_file_storage)
]


def get_project_service(
    db: DbSession,
    storage: ProjectFileStorageDep,
) -> ProjectService:
    return ProjectService(
        ProjectRepository(db),
        ProjectMembershipRepository(db),
        UserRepository(db),
        ProjectFileRepository(db),
        storage,
        get_settings().project_file_max_size_bytes,
    )


ProjectServiceDep = Annotated[ProjectService, Depends(get_project_service)]

require_manage_projects = require_permission(Permission.MANAGE_PROJECTS)
ManageProjectsDep = Annotated[User, Depends(require_manage_projects)]
ProjectAccessDep = Annotated[User, Depends(require_project_access)]
