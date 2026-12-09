# CLAUDE.md — Architectural Guardrails & Developer Instructions

Refer to `ARCHITECTURE.md` for full architectural context. Every change in this repository must adhere to these non-negotiable rules:

## Core Frontend Rules (`frontend/`)
1. **Max 250 Lines (~10 KB) per `.tsx` File**: No React component or page file may exceed 250 lines. Extract subcomponents, custom hooks, and pure `.ts` helpers proactively. Do not mix non-component exports into `.tsx` files (`oxlint` Fast Refresh rule).
2. **Thin Pages, Rich Feature Modules**:
   - `frontend/src/pages/*` must be thin layout/routing shells only.
   - All data fetching, state management, modals, tables, and charts must reside in `frontend/src/features/<domain>/` (`components/`, `hooks/`, `utils/`, `__tests__/`).
3. **Domain API Split**:
   - `frontend/src/services/api.ts` is deprecated as a monolith and must be split into domain modules under `frontend/src/services/api/` (`client.ts`, `kinerja.ts`, `pelantikan.ts`, `mpk.ts`, `mutation.ts`, `auth.ts`, `admin.ts`, etc.) sharing common fetch/auth interceptors.
4. **Vitest + React Testing Library Required**:
   - Every refactored or new frontend domain must ship with unit/integration tests (`vitest` + `@testing-library/react` + `jsdom`) before a PR is complete.

## Core Backend & Hygiene Rules (`backend/`)
1. **Separation of Concerns**: Routers (`app/api/`) handle HTTP & role guards; services (`app/services/`) own business rules; models/repositories (`app/models/`, `app/repositories/`) own SQLAlchemy persistence.
2. **Deterministic SQL Prefixes**: Files in `backend/sql/` must have unique sequential prefixes (`001_` through `007_`, etc.) with no duplicates.
3. **Single Canonical Static Assets**: Keep map TopoJSON files solely in `frontend/public/maps/` (do not duplicate into `frontend/src/assets/`). Never commit `__pycache__/`, `.pyc`, or `.env` files.

## Commands & CI Checks (`.github/workflows/ci.yml`)
- **Backend tests**: `cd backend && pytest`
- **Frontend typecheck**: `cd frontend && npx tsc --noEmit`
- **Frontend lint**: `cd frontend && npm run lint` (`oxlint`)
- **Frontend tests**: `cd frontend && npm run test` (`vitest run`)
- **Frontend build**: `cd frontend && npm run build`
