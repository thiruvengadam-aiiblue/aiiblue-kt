# AiiKT

Internal AI-powered company project knowledge platform.

## Structure

- `frontend/` — Next.js application (React, TypeScript, Tailwind CSS, Vitest)
- `backend/` — FastAPI application (Python, SQLAlchemy, Alembic, pytest, Ruff)

## Technology Stack

**Frontend:** Next.js 16, React 19, TypeScript, Tailwind CSS v4, Vitest, ESLint  
**Backend:** Python 3.14, FastAPI, SQLAlchemy, Alembic, Pydantic, LangChain, Uvicorn  
**Dev tools:** uv (dependency management), Ruff (linting), pytest (testing)

## Local Development

### Frontend

```bash
cd frontend
npm install
npm run dev      # starts Next.js dev server (http://localhost:3000)
npm run lint     # ESLint
npm run build    # production build
```

Tests run with Vitest:

```bash
cd frontend
npx vitest run
```

### Backend

```bash
cd backend
uv sync          # install dependencies (lockfile: uv.lock)
uv run backend   # start the application
```

Run Ruff and pytest:

```bash
cd backend
uv run ruff check
uv run pytest
```

## Run both applications together

From the monorepo root:

```bash
npm install
npm run dev
```

This starts the frontend (Next.js, `http://localhost:3000`) and backend (FastAPI/Uvicorn, `http://127.0.0.1:8000`) together using [`concurrently`](https://github.com/open-cli-tools/concurrently), with distinct prefixed output for each process.

Individual applications:

```bash
npm run dev:frontend   # frontend only
npm run dev:backend    # backend only
```

The root `package.json` only contains these development commands and `concurrently`; frontend and backend dependencies remain in their own `package.json` / `uv.lock` and are not installed at the root.

## CI/CD

GitHub Actions workflows live in `.github/workflows/`:
- `frontend-ci.yml` — lint, type-check, tests, build on frontend changes
- `backend-ci.yml` — Ruff and pytest on backend changes
- `backend-cd.yml` — Render deploy on successful backend CI (dev → staging, main → production)
