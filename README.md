# PBN Cleaner

A full-stack modular web application for PBN data cleaning and analytics. The web application is named MPK Workspace; PBN Cleaner remains the project and repository name.

Current web update: **2.0** — [Web update notes 2.x](./Update%20Notes/Update%20Notes%202.x.md). All earlier 1.x Web and Desktop releases (1.1.0–1.7.3) are archived in [Update Notes 1.x](./Update%20Notes/Update%20Notes%201.x.md). The desktop release status is documented separately; this update does not claim an unrelated desktop build.

## Features

| Feature | Status | Description |
|---|---|---|
| **PBN Analytics** | ✅ Live | Upload, clean, and export PBN datasets with multiple cleaning modes |
| **Duplicate Removal** | ✅ Live | Select columns as unique key; deduplication with stats |
| **Column Management** | ✅ Live | Hide/remove columns; inline rename with preview table |
| **Export** | ✅ Live | Download as `.csv` or `.xlsx` |
| **Insight Hub** | ✅ Live | PBN Open + Edu + HB employee analytics, database retirement/rotation outlook, 38-province ABK standardization & **Zona Unit** map (`Perintis`/`Berkembang`/`Mapan`/`Strategis`) with global/map Zona filters, region cross-filtering, dark/light PNG export, unit active/inactive toggles, integrated database-backed **Simulasi Mutasi**, **Estimasi Biaya Mutasi** (unit-to-unit flight/train/car cost estimator with interactive route map, cache-first SerpApi pricing, `>7d` stale warnings, saved cache viewer, session history/restore, and custom land/SBM caps), and role-gated custom dataset download (Level 2+) |
| **Analisis Kinerja DJPb (web)** | ✅ Live | Quarter-specific performance dashboards, comparisons, records, and exports |
| **Manajemen Plt./Plh.** | ✅ Live | Position-monitoring records, notifications, employee lookup, and Excel export |
| **Generate ND Undangan Pelantikan (web)** | ✅ Live | Multi-sheet agenda workflow, employee matching, previews, selective document downloads, and appendix generation |
| **Analisis Mutasi/Promosi (Experimental)** | ✅ Live | Administrator and Pengawas workspaces, persisted dataset uploads, NIP lookup, category enrichment, and Talent Finder |
| **Fragment Petikan (Experimental)** | ✅ Live | Split large text-based PDFs into named page fragments and download them as a ZIP |
| **Bahan Pendukung MPK** | ✅ Live | Versioned external-document links, cluster filters, archive/restore, and optional high-security encryption |
| **Penyusunan Kandidat** | ✅ Live | Employee consideration workspaces and PowerPoint profile generation |
| **Summary PDF by Groq** | ✅ Live | Upload selectable-text PDFs and generate downloadable Markdown summaries |
| **Template Studio** | ✅ Live | Admin template-slot management, OOXML inspection, version upload/activation/rollback, preview/download, and reset to bundled default |
| **Accounts and Menu Access** | ✅ Live | Guest/User/Admin/Super Admin/God User roles, sessions, and configurable menu View/Edit levels |

## Tech Stack

**Frontend:** React 19 · Vite · TypeScript · Tailwind CSS v3 · React Router v7 · TanStack Table · Axios · Vitest · React Testing Library · oxlint

**Backend:** Python 3.11+ · FastAPI · SQLAlchemy · Pydantic · Pandas · openpyxl · Groq · pwdlib/Argon2 · cryptography/Fernet · Uvicorn

**Deployment:** Windows batch scripts · PowerShell · Local or intranet hosting

## Project Structure

