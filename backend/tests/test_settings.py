import pytest

from app.core.config import Settings, get_settings


def test_settings_defaults():
    """Test that Settings has expected defaults."""
    settings = Settings(
        database_url="postgresql+asyncpg://user:pass@localhost:5432/test"
    )
    assert settings.app_name == "AiiKT Backend"
    assert settings.app_version == "0.1.0"
    assert settings.environment == "development"
    assert settings.debug is False
    assert settings.log_level == "INFO"
    assert settings.database_pool_size == 5
    assert settings.database_max_overflow == 10
    assert settings.database_pool_timeout == 30


def test_settings_custom_values():
    """Test that Settings accepts custom values."""
    settings = Settings(
        app_name="Custom Backend",
        environment="production",
        debug=True,
        database_url="postgresql+asyncpg://user:pass@localhost:5432/custom",
        log_level="DEBUG",
    )
    assert settings.app_name == "Custom Backend"
    assert settings.environment == "production"
    assert settings.debug is True
    assert settings.log_level == "DEBUG"


def test_get_settings_cached():
    """Test that get_settings returns cached instance."""
    settings1 = get_settings()
    settings2 = get_settings()
    assert settings1 is settings2


def test_settings_missing_database_url(monkeypatch):
    """Test that Settings requires database_url when not in environment."""
    monkeypatch.delenv("DATABASE_URL", raising=False)
    get_settings.cache_clear()
    try:
        import pydantic_core

        with pytest.raises(pydantic_core.ValidationError):
            Settings(_env_file=None)
    finally:
        get_settings.cache_clear()


def test_settings_env_file():
    """Test that model_config points to .env file."""
    settings = Settings(
        database_url="postgresql+asyncpg://user:pass@localhost:5432/test"
    )
    assert settings.model_config["env_file"] == ".env"
    assert settings.model_config["env_file_encoding"] == "utf-8"


def test_cors_origins_default():
    """Test that cors_origins has a sensible default for local development."""
    settings = Settings(
        database_url="postgresql+asyncpg://user:pass@localhost:5432/test"
    )
    assert "http://localhost:3000" in settings.cors_origins_list


def test_cors_origins_parsing(monkeypatch):
    """Test that CORS_ORIGINS env var is parsed into a list of origins."""
    monkeypatch.setenv(
        "CORS_ORIGINS",
        "http://localhost:3000,https://staging.vercel.app,https://app.vercel.app",
    )
    get_settings.cache_clear()
    try:
        settings = Settings()
        assert "http://localhost:3000" in settings.cors_origins_list
        assert "https://staging.vercel.app" in settings.cors_origins_list
        assert "https://app.vercel.app" in settings.cors_origins_list
        assert len(settings.cors_origins_list) == 3
    finally:
        get_settings.cache_clear()


def test_cors_origins_single_origin(monkeypatch):
    """Test that a single origin without commas works correctly."""
    monkeypatch.setenv("CORS_ORIGINS", "https://my-app.vercel.app")
    get_settings.cache_clear()
    try:
        settings = Settings()
        assert settings.cors_origins_list == ["https://my-app.vercel.app"]
    finally:
        get_settings.cache_clear()
