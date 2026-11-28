from datetime import date, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi import status
from httpx import AsyncClient

from app.core.config import get_settings
from app.main import app
from app.modules.auth.authorization.constants import UserRole
from app.modules.projects.constants import (
    MAX_FILES_PER_UPLOAD,
    ProjectFileCategory,
    ProjectStatus,
)
from app.modules.projects.dependencies import get_project_file_storage
from app.modules.projects.storage import LocalProjectFileStorage
from tests.conftest import ApiTestContext, create_membership, create_user, login


async def bearer_headers(client: AsyncClient, email: str) -> dict[str, str]:
    response = await login(client, email, "StrongPass123")
    assert response.status_code == status.HTTP_200_OK
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


async def seed_users(
    test_context: ApiTestContext,
) -> tuple[dict[str, str], dict[str, str], object, object]:
    admin = await create_user(
        test_context.session_factory,
        "admin@example.com",
        role=UserRole.ADMIN,
        full_name="Admin User",
    )
    employee = await create_user(
        test_context.session_factory,
        "employee@example.com",
        role=UserRole.EMPLOYEE,
        full_name="Ada Lovelace",
    )
    admin_headers = await bearer_headers(test_context.client, "admin@example.com")
    employee_headers = await bearer_headers(test_context.client, "employee@example.com")
    return admin_headers, employee_headers, admin, employee


def project_payload(**overrides: object) -> dict[str, object]:
    payload: dict[str, object] = {
        "name": "Atlas Platform",
        "short_description": "Internal knowledge platform",
        "detailed_description": "A full-stack platform for project documentation.",
        "project_type": "WEB_APPLICATION",
        "status": "PLANNING",
        "start_date": "2026-01-01",
        "end_date": "2026-12-31",
        "frontend_technologies": ["React", "TypeScript"],
        "backend_technologies": ["FastAPI"],
        "database": "PostgreSQL",
        "orm": "SQLAlchemy",
        "infrastructure": "Docker Compose",
        "architecture_description": "Modular monolith with a REST API.",
        "api_type": "REST",
        "authentication_method": "Session cookies and CSRF",
        "additional_technical_notes": "No external integrations.",
    }
    payload.update(overrides)
    return payload


async def create_project(
    test_context: ApiTestContext,
    headers: dict[str, str],
    **overrides: object,
) -> dict[str, object]:
    response = await test_context.client.post(
        "/api/v1/projects", headers=headers, json=project_payload(**overrides)
    )
    assert response.status_code == status.HTTP_201_CREATED
    return response.json()


@pytest.fixture
def project_storage(test_context: ApiTestContext, tmp_path) -> LocalProjectFileStorage:
    storage = LocalProjectFileStorage(tmp_path)
    test_context.app.dependency_overrides[get_project_file_storage] = lambda: storage
    return storage


@pytest.mark.asyncio
async def test_admin_can_create_list_get_update_and_archive_project(
    test_context: ApiTestContext,
) -> None:
    admin_headers, _, _, _ = await seed_users(test_context)

    created = await create_project(test_context, admin_headers)
    assert created["name"] == "Atlas Platform"
    assert created["status"] == "PLANNING"
    assert created["frontend_technologies"] == ["React", "TypeScript"]
    assert created["start_date"] == "2026-01-01"
    assert created["end_date"] == "2026-12-31"

    list_response = await test_context.client.get(
        "/api/v1/projects", headers=admin_headers
    )
    assert list_response.status_code == status.HTTP_200_OK
    body = list_response.json()
    assert body["total"] == 1
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert body["items"][0]["id"] == created["id"]

    detail_response = await test_context.client.get(
        f"/api/v1/projects/{created['id']}", headers=admin_headers
    )
    assert detail_response.status_code == status.HTTP_200_OK
    assert detail_response.json()["members"] == []

    update_response = await test_context.client.patch(
        f"/api/v1/projects/{created['id']}",
        headers=admin_headers,
        json={
            "name": "Atlas Platform v2",
            "status": "IN_DEVELOPMENT",
            "backend_technologies": ["FastAPI", "SQLAlchemy"],
        },
    )
    assert update_response.status_code == status.HTTP_200_OK
    assert update_response.json()["name"] == "Atlas Platform v2"
    assert update_response.json()["status"] == "IN_DEVELOPMENT"
    assert update_response.json()["backend_technologies"] == ["FastAPI", "SQLAlchemy"]

    archive_response = await test_context.client.patch(
        f"/api/v1/projects/{created['id']}/archive", headers=admin_headers
    )
    assert archive_response.status_code == status.HTTP_200_OK
    assert archive_response.json()["status"] == "ARCHIVED"

    missing_response = await test_context.client.get(
        f"/api/v1/projects/{uuid4()}", headers=admin_headers
    )
    assert missing_response.status_code == status.HTTP_404_NOT_FOUND
    assert missing_response.json()["detail"] == "Project not found"


