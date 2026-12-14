# Agenda Pelantikan (`PelantikanAgendaPage`) — Refactoring Plan

> **Status:** Approved Design (Ready for Implementation)  
> **Target Module:** Generate ND Undangan Pelantikan (`frontend/src/pages/PelantikanAgendaPage.tsx`)  
> **Guardrails Reference:** [CLAUDE.md](./CLAUDE.md) · [ARCHITECTURE.md](./ARCHITECTURE.md)

---

## 1. Current State Audit

### 1.1 File Inventory & Debt Baseline

| Layer | Current File | Lines | Status vs. `CLAUDE.md` |
| :--- | :--- | :---: | :--- |
| Frontend Page | `frontend/src/pages/PelantikanAgendaPage.tsx` | **2,298** | **Violation** — exceeds 250-line ceiling by ~9×; mixes API calls, state, resize logic, tables, modals, and form subcomponents in `pages/`. |
| Frontend Feature | `frontend/src/features/pelantikan/components/MobilePelantikanCards.tsx` | 151 | Compliant (already extracted for mobile view). |
| Frontend API | `frontend/src/services/api.ts` (lines 1113–1274) | ~162 (in 1,758-line monolith) | **Violation** — endpoints still live in deprecated monolithic `api.ts` instead of `services/api/pelantikan.ts`. |
| Frontend Tests | *(none)* | 0 | **Violation** — zero Vitest + RTL tests for this domain. |
| Backend Router | `backend/app/api/pelantikan_agenda.py` | 470 | Compliant with layered architecture (thin router + guards). |
| Backend Services | `backend/app/services/pelantikan_agenda/` (`agendas.py`, `common.py`, `documents.py`, `exports.py`, `roster.py`) | 135–452 each | Compliant (already decomposed by responsibility). |
| Backend Tests | `backend/tests/test_pelantikan_agenda_service.py` | — | Existing coverage in place. |

> **Scope Note:** The backend is already cleanly layered (`api/` → `services/pelantikan_agenda/` → `models/` & `schemas/`). This refactor focuses on the **frontend page monolith, domain API split, and frontend test coverage**, preserving 100% behavioral parity with existing backend contracts.

---

### 1.2 Responsibility Breakdown Inside `PelantikanAgendaPage.tsx`

| Line Range | Current Responsibility | Target Destination |
| :---: | :--- | :--- |
| 28–104 | Domain view types, filter unions, column width config & storage constants | `features/pelantikan/types.ts` & `utils/rosterColumns.ts` |
| 106–138 | Column width validation & Lite View expansion math | `features/pelantikan/utils/rosterColumns.ts` |
| 140–216 | Agenda field mapping, pendamping/selectability rules, Jakarta date/countdown formatters, lookup badge helpers | `features/pelantikan/utils/pelantikanHelpers.ts` |
| 260–428 | `ResizeObserver`, `localStorage` persistence, pointer/keyboard column resize handlers & separator handle | `features/pelantikan/hooks/useRosterColumnResize.ts` + `components/ColumnResizeHandle.tsx` |
| 430–477 | Route-driven data loading (`list` vs `detail`), Escape key modal dismissal | `features/pelantikan/hooks/usePelantikanAgenda.ts` |
| 479–569 | Derived counts, roster filtering, `previewGroups` & `downloadableDocumentGroups` grouping | `features/pelantikan/utils/pelantikanGrouping.ts` + `hooks/usePelantikanSelection.ts` |
| 572–609, 884–921 | Agenda CRUD (`create`, `save`, `delete`, `deleteHistory`, `navigateBack`) | `features/pelantikan/hooks/usePelantikanAgenda.ts` |
| 611–697 | Workbook file selection, sheet listing, import strategy handling & upload | `features/pelantikan/hooks/usePelantikanWorkbook.ts` |
| 699–814 | Row selection, duplicate-NIP validation, bulk select/deselect, save choices | `features/pelantikan/hooks/usePelantikanSelection.ts` |
| 816–882 | Document selection exclusions, ND DOCX/ZIP generation, Appendix DOCX, Monitoring XLSX export | `features/pelantikan/hooks/usePelantikanDocuments.ts` |
| 923–966 | Unauthenticated & agenda-not-found guard screens | `features/pelantikan/components/PelantikanGuardState.tsx` |
| 976–1028 | Page header (back button, title, workflow subtitle, "Buat agenda" CTA) | `features/pelantikan/components/PelantikanHeader.tsx` |
| 1050–1185 | Agenda Detail card (read-only `<dl>` + inline edit `<form>`) | `features/pelantikan/components/AgendaDetailCard.tsx` |
| 1188–1390 | Workbook upload card (strategy picker, file input, single/multi sheet selectors) | `features/pelantikan/components/WorkbookUploadCard.tsx` |
| 1393–1563 | Roster header, stats summary, dirty indicator, action toolbar (Lite View, reset widths, select/deselect, save, preview, monitoring) | `features/pelantikan/components/RosterToolbar.tsx` |
| 1565–1761 | Roster desktop table, sticky headers with filters & resize handles, rows, mobile card switch, legend footer | `components/RosterSection.tsx`, `RosterTable.tsx`, `RosterTableRow.tsx`, `MobilePelantikanCards.tsx` |
| 1765–1904 | Agenda history list, empty state, and history cards with countdown & progress bar | `components/AgendaHistoryList.tsx` & `AgendaHistoryCard.tsx` |
| 1907–1960 | Create Agenda modal dialog | `features/pelantikan/components/CreateAgendaModal.tsx` |
| 1963–2181 | Document Preview & selective download modal dialog | `features/pelantikan/components/DocumentPreviewModal.tsx` |
| 2187–2298 | `AgendaFields` form inputs (dates, time, ND number, level jabatan, preset/custom dresscode) | `features/pelantikan/components/AgendaFieldsForm.tsx` |