```
Project PBNCleaner/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload.py          # POST /upload
│   │   │   ├── cleaning.py        # POST /clean/*
│   │   │   ├── dataset.py         # GET /dataset/:id, GET /export/*
│   │   │   ├── auth.py            # Login, session, preferences, and admin account/DB APIs
│   │   │   ├── menu_access.py     # Role-based menu View/Edit policies
│   │   │   ├── insights.py        # Uploaded-dataset PBN dashboard API
│   │   │   ├── insights_beta.py   # Database-backed Insight Hub API
│   │   │   ├── unit_standards.py  # ABK unit standards & Zona management
│   │   │   ├── abk_mutation_simulations.py # Insight Hub Simulasi Mutasi API
│   │   │   ├── flight_estimate.py # Insight Hub Estimasi Biaya Mutasi API
│   │   │   ├── performance_kinerja.py # Analisis Kinerja DJPb API
│   │   │   ├── pelantikan_agenda.py # Generate ND Undangan Pelantikan API
│   │   │   ├── plt_plh.py         # Manajemen Plt./Plh. API
│   │   │   ├── mutation_analysis.py # Analisis Mutasi/Promosi & Talent Finder API
│   │   │   ├── candidate_preparation.py # Penyusunan Kandidat API
│   │   │   ├── fragment_petikan.py # PDF splitting & ZIP export API
│   │   │   ├── pdf_summary.py     # Groq PDF summary API
│   │   │   ├── mpk_documents.py   # MPK document and version library
│   │   │   ├── templates.py       # No-Code Template Studio admin API
│   │   │   ├── chat.py            # Authenticated Groq chat assistant
│   │   │   ├── feedback.py        # User feedback & Admin inbox
│   │   │   └── stored_datasets.py # Stored dataset run management
│   │   ├── cleaners/
│   │   │   ├── pbn.py             # PBN Open mode
│   │   │   ├── pbn_edu.py         # PBN Open + Edu mode
│   │   │   ├── pbn_edu_hb.py      # PBN Open + Edu + HB mode
│   │   │   ├── sitasi_esiii.py    # Sitasi Es.III mode
│   │   │   └── sitasi_esiv.py     # Sitasi Es.IV mode
│   │   ├── services/
│   │   │   ├── auth_service.py              # Account, session, role, and password handling
│   │   │   ├── mpk_document_service.py      # MPK document versions and mutation authorization
│   │   │   ├── mpk_security.py              # Fernet link encryption/decryption
│   │   │   ├── chat_service.py              # Groq chat assistant integration
│   │   │   ├── cleaning_recommendation_service.py # Suggests the appropriate cleaning mode
│   │   │   ├── dataset_service.py           # DataFrame parsing, cleaning, and export
│   │   │   ├── feedback_service.py          # User feedback and Admin inbox persistence
│   │   │   ├── history_service.py           # Cleaning history recording and retrieval
│   │   │   ├── kinerja/                     # Performance Kinerja workflows
│   │   │   │   ├── cache.py                 # Dashboard cache
│   │   │   │   ├── common.py                # Shared calculations and constants
│   │   │   │   ├── corrections.py           # Manual and E-PRIDE corrections
│   │   │   │   ├── dashboard.py             # Dashboard aggregation
│   │   │   │   ├── exports.py               # Workbook exports
│   │   │   │   ├── record_data.py           # Record-data ranges and filters
│   │   │   │   ├── record_management.py     # Record management & batch updates
│   │   │   │   ├── records.py               # Record queries and insights
│   │   │   │   ├── report.py                # Executive report aggregation
│   │   │   │   ├── report_pptx.py           # Executive report PPTX generation
│   │   │   │   └── uploads.py               # Upload validation and replacement
│   │   │   ├── menu_access_service.py       # Menu-level role policies
│   │   │   ├── pbn_dashboard_service.py     # PBN dashboard analytics
│   │   │   ├── pbnopen_import_service.py    # PBN Open and employee-table maintenance
│   │   │   ├── pelantikan_agenda/           # Pelantikan agenda workflows
│   │   │   │   ├── agendas.py               # Agenda persistence and serialization
│   │   │   │   ├── common.py                # Shared lookup and formatting helpers
│   │   │   │   ├── documents.py             # DOCX template generation
│   │   │   │   ├── exports.py               # Workbook, DOCX, and ZIP exports
│   │   │   │   └── roster.py                # Roster import and employee matching
│   │   │   ├── plt_plh_service.py           # PLT/PLH monitoring and documents
│   │   │   ├── powerpoint_service.py        # Sitasi presentation generation
│   │   │   ├── template_studio/             # Registry, OOXML inspector, storage, lifecycle, and preview
│   │   │   ├── flight_estimate/             # Airport resolver, SerpApi cache-first pricing, and history
│   │   │   └── stored_dataset_service.py    # Persistent original and cleaned dataset files
│   │   ├── schemas/
│   │   │   └── dataset.py         # Pydantic models
│   │   └── storage/
│   │       └── dataset_store.py   # In-memory store
│   ├── sql/                       # Sequential MySQL DDL scripts (001_ through 012_)
│   ├── main.py                    # FastAPI app entry
│   ├── run_server.py              # Uvicorn launcher with port detection
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── pages/                 # React Router route shells & pages
│       │   ├── LandingPage.tsx            # / route (thin shell -> features/landing/)
│       │   ├── AnalyticsPage.tsx          # /pbn-analytics route
│       │   ├── InsightHubPage.tsx         # /insights route
│       │   ├── PerformanceAnalysisPage.tsx # /analisis-kinerja (thin shell -> features/performance/)
│       │   ├── PelantikanAgendaPage.tsx   # /undangan-pelantikan (thin shell -> features/pelantikan/)
│       │   ├── PltPlhManagementPage.tsx   # /manajemen-plt-plh route
│       │   ├── MutationAnalysisPage.tsx   # /analisis-mutasi route
│       │   ├── CandidatePreparationPage.tsx # /penyusunan-kandidat route
│       │   ├── FragmentPetikanPage.tsx    # /fragment-petikan route
│       │   ├── PdfSummaryPage.tsx         # /summary-pdf-groq route
│       │   ├── MpkDocumentPage.tsx        # /bahan-pendukung-mpk route
│       │   ├── AdminPage.tsx              # /admin route
│       │   └── LoginPage.tsx              # /login route
│       ├── features/              # Domain-scoped UI, hooks, utils, and Vitest specs
│       │   ├── landing/           # LandingPage modules & tests
│       │   ├── pelantikan/        # PelantikanWorkspace, 6 hooks, 15 components, utils & 5 test suites
│       │   ├── performance/       # Analisis Kinerja feature modules, API & tests
│       │   ├── templates/         # TemplateStudioTab, components, hooks & tests
│       │   ├── flight_estimate/   # FlightEstimateTab, route map, hooks & tests
│       │   ├── insight/           # Mobile cards & Simulasi Mutasi modules
│       │   ├── upload/            # UploadZone & StoredRuns
│       │   └── cleaning/          # DataTable, ColumnManager, DuplicateRemover
│       ├── hooks/
│       │   ├── useDataset.ts      # Dataset cleaning state & API calls
│       │   ├── useInsightHub.ts   # Insight Hub state & caching
│       │   └── useViewport.ts     # Responsive mobile/desktop detection
│       ├── services/
│       │   ├── api/               # Domain-split API clients (client, download, pelantikan, templates, flightEstimate)
│       │   └── api.ts             # Legacy monolith (being incrementally split into services/api/)
│       ├── types/
│       │   └── index.ts           # TypeScript interfaces
│       ├── components/
│       │   ├── AppToolbar.tsx     # Clock, theme switcher, diagnostics, and tools
│       │   ├── ChatWidget.tsx     # Authenticated Groq chat assistant
│       │   ├── FeedbackWidget.tsx # Menu-tagged feedback form
│       │   ├── ErrorBanner.tsx
│       │   └── Spinner.tsx
│       ├── App.tsx                # React Router setup & route guards
│       └── main.tsx               # BrowserRouter wrapper
│
├── docs/                          # Architecture guardrails (CLAUDE.md, ARCHITECTURE.md) & domain plans
├── config.json                    # Centralized config (host: "auto", ports, CORS)
├── resolve-network-config.ps1     # Active LAN/Wi-Fi host & CORS resolver
├── setup-developer.bat            # One-time Windows developer setup
├── run-app-testing.bat            # Local dev launcher
├── run-app.bat                    # Network deployment launcher
├── deploy-windows.ps1             # Environment setup
└── serve-frontend.ps1             # Frontend server for production
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 22.12+

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run_server.py              # Finds free port starting from 8000
```

