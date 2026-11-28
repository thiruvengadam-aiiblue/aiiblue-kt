from fastapi import APIRouter

from app.modules.auth.authentication.routes import router as auth_router
from app.modules.projects.routes import router as projects_router
from app.modules.users.routes import router as users_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth_router)
api_router.include_router(users_router)
api_router.include_router(projects_router)