---

## 2. Target Architecture & File Responsibility Map

Every `.tsx` file below is budgeted strictly **under 250 lines** (targeting 60–200 lines each for comfortable headroom and clean Fast Refresh compliance — no non-component exports in `.tsx` files).

### 2.1 Directory Tree

```text
frontend/src/
├── pages/
│   └── PelantikanAgendaPage.tsx                    # ~35 lines — thin route shell only
│
├── services/api/
│   ├── client.ts                                   # Existing shared Axios client & auth interceptors
│   ├── download.ts                                 # ~20 lines — shared browser downloadBlob() utility
│   ├── pelantikan.ts                               # ~175 lines — all 16 pelantikan API & download functions
│   └── index.ts                                    # Barrel re-export (add pelantikan)
│
└── features/pelantikan/
    ├── index.ts                                    # Public barrel export for PelantikanAgendaPage
    ├── types.ts                                    # ~45 lines — ChoiceState, filter unions, preview/download group types
    ├── PelantikanWorkspace.tsx                     # ~180 lines — feature coordinator & layout composition
    │
    ├── utils/
    │   ├── pelantikanHelpers.ts                    # ~115 lines — emptyFields, agendaFields, choicesFromAgenda, isPendamping, isSelectablePerson, formatDate, daysUntilPelantikan, lookupLabel/Class
    │   ├── pelantikanGrouping.ts                   # ~95 lines — filterVisiblePeople, buildPreviewGroups, buildDownloadableGroups
    │   └── rosterColumns.ts                        # ~95 lines — column width constants, min/max, lite weights, isRosterColumnWidths, getBaseColumnWidth, computeVisibleColumnWidths
    │
    ├── hooks/
    │   ├── usePelantikanAgenda.ts                  # ~165 lines — list/detail loading, CRUD, edit mode, error/notice state
    │   ├── usePelantikanWorkbook.ts                # ~130 lines — file/sheet inspection, import strategy, uploadWorkbook
    │   ├── usePelantikanSelection.ts               # ~145 lines — choices, dirty tracking, filters, duplicate-NIP guard, bulk select/deselect, saveChoices
    │   ├── usePelantikanDocuments.ts               # ~115 lines — excluded keys, generateDocuments, generateAppendix, exportMonitoring
    │   └── useRosterColumnResize.ts                # ~135 lines — ResizeObserver, localStorage sync, pointer & keyboard resize handlers
    │
    ├── components/
    │   ├── PelantikanGuardState.tsx                # ~65 lines — unauthenticated & agenda-not-found states
    │   ├── PelantikanHeader.tsx                    # ~85 lines — top header bar & back/create actions
    │   ├── AgendaHistoryList.tsx                   # ~75 lines — history section wrapper & empty state
    │   ├── AgendaHistoryCard.tsx                   # ~115 lines — single agenda summary card with status/countdown/progress & delete
    │   ├── AgendaFieldsForm.tsx                    # ~125 lines — reusable form fields (used in Create Modal & Detail Edit)
    │   ├── AgendaDetailCard.tsx                    # ~155 lines — detail view/edit card
    │   ├── WorkbookUploadCard.tsx                  # ~195 lines — strategy selector, file picker, sheet selector & upload button
    │   ├── RosterSection.tsx                       # ~85 lines — combines RosterToolbar, MobilePelantikanCards / RosterTable, and footer legend
    │   ├── RosterToolbar.tsx                       # ~165 lines — roster stats, dirty badge & action button group
    │   ├── RosterTable.tsx                         # ~150 lines — table wrapper, colgroup, sticky headers w/ filters & resize handles
    │   ├── RosterTableRow.tsx                      # ~120 lines — individual employee row (lite-view aware, modality switch)
    │   ├── ColumnResizeHandle.tsx                  # ~45 lines — accessible separator handle for column resizing
    │   ├── MobilePelantikanCards.tsx               # 151 lines (existing) — mobile card/table switcher
    │   ├── CreateAgendaModal.tsx                   # ~85 lines — create agenda dialog
    │   └── DocumentPreviewModal.tsx                # ~195 lines — grouped unit/modality preview & selective download dialog
    │
    └── __tests__/
        ├── pelantikanHelpers.test.ts               # Pure unit tests for helpers, grouping, and column math
        ├── AgendaHistoryList.test.tsx              # History list, empty state, create modal, delete flow
        ├── PelantikanDetailWorkspace.test.tsx      # Detail edit, workbook upload strategies, roster filtering & selection, duplicate-NIP guard
        └── DocumentPreviewModal.test.tsx           # Preview grouping, exclusion checkboxes, ND/Appendix/Monitoring exports
```

