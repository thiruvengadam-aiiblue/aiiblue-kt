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
```
