# God-File Refactoring Plan (`pbn-auto`)

**Context:** Internal team application ($\le 50$ concurrent users), maintained leanly with AI-assisted development.  
**Primary Goal:** Decompose oversized "god files" so features are fast and safe to read, edit, and test without context overload or regressions.  
**Reference Architecture:** `docs/ARCHITECTURE.md`, `.cursorrules`, and the modular patterns already established in `frontend/src/features/pelantikan/` and `frontend/src/features/flight_estimate/`.

---

## Non-Goals (Explicitly Out of Scope)

To avoid high-risk, low-ROI "enterprise" churn for a $\le 50$-user internal app, **do not implement** the following as part of this plan:

- **No Alembic migration rewrite:** Keep the working startup `init_history_db()` flow in `backend/app/history_db.py` and existing `backend/sql/` scripts. Only extract small helpers if you are already editing `history_db.py`.
- **No cyclomatic-complexity rewrites for vanity metrics:** Do not refactor working backend functions (e.g., `report_pptx.py::_populate_slide_1`, `pbn_dashboard_service.py`, `dataset_service.py`) solely to satisfy a `C901 <= 15` target.
- **No big-bang backend router $\rightarrow$ service rewrites:** Do not reorganize untouched routers (`mutation_analysis.py`, `candidate_preparation.py`, `auth.py`) unless actively modifying those endpoints.
- **No repo-wide TypeScript `strict` or `mypy` rollout upfront:** Avoid fixing hundreds of legacy strict-mode errors inside files about to be decomposed. Keep new/extracted modules cleanly typed instead.
- **No new HTTP or state-management libraries:** Continue using the existing Axios instance in `frontend/src/services/api/client.ts` and standard React hooks (`useState` / `useReducer` / Context).

---

## Phase 1: Quick-Win Hygiene & Lazy Routes
**Goal:** Remove dead files and split route bundles before decomposing large components.  
**Risk:** Very Low

### 1.1 Dead Code & Repo Hygiene
- [ ] Delete unreferenced page `frontend/src/pages/PlannedPerformanceJabatan.tsx` (373 LOC).
- [ ] Remove unused Vite starter leftovers (`frontend/src/App.css`, `react.svg`, `vite.svg`) and duplicate `frontend/src/assets/template.pptx`.
- [ ] Remove empty `backend/Cleaning Logic/Sitasi Pelaksana.txt`.
- [ ] Strip UTF-8 BOM (`\ufeff`) from `frontend/src/services/api.ts`.
- [ ] Rename `backend/templates/combined_tempalate.pptx` $\rightarrow$ `combined_template.pptx` and update references.

### 1.2 Route-Level Code Splitting
- [ ] Convert the 12 remaining eager page imports in `frontend/src/App.tsx` to `React.lazy()` (matching `CandidatePreparationPage`) wrapped in `<Suspense>` with a shared loading fallback.

### 1.3 Lightweight Backend Error Logging (Optional)
- [ ] Add `logger = logging.getLogger(__name__)` and `logger.exception(...)` on critical failure paths (uploads, auth, PPTX export, external API calls) without adding heavy middleware.

---

## Phase 2: Tier-1 God-File Decomposition (Primary Focus)
**Goal:** Break down the 4 files over 1,500 LOC in small, test-verified steps. Co-locate `components/<domain>` files into `features/<domain>/components/` *as each domain is refactored* instead of doing a separate folder-shuffle pass.

### 2.1 `frontend/src/features/performance/PerformanceAnalysisFeature.tsx` (5,177 LOC) — Priority #1
*Safety net: 4 existing test suites (`PerformanceAnalysisPage.test.tsx`, `MobilePerformanceView.test.tsx`, `PerformanceReportModal.test.tsx`, `EmployeeRosterToolbar.test.tsx`) + `recordQueryState.test.ts`.*

Use a **peel-off strategy** (verify with `vitest` after every extraction):
- [ ] **Step 1 — Peel off pure UI & modals first (lowest risk):** Extract stateless sections, dialogs, and upload/correction modals into `features/performance/components/` while passing props from `PerformanceAnalysisFeature.tsx`.
- [ ] **Step 2 — Peel off tab views & self-contained slices:** Extract tab components (`OverviewTab`, `UnitsTab`, `EmployeeRosterTab`, `CorrectionsTab`) along with their local workflows (e.g., `usePerformanceCorrections`, `usePerformanceUploads`). Move `components/performance/*` into `features/performance/components/` as touched.
- [ ] **Step 3 — Consolidate remaining query/filter/cache state:** Group the remaining filter, pagination, `performanceCache`, and record-fetching state into focused hooks (`useReducer` or a feature-scoped context) once the file is already small.
- [ ] **Step 4 — Clean up stubs & thin orchestrator:** Remove superseded stubs (`PerformanceModals.tsx`, `PerformanceTable.tsx`, `usePerformanceData.ts`, `usePerformanceFilters.ts`) and leave `PerformanceAnalysisFeature.tsx` as a thin orchestrator (~200–300 LOC).