---

### 2.2 Detailed Responsibility Boundaries

#### A. Thin Page Shell (`frontend/src/pages/PelantikanAgendaPage.tsx`)
- Reads `agendaId` from `useParams<{ agendaId: string }>()`.
- Passes `agendaId` and `workflowMode` prop directly to `<PelantikanWorkspace />`.
- Contains **zero** Axios calls, `useState`, `useEffect`, modals, or table markup.

#### B. Domain API Layer (`frontend/src/services/api/pelantikan.ts`)
- Imports shared `api` instance from `./client` and `downloadBlob` from `./download`.
- Exports all 16 pelantikan functions currently in `frontend/src/services/api.ts`:
  - `listPelantikanAgendas`, `createPelantikanAgenda`, `getPelantikanAgenda`, `updatePelantikanAgenda`, `deletePelantikanAgenda`
  - `listPelantikanWorkbookSheets`, `uploadPelantikanExcel`, `uploadPelantikanExcelAllSheets`, `uploadPelantikanExcelWithStrategy`
  - `savePelantikanPeople`
  - `generatePelantikanDocuments`, `generateSelectedPelantikanDocuments`, `generatePelantikanAppendix`, `exportPelantikanMonitoring`
  - `downloadPelantikanDocuments`, `downloadPelantikanAppendix`, `downloadPelantikanMonitoring`
- Re-exported in `frontend/src/services/api/index.ts` and temporarily re-exported from `frontend/src/services/api.ts` for backwards compatibility so existing diagnostics or callers do not break.

#### C. Hook State & Data Flow Coordination
To avoid prop-drilling or circular dependencies between hooks, `PelantikanWorkspace.tsx` composes the 5 focused hooks in a clear unidirectional flow:

```mermaid
flowchart TD
    Page["PelantikanAgendaPage.tsx (Route Shell)"] --> WS["PelantikanWorkspace.tsx"]
    WS --> H1["usePelantikanAgenda (list/detail, fields, CRUD, error/notice)"]
    WS --> H2["usePelantikanWorkbook (file, sheets, strategy, upload)"]
    WS --> H3["usePelantikanSelection (choices, filters, duplicate NIP, save)"]
    WS --> H4["usePelantikanDocuments (previewGroups, exclusions, export/generate)"]
    WS --> H5["useRosterColumnResize (widths, localStorage, ResizeObserver)"]

    H2 -- "onAgendaRefreshed(detail)" --> H1
    H2 -- "resets choices & exclusions" --> H3
    H3 -- "choices & choicesDirty" --> H4
    H4 -- "onAgendaRefreshed(detail)" --> H1
```

Key invariants to preserve:
1. **Editing lock**: While `isEditingAgenda` is `true`, workbook inspection/upload controls remain disabled, and navigating back prompts confirmation.
2. **Pendamping exclusion**: Rows where `source_no` contains `"pendamping"` (case-insensitive) are never selectable; if an agenda loads with a previously selected pendamping row, `choicesDirty` initializes to `true` so the cleaned state can be saved.
3. **Duplicate-NIP guard**: Selecting a row whose NIP is already selected on another row triggers the duplicate warning and blocks double-selection (both single click and "Select All").
4. **Unsaved choices lock**: `generateDocuments`, `generateAppendix`, and `exportMonitoring` remain disabled while `choicesDirty === true`.
5. **Upload saves fields first**: `uploadWorkbook` persists current `fields` via `updatePelantikanAgenda` before uploading the Excel file, then refreshes the agenda and resets `choices`, `excludedDocumentKeys`, and `choicesDirty`.
6. **Standardized `all_sheets` workflow**: Remove legacy `workflowMode === 'single_sheet'` UI branches and always render the 4-strategy selector (`all_sheets`, `selected_sheets`, `isolated_sheets`, `single_sheet`) using `uploadPelantikanExcelWithStrategy`. (Note: the `single_sheet` *import strategy* inside `all_sheets` remains available for choosing one sheet from a workbook; only the legacy `workflow_mode === 'single_sheet'` UI branch is removed.)