@pytest.mark.asyncio
async def test_project_list_filters_sorts_and_paginates(
    test_context: ApiTestContext,
) -> None:
    admin_headers, _, _, _ = await seed_users(test_context)
    first = await create_project(
        test_context,
        admin_headers,
        name="Alpha Project",
        project_type="WEB_APPLICATION",
        status="PLANNING",
        start_date="2026-01-01",
    )
    await create_project(
        test_context,
        admin_headers,
        name="Beta Project",
        project_type="WEB_APPLICATION",
        status="ACTIVE",
        start_date="2026-02-01",
    )
    await create_project(
        test_context,
        admin_headers,
        name="Gamma Platform",
        project_type="DATA_PLATFORM",
        status="PLANNING",
        start_date="2026-03-01",
    )

    filtered = await test_context.client.get(
        "/api/v1/projects?search=alpha&status=PLANNING"
        "&project_type=WEB_APPLICATION&page=1&page_size=1"
        "&sort_by=name&sort_order=asc",
        headers=admin_headers,
    )
    assert filtered.status_code == status.HTTP_200_OK
    body = filtered.json()
    assert body["total"] == 1
    assert [project["id"] for project in body["items"]] == [first["id"]]

    planning = await test_context.client.get(
        "/api/v1/projects?status=PLANNING", headers=admin_headers
    )
    assert planning.json()["total"] == 2

    sorted_response = await test_context.client.get(
        "/api/v1/projects?sort_by=name&sort_order=desc&page_size=100",
        headers=admin_headers,
    )
    names = [project["name"] for project in sorted_response.json()["items"]]
    assert names == ["Gamma Platform", "Beta Project", "Alpha Project"]

    invalid_dates = await test_context.client.post(
        "/api/v1/projects",
        headers=admin_headers,
        json=project_payload(start_date="2026-05-01", end_date="2026-04-01"),
    )
    assert invalid_dates.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT

    for query in (
        "?page=0",
        "?page_size=101",
        "?sort_by=unknown",
        "?status=UNKNOWN",
    ):
        invalid = await test_context.client.get(
            f"/api/v1/projects{query}", headers=admin_headers
        )
        assert invalid.status_code == status.HTTP_422_UNPROCESSABLE_CONTENT