API docs available at: http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

App available at: http://localhost:5173 with live routing

### 3. Network Deployment

Network deployment auto-detects the active Wi-Fi/LAN IPv4 address by default via `resolve-network-config.ps1` (`"host": "auto"`). To pin a DNS hostname or reserved IP, replace `"auto"` in `config.json`:

```json
{
  "host": "auto",
  "backend_port": 8000,
  "frontend_port": 8081,
  "cors_origins": [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:8081",
    "http://127.0.0.1:8081"
  ]
}
```

Then run from project root:

```bash
# One-click local dev
run-app-testing.bat

# One-click network deployment
run-app.bat
```

## Routing

The app uses **React Router v7** for URL-based navigation:

| Route | Component | Description |
|---|---|---|
| `/` | LandingPage | Feature selector with cards for each module |
| `/pbn-analytics` | AnalyticsPage | PBN dataset cleaning (active) |
| `/insights` | InsightHubPage | Canonical employee analytics with Overview, Proyeksi Pensiun, Standardisasi Unit, Estimasi Biaya Mutasi, and Download Data tabs |
| `/insights-beta` | Redirect | Legacy route redirect to `/insights` |
| `/analisis-kinerja` | PerformanceAnalysisPage | Kinerja DJPb analysis, records, dashboard, and corrections |
| `/undangan-pelantikan` | PelantikanAgendaPage | Standardized multi-sheet agenda workflow and agenda history |
| `/undangan-pelantikan/:agendaId` | PelantikanAgendaPage | Resume or manage a saved Pelantikan agenda |
| `/undangan-pelantikan-experimental` | Redirect | Legacy redirect to `/undangan-pelantikan` (including `/:agendaId`) |
| `/manajemen-plt-plh` | PltPlhManagementPage | Alternate-management monitoring and document workflows |
| `/analisis-mutasi` | MutationAnalysisPage | Experimental Administrator/Pengawas mutation analysis and Talent Finder |
| `/fragment-petikan` | FragmentPetikanPage | Experimental PDF splitting and ZIP download |
| `/penyusunan-kandidat` | CandidatePreparationPage | Candidate workspaces and profile PPTX generation |
| `/summary-pdf-groq` | PdfSummaryPage | Text-PDF summarization with Groq |
| `/bahan-pendukung-mpk` | MpkDocumentPage | Versioned MPK document-link library |
| `/admin` | AdminPage | Accounts, feedback, menu access, and database maintenance |
| `/login` | LoginPage | Login, registration, and Guest entry |

