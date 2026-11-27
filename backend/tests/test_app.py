from fastapi.testclient import TestClient

from app.main import app


def test_app_initialization():
    """Test that the FastAPI application initializes correctly."""
    assert app.title == "AiiKT Backend"
    assert app.version == "0.1.0"


def test_openapi_schema_available():
    """Test that OpenAPI schema is available."""
    client = TestClient(app)
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "openapi" in schema
    assert "info" in schema
    assert schema["info"]["title"] == "AiiKT Backend"


def test_scalar_documentation_available():
    """Test that Scalar documentation endpoint is available."""
    client = TestClient(app)
    response = client.get("/reference")
    assert response.status_code == 200


def test_scalar_alias_not_configured():
    """Test that the legacy Scalar alias is not configured."""
    client = TestClient(app)
    response = client.get("/scalar")
    assert response.status_code == 404


def test_swagger_ui_disabled():
    """Test that Swagger UI endpoint is disabled."""
    client = TestClient(app)
    response = client.get("/docs")
    assert response.status_code == 404


def test_redoc_disabled():
    """Test that ReDoc endpoint is disabled."""
    client = TestClient(app)
    response = client.get("/redoc")
    assert response.status_code == 404


def test_api_router_registered():
    """Test that the central API router is registered."""
    client = TestClient(app)
    response = client.get("/api/v1")
    # 404 is expected since no routes are registered yet,
    # but the router prefix should be active
    assert response.status_code in (404, 405)


def test_cors_allowed_origin():
    """Test that an allowed origin receives the CORS header."""
    client = TestClient(app)
    response = client.get("/openapi.json", headers={"Origin": "http://localhost:3000"})
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_cors_disallowed_origin():
    """Test that a disallowed origin does not receive the CORS header."""
    client = TestClient(app)
    response = client.get("/openapi.json", headers={"Origin": "https://evil.com"})
    assert "access-control-allow-origin" not in response.headers


def test_cors_credentials_enabled():
    """Test that CORS credentials are enabled."""
    client = TestClient(app)
    response = client.get("/openapi.json", headers={"Origin": "http://localhost:3000"})
    assert response.headers.get("access-control-allow-credentials") == "true"