@pytest.mark.asyncio
async def test_employee_access_only_assigned_projects(
    test_context: ApiTestContext,
) -> None:
    admin_headers, employee_headers, admin, employee = await seed_users(test_context)
    assigned = await create_project(test_context, admin_headers, name="Assigned Project")
    unassigned = await create_project(
        test_context, admin_headers, name="Unassigned Project"
    )
    await create_membership(
        test_context.session_factory, employee.id, UUID(str(assigned["id"]))
    )

    test_context.client.cookies.clear()
    unauthenticated = await test_context.client.get("/api/v1/projects")
    assert unauthenticated.status_code == status.HTTP_401_UNAUTHORIZED

    employee_list = await test_context.client.get(
        "/api/v1/projects", headers=employee_headers
    )
    assert employee_list.status_code == status.HTTP_200_OK
    assert [project["id"] for project in employee_list.json()["items"]] == [
        assigned["id"]
    ]

    allowed_detail = await test_context.client.get(
        f"/api/v1/projects/{assigned['id']}", headers=employee_headers
    )
    assert allowed_detail.status_code == status.HTTP_200_OK

    denied_detail = await test_context.client.get(
        f"/api/v1/projects/{unassigned['id']}", headers=employee_headers
    )
    assert denied_detail.status_code == status.HTTP_403_FORBIDDEN
    assert denied_detail.json()["detail"] == "You do not have access to this project"

    denied_unknown = await test_context.client.get(
        f"/api/v1/projects/{uuid4()}", headers=employee_headers
    )
    assert denied_unknown.status_code == status.HTTP_403_FORBIDDEN

    forbidden_responses = [
        await test_context.client.post(
            "/api/v1/projects", headers=employee_headers, json=project_payload()
        ),
        await test_context.client.patch(
            f"/api/v1/projects/{assigned['id']}",
            headers=employee_headers,
            json={"name": "Changed"},
        ),
        await test_context.client.patch(
            f"/api/v1/projects/{assigned['id']}/archive", headers=employee_headers
        ),
        await test_context.client.post(
            f"/api/v1/projects/{assigned['id']}/members",
            headers=employee_headers,
            json={"user_ids": [str(admin.id)]},
        ),
    ]
    assert all(
        response.status_code == status.HTTP_403_FORBIDDEN
        for response in forbidden_responses
    )


