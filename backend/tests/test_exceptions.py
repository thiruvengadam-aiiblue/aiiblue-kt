from fastapi.testclient import TestClient

from app.main import app


def test_unhandled_exception_returns_safe_response():
    """Test that unhandled exceptions return a safe 500 response without internals."""
    client = TestClient(app, raise_server_exceptions=False)

    @app.get("/_test_exception")
    async def _test_exception():
        raise RuntimeError("Something unexpected")

    try:
        response = client.get("/_test_exception")
        assert response.status_code == 500
        body = response.json()
        assert "detail" in body
        assert body["detail"] == "Internal server error"
        assert "RuntimeError" not in str(body)
        assert "Something unexpected" not in str(body)
    finally:
        app.router.routes = [
            r for r in app.router.routes if getattr(r, "path", None) != "/_test_exception"
        ]