Users can bookmark routes or share URLs directly to jump into any feature.

The frontend reads `VITE_API_URL` (default: `http://localhost:8000`).

To override, edit `frontend/.env` or `frontend/.env.production`:

```env
VITE_API_URL=http://localhost:8000
```

## API Reference

| Method | Path | Description |
|---|---|---|
| `POST` | `/upload` | Upload a CSV or Excel file |
| `POST` | `/clean/remove-columns` | Remove unwanted columns |
| `POST` | `/clean/rename-columns` | Rename columns |
| `POST` | `/clean/remove-duplicates` | Remove duplicate rows |
| `GET` | `/clean/history/{id}` | Fetch cleaning history entries for a dataset |
| `GET` | `/dataset/{id}` | Fetch current dataset preview |
| `GET` | `/export/csv/{id}` | Download as CSV |
| `GET` | `/export/excel/{id}` | Download as Excel |
| `POST` | `/mutation-analysis/lookup-nips` | Match employee NIPs with `dt_employee` |
| `POST` | `/mutation-analysis/workspaces/{id}/dataset/analyze` | Apply workspace-specific category and tenure enrichment |
| `PUT` | `/mutation-analysis/workspaces/{id}/categories` | Save manual Kategori selections |
| `GET` | `/mutation-analysis/talent-finder/filter-options` | Load Eselon and rumpun filter options |
| `POST` | `/mutation-analysis/talent-finder/count` | Count employees matching Talent Finder filters |
| `POST` | `/mutation-analysis/talent-finder/search` | Fetch paginated and sortable Talent Finder results |
| `POST` | `/fragment-petikan/split` | Split a PDF by page count, mine fragment names, and return a ZIP |
| `GET` | `/mpk-documents` | List and filter MPK document/version records |
| `POST` | `/mpk-documents` | Create a new document as `v1` |
| `POST` | `/mpk-documents/versions` | Create the next version from an existing document |
| `PUT` | `/mpk-documents/{id}` | Edit one selected version |
| `POST` | `/mpk-documents/{id}/open` | Verify a high-security password and temporarily return a decrypted link |
| `POST` | `/mpk-documents/{id}/refresh` | Set Last Updates to the current date |
| `POST` | `/mpk-documents/{id}/archive` | Archive the document and all of its versions |
| `POST` | `/mpk-documents/{id}/restore` | Restore the document and all of its versions |
| `DELETE` | `/mpk-documents/{id}` | Delete one version and renumber surviving versions |
| `DELETE` | `/mpk-documents/{id}/permanent` | Permanently delete an archived document and all versions |