@pytest.mark.asyncio
async def test_admin_manages_project_members(
    test_context: ApiTestContext,
) -> None:
    admin_headers, _, admin, employee = await seed_users(test_context)
    inactive = await create_user(
        test_context.session_factory, "inactive@example.com", is_active=False
    )
    project = await create_project(test_context, admin_headers)

    added = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/members",
        headers=admin_headers,
        json={"user_ids": [str(employee.id), str(employee.id)]},
    )
    assert added.status_code == status.HTTP_201_CREATED
    assert len(added.json()) == 1
    assert added.json()[0]["user_id"] == str(employee.id)
    assert added.json()[0]["role"] == "EMPLOYEE"

    repeated = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/members",
        headers=admin_headers,
        json={"user_ids": [str(employee.id)]},
    )
    assert repeated.status_code == status.HTTP_201_CREATED
    assert len(repeated.json()) == 1

    invalid_member = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/members",
        headers=admin_headers,
        json={"user_ids": [str(admin.id)]},
    )
    assert invalid_member.status_code == status.HTTP_400_BAD_REQUEST
    assert invalid_member.json()["detail"] == (
        "Only active employee users can be assigned to projects"
    )

    inactive_member = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/members",
        headers=admin_headers,
        json={"user_ids": [str(inactive.id)]},
    )
    assert inactive_member.status_code == status.HTTP_400_BAD_REQUEST

    listed = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/members", headers=admin_headers
    )
    assert listed.status_code == status.HTTP_200_OK
    assert [member["user_id"] for member in listed.json()] == [str(employee.id)]

    removed = await test_context.client.delete(
        f"/api/v1/projects/{project['id']}/members/{employee.id}",
        headers=admin_headers,
    )
    assert removed.status_code == status.HTTP_204_NO_CONTENT

    missing = await test_context.client.delete(
        f"/api/v1/projects/{project['id']}/members/{employee.id}",
        headers=admin_headers,
    )
    assert missing.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_project_file_upload_list_download_and_delete(
    test_context: ApiTestContext,
    project_storage: LocalProjectFileStorage,
) -> None:
    del project_storage
    admin_headers, _, _, _ = await seed_users(test_context)
    project = await create_project(test_context, admin_headers)

    pdf_content = b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF\n"
    text_content = b"Project notes\n"
    upload_response = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/files",
        headers=admin_headers,
        data={"category": "DOCUMENTATION", "description": "Planning documents"},
        files=[
            ("files", ("plan.pdf", pdf_content, "application/pdf")),
            ("files", ("notes.txt", text_content, "text/plain")),
        ],
    )
    assert upload_response.status_code == status.HTTP_201_CREATED
    items = upload_response.json()["items"]
    assert len(items) == 2
    assert {item["original_filename"] for item in items} == {"plan.pdf", "notes.txt"}
    assert all("storage_key" not in item for item in items)
    assert all(item["uploaded_by"] is not None for item in items)
    pdf = next(item for item in items if item["original_filename"] == "plan.pdf")
    assert pdf["mime_type"] == "application/pdf"
    assert pdf["category"] == "DOCUMENTATION"

    listed = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files", headers=admin_headers
    )
    assert listed.status_code == status.HTTP_200_OK
    assert listed.json()["total"] == 2

    documented = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files?category=DOCUMENTATION",
        headers=admin_headers,
    )
    assert documented.json()["total"] == 2
    architecture = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files?category=ARCHITECTURE",
        headers=admin_headers,
    )
    assert architecture.json()["total"] == 0

    metadata = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files/{pdf['id']}", headers=admin_headers
    )
    assert metadata.status_code == status.HTTP_200_OK
    assert metadata.json()["description"] == "Planning documents"

    downloaded = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files/{pdf['id']}/download",
        headers=admin_headers,
    )
    assert downloaded.status_code == status.HTTP_200_OK
    assert downloaded.content == pdf_content
    assert downloaded.headers["content-type"].startswith("application/pdf")
    assert "inline" in downloaded.headers["content-disposition"]

    attachment = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files/{pdf['id']}/download?download=true",
        headers=admin_headers,
    )
    assert attachment.headers["content-disposition"].startswith("attachment")

    deleted = await test_context.client.delete(
        f"/api/v1/projects/{project['id']}/files/{pdf['id']}", headers=admin_headers
    )
    assert deleted.status_code == status.HTTP_204_NO_CONTENT

    metadata_after_delete = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files/{pdf['id']}", headers=admin_headers
    )
    assert metadata_after_delete.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_file_upload_rejects_unsafe_invalid_and_oversized_files(
    test_context: ApiTestContext,
    project_storage: LocalProjectFileStorage,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    del project_storage
    admin_headers, _, _, _ = await seed_users(test_context)
    project = await create_project(test_context, admin_headers)
    base_url = f"/api/v1/projects/{project['id']}/files"

    traversal = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[("files", ("../evil.txt", b"safe", "text/plain"))],
    )
    assert traversal.status_code == status.HTTP_400_BAD_REQUEST

    unsupported = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[("files", ("script.exe", b"MZ", "application/octet-stream"))],
    )
    assert unsupported.status_code == status.HTTP_415_UNSUPPORTED_MEDIA_TYPE

    spoofed = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[("files", ("fake.pdf", b"not a pdf", "application/pdf"))],
    )
    assert spoofed.status_code == status.HTTP_415_UNSUPPORTED_MEDIA_TYPE

    mismatched = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[("files", ("real.pdf", b"%PDF-1.4\n", "text/plain"))],
    )
    assert mismatched.status_code == status.HTTP_415_UNSUPPORTED_MEDIA_TYPE

    monkeypatch.setattr(get_settings(), "project_file_max_size_bytes", 16)
    oversized = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[("files", ("large.txt", b"x" * 17, "text/plain"))],
    )
    assert oversized.status_code == status.HTTP_413_CONTENT_TOO_LARGE

    too_many_files = await test_context.client.post(
        base_url,
        headers=admin_headers,
        data={"category": "OTHER"},
        files=[
            ("files", (f"note-{index}.txt", b"ok", "text/plain"))
            for index in range(MAX_FILES_PER_UPLOAD + 1)
        ],
    )
    assert too_many_files.status_code == status.HTTP_400_BAD_REQUEST

    listed = await test_context.client.get(base_url, headers=admin_headers)
    assert listed.json()["total"] == 0