### 2.2 `frontend/src/pages/AdminPage.tsx` (2,284 LOC)
*Safety net: Partial (`UnitStandardsTab.test.tsx` only).*

- [ ] Add a lightweight Vitest + RTL smoke test covering tab switching and basic render states before editing.
- [ ] Extract tabs (Users, Menu Access, Unit Standards, Feedback) and their hooks into `frontend/src/features/admin/`.
- [ ] Move `src/components/admin/*` into `frontend/src/features/admin/components/` and reduce `AdminPage.tsx` to a thin route shell.

### 2.3 `frontend/src/pages/MpkDocumentPage.tsx` (1,807 LOC)
*Safety net: None yet.*

- [ ] Add a lightweight Vitest + RTL smoke test covering document listing and modal triggers before editing.
- [ ] Extract document list, filter controls, and upload/preview modals into `frontend/src/features/mpk/`.
- [ ] Reduce `MpkDocumentPage.tsx` to a thin route shell.

### 2.4 `frontend/src/services/api.ts` (1,581 LOC)
- [ ] Split remaining domain endpoints into `frontend/src/services/api/<domain>.ts` (`auth.ts`, `admin.ts`, `mpk.ts`, `insight.ts`, `mutation.ts`, `candidates.ts`, `pltPlh.ts`, `cleaning.ts`) using the existing Axios instance in `services/api/client.ts`.
- [ ] Re-export from `services/api/index.ts` (or keep `api.ts` as a thin barrel) so domains can migrate incrementally without breaking imports.

---

## Phase 3: Tier-2 Frontend God Files (1,000–1,350 LOC)
**Goal:** Decompose remaining 1,000+ LOC frontend files in priority order, starting with those that already have test coverage.

### 3.1 Already Covered by Tests (Lower Risk)
| Target File | Current LOC | Existing Test | Refactoring Direction |
| :--- | :---: | :--- | :--- |
| `frontend/src/components/insight/AbkMapPanel.tsx` | 1,316 | `AbkMapPanel.test.tsx` | Split map canvas, legend/controls, tooltip/inspector, and export helpers into `features/insight/abk_map/`. |
| `frontend/src/components/AppToolbar.tsx` | 1,268 | `AppToolbar.test.tsx` | Extract nav config, user/session menu, and responsive drawer into focused subcomponents. |
| `frontend/src/components/insight/MutationSimulationPanel.tsx` | 1,141 | `MutationSimulationPanel.test.tsx` | Reuse/align with the already-modular `features/insight/simulation/` hooks and components. |

### 3.2 Add Smoke Test First (or Split When Next Touched)
| Target File | Current LOC | Refactoring Direction |
| :--- | :---: | :--- |
| `frontend/src/pages/AnalyticsPage.tsx` | 1,257 | Extract chart/table sections and data hooks into `features/analytics/`. |
| `frontend/src/pages/CandidatePreparationPage.tsx` | 1,253 | Extract workspace/candidate modals and hooks into `features/candidates/`. |
| `frontend/src/pages/PltPlhManagementPage.tsx` | 1,076 | Extract monitoring table, filters, and form modals into `features/plt_plh/`. |
| `frontend/src/pages/MutationAnalysisPage.tsx` | 1,006 | Extract lookup/talent-finder panels and hooks into `features/mutation/`. |

---

## Phase 4: Opportunistic Backend Splits (Boy Scout Rule Only)
**Goal:** Only split large backend files when you are already fixing a bug or adding a feature in them. Do not rewrite working backend code speculatively.

Largest backend candidates (for reference when touched):
- `backend/app/services/pbn_dashboard_service.py` (1,412 LOC)
- `backend/app/services/pbnopen_import_service.py` (1,186 LOC)
- `backend/app/services/kinerja/dashboard.py` (1,173 LOC)
- `backend/app/services/abk_mutation_simulation_service.py` (1,147 LOC)
- `backend/app/services/template_studio/inspector.py` (1,092 LOC)
- `backend/app/api/mutation_analysis.py` (996 LOC)

---

## Verification & Practical Success Criteria

Run after every refactoring step/PR:
- **Frontend:** `cd frontend && npx tsc --noEmit && npm run lint && npm run test && npm run build`
- **Backend (whenever backend files are touched):** `cd backend && pytest`

| Metric | Baseline | Target |
| :--- | :---: | :--- |
| Tier-1 frontend god files (> 1,500 LOC) | 4 | 0 |
| Newly extracted `.tsx` components | — | $\le 250$ LOC (orchestrators $\le 300$ LOC) |
| Legacy monoliths decomposed safely | 0 | Tier-1 complete, Tier-2 prioritized |
| Test regressions | 0 | 0 |