---

## 3. Incremental Execution Phases

Each phase leaves the repository in a green, shippable state passing `tsc --noEmit`, `npm run lint`, `npm run test`, and `npm run build`.

### Phase 1 — Domain API Split & Pure Utilities
1. Extract `downloadBlob` into `frontend/src/services/api/download.ts`.
2. Create `frontend/src/services/api/pelantikan.ts` and export from `services/api/index.ts`; re-export in `services/api.ts`.
3. Create `features/pelantikan/types.ts` and pure utility modules:
   - `utils/pelantikanHelpers.ts`
   - `utils/pelantikanGrouping.ts`
   - `utils/rosterColumns.ts`
4. Add unit tests in `features/pelantikan/__tests__/pelantikanHelpers.test.ts`.
5. Run quality gates (`tsc`, `lint`, `test`).

### Phase 2 — Custom Hooks Extraction
1. Implement the 5 hooks under `features/pelantikan/hooks/`:
   - `useRosterColumnResize.ts`
   - `usePelantikanAgenda.ts`
   - `usePelantikanWorkbook.ts`
   - `usePelantikanSelection.ts`
   - `usePelantikanDocuments.ts`
2. Ensure all API calls inside hooks import from `services/api/pelantikan` (not the legacy monolith).

### Phase 3 — UI Components Extraction (≤ 250 lines each)
1. Extract leaf & form components: `PelantikanGuardState`, `PelantikanHeader`, `AgendaFieldsForm`, `AgendaDetailCard`, `ColumnResizeHandle`.
2. Extract history view: `AgendaHistoryCard`, `AgendaHistoryList`.
3. Extract workbook upload: `WorkbookUploadCard`.
4. Extract roster view: `RosterToolbar`, `RosterTableRow`, `RosterTable`, `RosterSection` (and wire existing `MobilePelantikanCards` cleanly).
5. Extract modals: `CreateAgendaModal`, `DocumentPreviewModal`.
6. Assemble `PelantikanWorkspace.tsx` and `features/pelantikan/index.ts`.
7. Slim `frontend/src/pages/PelantikanAgendaPage.tsx` down to a ~35-line route shell.

### Phase 4 — Integration Tests & Verification
1. Add Vitest + React Testing Library integration suites:
   - `AgendaHistoryList.test.tsx`
   - `PelantikanDetailWorkspace.test.tsx`
   - `DocumentPreviewModal.test.tsx`
2. Verify all `.tsx` files under `frontend/src/pages/PelantikanAgendaPage.tsx` and `frontend/src/features/pelantikan/` are **≤ 250 lines**.
3. Run full CI verification suite:
   - `cd frontend && npx tsc --noEmit`
   - `cd frontend && npm run lint`
   - `cd frontend && npm run test`
   - `cd frontend && npm run build`
   - `cd backend && pytest` (sanity check)

---

## 4. Acceptance Criteria (Definition of Done)

- [ ] `frontend/src/pages/PelantikanAgendaPage.tsx` is a thin route shell (< 50 lines) with zero direct API calls or state orchestration.
- [ ] Every `.tsx` file in `frontend/src/features/pelantikan/` is strictly **≤ 250 lines** with zero `oxlint` Fast Refresh warnings.
- [ ] All pelantikan HTTP/download calls live in `frontend/src/services/api/pelantikan.ts` (re-exported via `services/api/index.ts` and `services/api.ts`).
- [ ] Pure helper unit tests and React Testing Library integration tests cover history, create/edit/delete, workbook upload strategies, roster filtering/selection/duplicate-NIP guard, Lite View, document preview exclusions, exports, and read-only (`canEdit = false`) states.
- [ ] Zero regressions in `tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`, and `pytest`.

---

## 5. Confirmed Decisions

1. **Native browser dialogs (`window.alert` / `window.confirm`)**: **Keep as-is** for strict 1:1 behavioral parity during the refactor (duplicate NIP alerts, delete agenda confirmations, cancel-edit confirmation).
2. **Legacy `single_sheet` workflow mode**: **Remove `single_sheet` UI branches** and standardize the frontend on `all_sheets` only (always using `uploadPelantikanExcelWithStrategy` and the 4-option import strategy dropdown, which still includes the `single_sheet` strategy option).
3. **Scope**: **Frontend + domain API split (`services/api/pelantikan.ts`) + Vitest/RTL tests only**; backend remains untouched.