@pytest.mark.asyncio
async def test_project_file_access_follows_project_membership(
    test_context: ApiTestContext,
    project_storage: LocalProjectFileStorage,
) -> None:
    del project_storage
    admin_headers, employee_headers, _, employee = await seed_users(test_context)
    project = await create_project(test_context, admin_headers)
    other_project = await create_project(
        test_context, admin_headers, name="Other Project"
    )

    upload = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/files",
        headers=admin_headers,
        data={"category": "TECHNICAL"},
        files=[("files", ("design.txt", b"design notes", "text/plain"))],
    )
    assert upload.status_code == status.HTTP_201_CREATED
    file_id = upload.json()["items"][0]["id"]

    denied_list = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files", headers=employee_headers
    )
    assert denied_list.status_code == status.HTTP_403_FORBIDDEN

    denied_upload = await test_context.client.post(
        f"/api/v1/projects/{project['id']}/files",
        headers=employee_headers,
        data={"category": "TECHNICAL"},
        files=[("files", ("note.txt", b"note", "text/plain"))],
    )
    assert denied_upload.status_code == status.HTTP_403_FORBIDDEN

    await create_membership(
        test_context.session_factory, employee.id, UUID(str(project["id"]))
    )

    allowed_list = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files", headers=employee_headers
    )
    assert allowed_list.status_code == status.HTTP_200_OK
    assert allowed_list.json()["total"] == 1

    allowed_download = await test_context.client.get(
        f"/api/v1/projects/{project['id']}/files/{file_id}/download",
        headers=employee_headers,
    )
    assert allowed_download.status_code == status.HTTP_200_OK

    denied_delete = await test_context.client.delete(
        f"/api/v1/projects/{project['id']}/files/{file_id}", headers=employee_headers
    )
    assert denied_delete.status_code == status.HTTP_403_FORBIDDEN

    cross_project = await test_context.client.get(
        f"/api/v1/projects/{other_project['id']}/files/{file_id}",
        headers=employee_headers,
    )
    assert cross_project.status_code == status.HTTP_403_FORBIDDEN

    cross_project_admin = await test_context.client.get(
        f"/api/v1/projects/{other_project['id']}/files/{file_id}",
        headers=admin_headers,
    )
    assert cross_project_admin.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.asyncio
async def test_project_dates_are_stored_as_date_objects(
    test_context: ApiTestContext,
) -> None:
    admin_headers, _, _, _ = await seed_users(test_context)
    project = await create_project(test_context, admin_headers)
    start = date.fromisoformat(project["start_date"])
    end = date.fromisoformat(project["end_date"])
    assert end - start == timedelta(days=364)
    assert project["status"] in {status.value for status in ProjectStatus}
    assert ProjectFileCategory.DOCUMENTATION.value == "DOCUMENTATION"


def test_project_api_contract_documented_in_openapi() -> None:
    schema = app.openapi()
    expected_paths = {
        "/api/v1/projects",
        "/api/v1/projects/{project_id}",
        "/api/v1/projects/{project_id}/archive",
        "/api/v1/projects/{project_id}/members",
        "/api/v1/projects/{project_id}/members/{user_id}",
        "/api/v1/projects/{project_id}/files",
        "/api/v1/projects/{project_id}/files/{file_id}",
        "/api/v1/projects/{project_id}/files/{file_id}/download",
    }
    assert expected_paths.issubset(schema["paths"])

    upload = schema["paths"]["/api/v1/projects/{project_id}/files"]["post"]
    assert "multipart/form-data" in upload["requestBody"]["content"]
    body_ref = upload["requestBody"]["content"]["multipart/form-data"]["schema"][
        "$ref"
    ]
    body = schema["components"]["schemas"][body_ref.removeprefix("#/components/schemas/")]
    assert set(body["properties"]) == {"files", "category", "description"}
    assert body["required"] == ["files", "category"]

    csrf_header = get_settings().csrf_header_name
    for path, method in (
        ("/api/v1/projects", "post"),
        ("/api/v1/projects/{project_id}", "patch"),
        ("/api/v1/projects/{project_id}/archive", "patch"),
        ("/api/v1/projects/{project_id}/members", "post"),
        ("/api/v1/projects/{project_id}/members/{user_id}", "delete"),
        ("/api/v1/projects/{project_id}/files", "post"),
        ("/api/v1/projects/{project_id}/files/{file_id}", "delete"),
    ):
        parameters = schema["paths"][path][method]["parameters"]
        assert csrf_header in {parameter["name"] for parameter in parameters}

    download = schema["paths"]["/api/v1/projects/{project_id}/files/{file_id}/download"]
    assert "application/octet-stream" in download["get"]["responses"]["200"]["content"]
