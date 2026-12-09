# MPK Workspace (PBN Cleaner) — Architecture & Engineering Guardrails

This document defines the mandatory architectural standards and engineering guardrails for **MPK Workspace (`Project PBNCleaner`)**. All new code and refactoring PRs must comply with these rules.

---

## 1. Current Audit Baseline (Pre-Refactor Debt)

An architectural audit identified the following structural hotspots scheduled for incremental domain refactoring (without breaking existing functionality):

- **Oversized Page Monoliths**: Several files in `frontend/src/pages/` exceed 1,000–4,800 lines (e.g., `PerformanceAnalysisPage.tsx` at ~4,893 lines, `PelantikanAgendaPage.tsx` at ~2,275 lines, `AdminPage.tsx` at ~2,209 lines, `MpkDocumentPage.tsx` at ~1,784 lines).
- **Monolithic API Client**: `frontend/src/services/api.ts` (~2,093 lines) couples all HTTP endpoints, diagnostics, and domain payloads into a single file.
- **UI Logic Outside Feature Boundaries**: Stateful modals, charts, and editors are scattered across `pages/` and `components/` instead of domain-scoped `features/<domain>/` modules.

---

## 2. Strict Frontend Guardrails

### Rule 1 — 250-Line (~10 KB) Component & Page Ceiling
- **No React component or page file (`.tsx`) may exceed 250 lines (~10 KB).**
- When a component approaches 200 lines, decompose it into focused subcomponents, custom hooks (`use*.ts`), or pure helper modules before adding new features.
- Shared constants or non-component utilities must live in separate `.ts` files so Vite Fast Refresh (`react(only-export-components)`) remains warning-free.

### Rule 2 — Thin Page Shells (`frontend/src/pages/`)
- Files inside `frontend/src/pages/` must be **thin layout/routing shells only** (reading route params/search params, applying page wrappers, and mounting feature entry components).
- **Forbidden in `pages/`**: Direct Axios/fetch calls, complex `useEffect` data orchestration, inline modal definitions, TanStack Table column definitions, or SVG chart implementations.
- **Required location**: All data fetching, state management, modals, tables, forms, and charts must live inside `frontend/src/features/<domain>/`:
  ```text
  frontend/src/features/<domain>/
  ├── components/       # Presentational & interactive UI (<250 lines each)
  ├── hooks/            # Data fetching, caching, and view-state hooks
  ├── utils/            # Pure domain transforms & formatters
  ├── __tests__/        # Vitest + React Testing Library specs
  └── index.ts          # Public barrel exports for the page shell
  ```

### Rule 3 — Domain-Split API Layer (`frontend/src/services/api/`)
- Do **not** add new endpoints to the monolithic `frontend/src/services/api.ts`.
- Split API calls into domain-specific modules sharing a single configured HTTP client and auth/error interceptors:
  ```text
  frontend/src/services/api/
  ├── client.ts         # Shared Axios instance, base URL, Bearer auth & 401 interceptors
  ├── auth.ts           # Login, session, registration, user preferences
  ├── admin.ts          # Account management, DB maintenance, unit ABK standards, feedback
  ├── kinerja.ts        # Analisis Kinerja DJPb endpoints
  ├── pelantikan.ts     # Generate ND Undangan Pelantikan endpoints
  ├── mpk.ts            # Bahan Pendukung MPK document & version endpoints
  ├── mutation.ts       # Analisis Mutasi/Promosi & Talent Finder endpoints
  ├── insight.ts        # Insight Hub dashboard, people, retirement, rotation & ABK map
  ├── candidates.ts     # Penyusunan Kandidat workspaces & PPTX exports
  ├── pltPlh.ts         # Manajemen Plt./Plh. records & notifications
  ├── cleaning.ts       # Upload, auto-clean, dataset preview, CSV/XLSX/PPTX export
  └── index.ts          # Barrel re-exports for backwards compatibility during migration
  ```

### Rule 4 — Mandatory Vitest + React Testing Library Tests
- **Every refactored or newly added frontend domain must include unit and integration tests using Vitest + React Testing Library (`jsdom`) before a PR is considered complete.**
- Tests must verify user-visible behavior (rendering, filtering, form validation, modal interactions, error states, and API integration mocks), not implementation internals.

---

## 3. Backend & Repository Guardrails

1. **Layered Backend Architecture (`backend/app/`)**:
   - `api/` — FastAPI routers, request/response validation, and `require_menu_access` / `get_current_user` dependencies only.
   - `services/<domain>/` — Domain business logic, calculations, and transaction boundaries. Keep multi-workflow domains (`kinerja/`, `pelantikan_agenda/`) split into focused modules.
   - `repositories/` & `models/` — SQLAlchemy persistence and isolated raw table readers.
   - `schemas/` — Pydantic v2 request/response contracts.
2. **Deterministic SQL Migrations (`backend/sql/`)**:
   - Every SQL bootstrap/migration script in `backend/sql/` must have a **strictly unique, sequential 3-digit prefix** (`001_`, `002_`, …, `007_`). Duplicate numeric prefixes are forbidden.
3. **Static Assets & Repository Hygiene**:
   - Never commit `__pycache__/`, `.pyc`, `.venv/`, `node_modules/`, `dist/`, or `.env` secrets.
   - Keep large static data files (such as GeoJSON/TopoJSON maps) in a single canonical location (`frontend/public/maps/`) rather than duplicating across `public/` and `src/assets/`.

---

## 4. Required Pre-Merge Quality Gates (CI)

Every push and pull request is gated by `.github/workflows/ci.yml` and must pass all four checks with zero errors:

1. **Backend Tests**: `pytest` (run from `backend/`)
2. **Frontend Typecheck**: `npx tsc --noEmit` (run from `frontend/`)
3. **Frontend Linter**: `npm run lint` (`oxlint`, 0 errors)
4. **Frontend Unit/Integration Tests & Build**: `npm run test` (`vitest run`) and `npm run build`
