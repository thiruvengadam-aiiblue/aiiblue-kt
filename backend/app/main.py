
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from scalar_fastapi import add_scalar_reference

from app.api.openapi import configure_openapi
from app.api.router import api_router
from app.core.config import get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import configure_logging
from app.database.session import engine

settings = get_settings()


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    yield
    await engine.dispose()


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    debug=settings.debug,
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
    openapi_url="/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=[
        "Accept",
        "Authorization",
        "Content-Type",
        settings.csrf_header_name,
    ],
)

register_exception_handlers(app)
configure_openapi(app)

app.include_router(api_router)

add_scalar_reference(
    app,
    route="/reference",
    title=f"{settings.app_name} API Reference",
    expand_all_responses=True,
    # Authentication persistence is for local API testing only. The HttpOnly
    # session cookie stays managed by the browser and is never persisted here.
    persist_auth=settings.environment == "development",
)


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "AiiKT API is running",
        "status": "healthy",
        "version": settings.app_version,
        "docs": "/reference",
    }


@app.get("/health", tags=["Health"])
async def health():
    return {
        "status": "healthy",
    }