## Analisis Mutasi/Promosi

The Experimental Mutasi/Promosi module is available under `/analisis-mutasi`. It separates Administrator and Pengawas workspaces and keeps each workspace tied to its own uploaded dataset.

### Data Load

- Persistently uploads and restores CSV or Excel datasets.
- Cleans Administrator data with Sitasi Es.III logic and Pengawas data with Sitasi Es.IV logic.
- Looks up NIPs against `pbncleaner.dt_employee`.
- Enriches the `Kategori` column using workspace-specific Eselon rules.
- Allows manual dropdown correction of `Kategori` values for both workspace types.
- Replaces the old TMT position field with `Masa Jabatan` in `X Tahun Y Bulan` format.

Automatic Kategori mappings:

| Workspace | Eselon IDs | Category |
|---|---|---|
| Administrator | 11, 3 | Mutasi |
| Administrator | 4, 5, 6 | Promosi |
| Administrator | 2 | Demosi |
| Pengawas | 4 | Mutasi |
| Pengawas | 6 | Perpindahan dari Fungsional |
| Pengawas | 5, 7, 8, 9, 10 | Promosi |
| Pengawas | 1, 2, 3, 11 | Demosi |

Unmatched or unmapped employees remain `Pilih/Unidentified` until corrected manually.

### Talent Finder

Talent Finder searches `dt_employee` directly and does not require an uploaded CSV or Excel file. It supports checkbox filters for Eselon and Rumpun, plus a name filter.

The result table is paginated and sortable. It includes:

- Nama
- Eselon
- Usia
- Jabatan
- Pendidikan
- Jurusan
- Universitas/Sekolah Tinggi
- Lama Eselon
- Lama Jabatan
- Homebase

The interface counts matching IDs before explicitly loading result rows, and each header can toggle ascending or descending sorting.

## Fragment Petikan

The experimental `/fragment-petikan` module accepts PDF files up to 100 MB. Choose any positive number of pages per fragment, optionally skip page numbers/ranges such as `1,3-5`, and set the start/end text markers used to mine the output name. Defaults are `Sdr.` and `(NIP`.

The first matching name in each fragment is sanitized and used in a numbered filename such as `1_Nama_Petikan.pdf`. Duplicate names receive a sequence suffix; fragments without a match use `Tanpa Nama`. The resulting PDFs download together as a ZIP. Text extraction requires selectable PDF text; scanned image-only PDFs are not OCR-processed.

## Bahan Pendukung MPK

Bahan Pendukung MPK stores external links rather than uploaded document files. A new document starts as `v1`; Version Control creates independent `v2`, `v3`, and later rows linked to the same base document.

### Version behavior

- Version creation copies Name, Description, Cluster, and security mode from the source.
- Version creation allows a new Document Link and manually entered Last Updates date.
- Editing updates only the selected version row.
- Deleting a version removes it and renumbers surviving versions.
- Deleting `v1` promotes the oldest surviving version to the base record and rebinds the remaining versions.
- Archive and Restore operate on the complete document group.
- Permanent deletion is available only after the group is archived.
- Each row has a refresh button that sets Last Updates to the current date.

### Normal and High Security modes

