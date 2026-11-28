# AiiKT Backend

Python + FastAPI backend with SQLAlchemy async, Alembic migrations, and Scalar API documentation.

## Setup

### Prerequisites

- Python 3.14+

### Windows PowerShell Setup

Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Upgrade pip:

```powershell
python -m pip install --upgrade pip
```

### Install Dependencies

Runtime dependencies:

```powershell
pip install -r requirements.txt
```

Development dependencies (linting, testing):

```powershell
pip install -r requirements-dev.txt
```

### Run the Backend

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### Run Tests

```powershell
pytest
```

### Run Lint

```powershell
ruff check .
```

## Project Structure

- `app/` — Application source code (feature-based modular monolith)
- `migrations/` — Alembic database migrations
- `tests/` — Automated tests
- `scripts/` — Development and maintenance scripts
- `docs/` — Project documentation

## Configuration

Configure environment variables in a `.env` file (copy from `.env.example`):

```
APP_NAME=AiiKT Backend
ENVIRONMENT=development
DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/backend
CORS_ORIGINS=http://localhost:3000
SESSION_TTL_VALUE=7
SESSION_TTL_UNIT=days
SESSION_COOKIE_SECURE=false
SESSION_COOKIE_SAMESITE=lax
PROJECT_FILES_DIR=storage/project_files
PROJECT_FILE_MAX_SIZE_BYTES=10485760
```

`SESSION_TTL_VALUE` must be a positive integer. `SESSION_TTL_UNIT` supports `minutes`,
`hours`, and `days`; the defaults are `7` and `days`.

Project file contents are stored under `PROJECT_FILES_DIR` (relative paths are resolved
from the backend working directory). `PROJECT_FILE_MAX_SIZE_BYTES` defaults to 10 MiB
and applies to each uploaded file.

`AUTH_SECRET_KEY` must be set to a random value of at least 32 characters in staging and
production. Production also requires `SESSION_COOKIE_SECURE=true`.

Apply migrations before starting the application:

```powershell
alembic upgrade head
```

There is no public registration. Provision the first administrator with the CLI:

```powershell
python -m app.modules.users.cli create-admin --email admin@example.com --full-name "Admin User"
```

The command prompts for a password. Additional users are created by an administrator
through `POST /api/v1/users`.

## Testing authentication in Scalar

Open `http://127.0.0.1:8000/reference` while the backend is running.
Use the documented request example for `POST /api/v1/auth/login`.
The example password is `YourPassword123!`, so provision a local admin with that
password when testing the example as-is.

After login, the browser stores the session and CSRF cookies automatically.
The session cookie is HttpOnly and is not exposed to JavaScript or Scalar.
Keep the `SessionCookie` auth value empty and use the same browser session.
Scalar requests are same-origin with the API, so the browser sends the session cookie
with later requests.

Copy the `csrf_token` from the login response or `GET /api/v1/auth/csrf` into the
`X-CSRF-Token` header before sending cookie-authenticated POST, PUT, PATCH or DELETE
requests. Bearer-authenticated requests do not need this header.

Scalar auth persistence is enabled only when `ENVIRONMENT=development`.
It stores auth selections in browser local storage for local testing.
It does not store the HttpOnly session cookie.
