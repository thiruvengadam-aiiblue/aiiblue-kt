from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.database.session import get_db
from app.modules.auth.authorization.dependencies import require_manage_users
from app.modules.auth.sessions.repository import SessionRepository
from app.modules.users.models import User
from app.modules.users.repository import UserRepository
from app.modules.users.service import UserService

DbSession = Annotated[AsyncSession, Depends(get_db)]


def get_user_service(db: DbSession) -> UserService:
    return UserService(UserRepository(db), SessionRepository(db))


UserServiceDep = Annotated[UserService, Depends(get_user_service)]
ManageUsersDep = Annotated[User, Depends(require_manage_users)]
