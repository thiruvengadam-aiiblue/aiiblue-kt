import inspect

from app.database.session import async_session, engine, get_db


def test_engine_configuration():
    """Test that the database engine is configured with the database URL."""
    from sqlalchemy.engine.url import make_url

    from app.core.config import get_settings

    settings = get_settings()
    engine_url = engine.url
    settings_url = make_url(settings.database_url)
    assert engine_url.drivername == settings_url.drivername
    assert engine_url.host == settings_url.host
    assert engine_url.port == settings_url.port
    assert engine_url.database == settings_url.database
    assert engine_url.username == settings_url.username


def test_async_session_factory_type():
    """Test that async_session is an async_sessionmaker instance."""
    from sqlalchemy.ext.asyncio import async_sessionmaker

    assert isinstance(async_session, async_sessionmaker)


def test_get_db_is_async_generator():
    """Test that get_db is an async generator function."""
    assert inspect.isasyncgenfunction(get_db)