Normal mode stores the external link without an MPK password.

High Security Encryption adds:

- matching Password and Confirm Password fields;
- an Argon2 password hash, which is never returned or shown as plaintext;
- reversible link encryption at rest;
- a password prompt before **Buka** returns the document link;
- password checks on edit, version creation, refresh, delete, archive, restore, and permanent deletion.

The password does not derive the encryption key; the link remains encrypted by the server key. Set `MPK_DOCUMENT_ENCRYPTION_KEY` in `backend/.env` to a stable, backed-up secret. If the key is omitted, the application derives a fallback key from database configuration. If the key is changed or lost, existing encrypted links cannot be decrypted. If an MPK document password is forgotten, it cannot be recovered or displayed; delete and recreate the record instead.

Account passwords are also Argon2-hashed. The web session policy is enforced by both route dependencies and the menu View/Edit policy configuration. Protected MPK mutations remain denied even if called directly through the API without the current MPK password.

## MySQL Setup (Cleaning History)

Cleaning operations are now written to MySQL in `cleaning_history`.

1. Create a `.env` file in `backend/` based on `backend/.env.example`.
2. Set either:
  - `CLEANING_DB_URL=mysql+pymysql://user:password@host:3306/pbncleaner`
  - or individual `MYSQL_*` variables.
3. Set `MPK_DOCUMENT_ENCRYPTION_KEY` to a stable, backed-up secret for production. Back it up separately from the database. Optionally set `SERPAPI_API_KEY` for live Google Flights lookups in **Insight Hub → Estimasi Biaya Mutasi** (free tier: 250/month; falls back to distance estimates when unset).
4. Run SQL bootstrap:

```bash
mysql -u <user> -p < backend/sql/001_create_cleaning_history.sql
```

5. Start backend normally. On startup, SQLAlchemy tables are created if missing and supported migrations are applied.

### Example: Upload

```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@data.csv"
```

Response:
```json
{
  "dataset_id": "uuid",
  "columns": ["Name", "Email", "Notes"],
  "rows": [...],
  "row_count": 1000,
  "column_count": 3
}
```

### Example: Remove Columns

```bash
curl -X POST http://localhost:8000/clean/remove-columns \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "columns_to_keep": ["Name", "Email"]}'
```

### Example: Rename Columns

```bash
curl -X POST http://localhost:8000/clean/rename-columns \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "rename_map": {"Customer Name": "customer_name"}}'
```

### Example: Remove Duplicates

```bash
curl -X POST http://localhost:8000/clean/remove-duplicates \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "columns": ["Email"]}'
```

Response includes stats:
```json
{
  "original_rows": 1000,
  "removed_rows": 150,
  "remaining_rows": 850,
  "preview": {...}
}
```

## Architecture Notes

### In-Memory Storage

General cleaning datasets are cached in a Python dict keyed by UUID. Cleaning history, performance periods, agendas, monitoring records, candidate workspaces, MPK document versions, accounts/sessions/preferences, and feedback use MySQL/MariaDB persistence.

The in-memory cache means:

- Cleaning uploads and previews are lost on backend restart
- Persistent modules require the configured MySQL/MariaDB database
- LAN/internal deployments need database, encryption-key, and file-storage backups

For persistence, swap `DatasetStore` (`app/storage/dataset_store.py`) with a Redis or database-backed implementation — the service layer is fully decoupled from storage.

### Future Expansion

The architecture supports new modules through React pages, FastAPI routers, Pydantic schemas, SQLAlchemy models/services, and the existing menu View/Edit policy system.

For MPK encryption deployments, back up `MPK_DOCUMENT_ENCRYPTION_KEY` separately from the database. Account passwords and MPK document passwords use Argon2 through `pwdlib`; they are not designed to be recovered or displayed after hashing.

## Production Build

```bash
# Frontend
cd frontend && npm run build        # outputs to frontend/dist/

# Backend (production server)
cd backend
python .\run_server.py
```

For internal network hosting, you can serve the built frontend from the project root with:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve-frontend.ps1
```

For containerization, add a `Dockerfile` per service and a `docker-compose.yml` at the root.
