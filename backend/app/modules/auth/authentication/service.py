from dataclasses import dataclass
from datetime import datetime

from fastapi import HTTPException, status

from app.modules.auth.authentication.constants import INVALID_CREDENTIALS_DETAIL
from app.modules.auth.sessions.password import DUMMY_PASSWORD_HASH, verify_password
from app.modules.auth.sessions.service import SessionService
from app.modules.users.models import User
from app.modules.users.repository import UserRepository


@dataclass(frozen=True, slots=True)
class LoginResult:
    user: User
    token: str
    csrf_token: str
    expires_at: datetime


class AuthService:
    def __init__(self, users: UserRepository, sessions: SessionService) -> None:
        self._users = users
        self._sessions = sessions

    async def login(self, email: str, password: str) -> LoginResult:
        user = await self._users.get_by_email(email)
        password_hash = user.password_hash if user else DUMMY_PASSWORD_HASH
        verified = verify_password(password, password_hash)
        if user is None or not user.is_active or not verified:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=INVALID_CREDENTIALS_DETAIL,
                headers={"WWW-Authenticate": "Bearer"},
            )
        created = await self._sessions.create(user.id)
        return LoginResult(
            user=user,
            token=created.token,
            csrf_token=created.csrf_token,
            expires_at=created.expires_at,
        )

    async def logout(self, token: str) -> None:
        await self._sessions.logout(token)
