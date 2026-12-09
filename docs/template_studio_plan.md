# No-Code Template Studio — Technical Architecture & Implementation Plan

> **Status:** Design Specification (Pre-Implementation)  
> **Target Repository:** PBN-Auto / MPK Workspace (`Project PBNCleaner`)  
> **Scope:** Backend registry, persistence, storage/fallback, OOXML inspection & security, sample render preview, and Admin API/TypeScript contracts.

---

## Architectural Alignment (`ARCHITECTURE.md` & `CLAUDE.md`)

When implemented, this feature must strictly adhere to repository guardrails:

- **Backend layering (`backend/app/`)**:
  - `app/api/templates.py` — Thin FastAPI router with `require_menu_access("admin", ...)` and `get_current_user` / `get_super_admin` guards only.
  - `app/services/template_studio/` — Focused service modules (`registry.py`, `inspector.py`, `storage.py`, `preview.py`, `manager.py`) owning OOXML validation, storage resolution, dummy rendering, and transactional version management.
  - `app/models/template_version.py` — SQLAlchemy ORM model registered in `app/history_db.py`.
  - `app/schemas/template_studio.py` — Pydantic v2 request/response contracts.
  - `backend/sql/009_create_template_studio.sql` — Next strictly sequential SQL DDL script after `008_add_unit_is_active.sql`.
- **Frontend layering (`frontend/src/`)**:
  - Domain API module at `frontend/src/services/api/templates.ts` (never add new endpoints to monolithic `frontend/src/services/api.ts`).
  - Feature module under `frontend/src/features/templates/` (`components/`, `hooks/`, `utils/`, `types.ts`, `__tests__/`), with every `.tsx` file kept strictly under **250 lines**.
  - Vitest + React Testing Library specs covering slot listing, upload inspection feedback, preview download, version activation, and reset-to-default flows.

---

## 1. Template Slot Registry

A complete filesystem audit of `backend/templates/` identified **9 active `.pptx` / `.docx` output templates** across 3 backend consumer services.

> **Out of Scope:** Files under `backend/templates/verification/*.xlsx` (`input_PBN Open.xlsx`, `input_PBN Open + Edu+HB.xlsx`, `input_sitasi_esIII.xlsx`, `input_sitasi_esIV.xlsx`) are Excel verification input fixtures, not `.docx`/`.pptx` document templates, and are excluded from the Template Studio registry.

### 1.1 Master Slot Inventory

| `slot_key` | Format | Bundled Default Path (relative to `backend/`) | Consumer Service & Function(s) | Upstream API Route(s) |
| :--- | :---: | :--- | :--- | :--- |
| `sitasi_es3_standard` | `.pptx` | `templates/template.pptx` | `app/services/powerpoint_service.py` → `build_sitasi_profiles(mode="Sitasi Es.III", template_variant="standard")` | `GET/POST /export/powerpoint/{dataset_id}` |
| `sitasi_es3_three_row` | `.pptx` | `templates/template_3 Row.pptx` | `app/services/powerpoint_service.py` → `build_sitasi_profiles(mode="Sitasi Es.III", template_variant="three-row")` | `GET/POST /export/powerpoint/{dataset_id}` |
| `sitasi_es4` | `.pptx` | `templates/template_es4.pptx` | `app/services/powerpoint_service.py` → `build_sitasi_profiles(mode="Sitasi Es.IV")` | `GET/POST /export/powerpoint/{dataset_id}` |
| `baperjakat_combined` | `.pptx` | `templates/combined_tempalate.pptx` *(legacy filename preserved)* | `app/services/powerpoint_service.py` → `build_baperjakat_profiles(...)` | `POST /export/powerpoint/baperjakat/{dataset_id}` |
| `candidate_profile_single` | `.pptx` | `templates/profile/profile_template_single.pptx` | `app/services/candidate_preparation_service.py` → `build_single_profile(...)`, `build_single_profiles(...)` | `POST /candidate-preparation/workspaces/{id}/export/single` |
| `candidate_profile_batch` | `.pptx` | `templates/profile/profile_template_batch.pptx` | `app/services/candidate_preparation_service.py` → `build_batch_profiles(...)` | `POST /candidate-preparation/workspaces/{id}/export/batch` |
| `pelantikan_nd_daring` | `.docx` | `templates/undangan_pelantikan/template_pelantikan_daring.docx` | `app/services/pelantikan_agenda/documents.py` → `build_agenda_docx(..., modality="daring")` | `POST /pelantikan-agendas/{id}/documents` (via `exports.py`) |
| `pelantikan_nd_luring` | `.docx` | `templates/undangan_pelantikan/template_pelantikan_luring.docx` | `app/services/pelantikan_agenda/documents.py` → `build_agenda_docx(..., modality="luring")` | `POST /pelantikan-agendas/{id}/documents` (via `exports.py`) |
| `pelantikan_lampiran_pengantar` | `.docx` | `templates/undangan_pelantikan/template_lampiran_pengantar.docx` | `app/services/pelantikan_agenda/documents.py` → `generate_lampiran_pengantar_docx(...)` | `POST /pelantikan-agendas/{id}/appendix` |

---

### 1.2 Detailed Structural & Placeholder Contracts per Slot

#### A. PowerPoint Table-Based Slots (`powerpoint_service.py`)

1. **`sitasi_es3_standard`** (`backend/templates/template.pptx`)
   - **Slides:** Exactly `1` starter slide (duplicated per page of records).
   - **Required Table Structure:**
     - Exactly `1` table shape on slide 1 (`_get_profile_table`).
     - Exactly `10` columns mapped by position to `ESIII_COLUMN_ALIASES`:
       1. `No` / `index`
       2. `Nama/NIP`
       3. `Usia (Th)` *(centered)*
       4. `Usia (Bl)` *(centered)*
       5. `Golongan` *(centered)*
       6. `Jabatan Saat Ini`
       7. `Lama Jab (Th)` *(centered)*
       8. `Lama Jab (Bl)` *(centered)*
       9. `Jabatan Baru`
       10. `Keterangan`
     - `3` merged header rows (`header_rows = 3`) + at least `1` data row (`>= 4` total rows; bundled default has `7` rows = `4` people per slide).
   - **Required Text Placeholders:** None (populated by table coordinates).
   - **Optional Elements:** A text-frame shape containing literal `"1"` (bundled: `Kotak Teks 75`, `shape_id=76`) updated per slide by `_set_slide_number`. If omitted, slide numbering is silently skipped (emits `warning`).

2. **`sitasi_es3_three_row`** (`backend/templates/template_3 Row.pptx`)
   - **Slides:** Exactly `1` starter slide.
   - **Required Table Structure:** Same as `sitasi_es3_standard` (`1` table, `10` columns, `3` header rows, `>= 4` total rows). Bundled default has `6` rows (`3` data rows per slide); emits a `warning` if total rows ≠ `6` (i.e., data rows ≠ `3`), since this slot specifically represents the 3-row variant.
   - **Optional Elements:** Text-frame shape containing `"1"` for slide page number.

3. **`sitasi_es4`** (`backend/templates/template_es4.pptx`)
   - **Slides:** Exactly `1` starter slide.
   - **Required Table Structure:**
     - Exactly `1` table shape on slide 1.
     - Exactly `8` columns mapped by position to `ESIV_COLUMN_ALIASES`:
       1. `No` / `index`
       2. `Nama/NIP`
       3. `Usia` *(centered)*
       4. `Golongan` *(centered)*
       5. `Jabatan Saat Ini`
       6. `TMT Jabatan Lama` *(centered)*
       7. `Jabatan Baru`
       8. `Homebase, Tour of Area`
     - `1` header row (`header_rows = 1`) + at least `1` data row (`>= 2` total rows; bundled default has `7` rows = `6` people per slide).
   - **Optional Elements:** Text-frame shape containing `"1"` for slide page number.

4. **`baperjakat_combined`** (`backend/templates/combined_tempalate.pptx`)
   - **Slides:** Exactly `2` starter slides:
     - **Slide 1 (`Mutasi`):** Exactly `1` table, `10` columns (`ESIII_COLUMN_ALIASES`), **exactly `7` rows** (`3` header rows + `4` data rows).
     - **Slide 2 (`Promosi`):** Exactly `1` table, `10` columns (`ESIII_COLUMN_ALIASES`), **exactly `6` rows** (`3` header rows + `3` data rows; column `0` also supports rotated `vert="vert270"` text for `Pendamping I` / `Pendamping II`).
   - **Required Text Placeholders:** None (populated by table coordinates).
   - **Optional Elements:** Slide 1 text shape containing `"1"` and Slide 2 text shape containing `"2"` for `_set_slide_number`.

---

#### B. PowerPoint Shape-ID Profile Slots (`candidate_preparation_service.py`)

5. **`candidate_profile_single`** (`backend/templates/profile/profile_template_single.pptx`)
   - **Slides:** Exactly `1` starter slide (duplicated per candidate in `build_single_profiles`).
   - **Required Shapes (looked up via `_get_shape(slide, shape_id)`, each must have `has_text_frame = True`):**
     - `shape_id = 8` — Slide title (`"Kandidat Pengisian Jabatan pada {target_jabatan}"`)
     - `shape_id = 11` — Candidate `nama`
     - `shape_id = 12` — Current position & Eselon II/III unit details (`_single_position_details`)
     - `shape_id = 13` — `gol`
     - `shape_id = 17` — Education summary (`pendidikan · jurusan · universitas`)
     - `shape_id = 20` — User `consideration` text
     - `shape_id = 22` — Up to 3 lines of `riwayat_jabatan`
   - **Optional Shapes:** `shape_id = 9` (`Foto` placeholder box) and static label shapes (`14, 15, 16, 18, 21, 23`).
   - **Authoring Caveat (Documented in UI):** Because `candidate_preparation_service.py` binds by OOXML `shape_id` (`p:cNvPr/@id`), users editing this template must **modify existing shapes in-place** (move/recolor/resize/change font) rather than deleting and recreating text boxes, which assigns new shape IDs. *(Phase 2 enhancement: support optional `{{token}}` resolution in `candidate_preparation_service.py` as a fallback when explicit `shape_id`s are absent.)*

6. **`candidate_profile_batch`** (`backend/templates/profile/profile_template_batch.pptx`)
   - **Slides:** Exactly `1` starter slide (2 candidate cards per slide; duplicated per `ceil(N / 2)` slides).
   - **Required Shapes (`has_text_frame = True`):**
     - Slide title: `shape_id = 8`
     - **Card 1 (`BATCH_PROFILE_SHAPES[0]`):** `39` (`nama`), `40` (`nip`), `41` (`jabatan`), `44` (`masa_kerja`), `48` (`pendidikan_pertimbangan`), `73` (`pangkat_gol`), `79` (`usia`), `80` (`nomor`)
     - **Card 2 (`BATCH_PROFILE_SHAPES[1]`):** `82` (`nama`), `83` (`nip`), `84` (`jabatan`), `88` (`masa_kerja`), `89` (`pendidikan_pertimbangan`), `93` (`pangkat_gol`), `98` (`usia`), `99` (`nomor`)
   - **Optional Formatting Optimization:** Shapes `48` and `89` preserve inline bold/regular split styling if they contain `>= 2` paragraphs each with `>= 2` runs (`_set_education_consideration_text`); otherwise the consumer falls back cleanly to plain 2-line text (emits informational note, not an error).

---

#### C. Word DOCX Slots (`pelantikan_agenda/documents.py`)

7. **`pelantikan_nd_daring`** (`backend/templates/undangan_pelantikan/template_pelantikan_daring.docx`)
8. **`pelantikan_nd_luring`** (`backend/templates/undangan_pelantikan/template_pelantikan_luring.docx`)
   - **Required Placeholders in `word/document.xml`:**
     - `(dt_employee.Unit Eselon II)` — Formal recipient (`Yth. ...`)
     - `(nomor_nd)` — Reference ND number from Sekjen
     - `(tanggal_nd)` — Formatted Indonesian date of reference ND
     - `(hari)` — Indonesian weekday of ceremony (`Senin`–`Minggu`)
     - `(tanggal)` — Formatted Indonesian date of ceremony
     - `(time)` — Ceremony time string
     - `(dresscode)` — Dresscode string
   - **Optional Placeholders (replaced by `build_agenda_docx` if present; absent in bundled default):**
     - `(level_jabatan)` — Job level label (`agenda.level_jabatan`)
   - **Preserved Pass-Through e-Office / Nadine Tokens (detected and reported, NOT replaced by PBN-Auto):**
     - `[@NomorND]` (present in `word/document.xml` and `word/header1.xml`)
     - `[@TanggalND]` (present in `word/document.xml` and `word/header1.xml`)
   - **Required Table Structure (`_find_roster_table` + `_populate_roster`):**
     - At least `1` table (`w:tbl`) whose first row (`w:tr[1]`) has `>= 3` cells whose normalized headers (`_normalize_column_name`) start with `["no", "namanip", "jabatansaatini"]`.
     - At least `2` rows (`1` header row + `>= 1` prototype data row that gets cloned/trimmed per employee).

9. **`pelantikan_lampiran_pengantar`** (`backend/templates/undangan_pelantikan/template_lampiran_pengantar.docx`)
   - **Required Placeholders:** None in `word/document.xml`.
   - **Preserved Pass-Through e-Office / Nadine Tokens:** `[@NomorND]`, `[@TanggalND]` in `word/header1.xml` (reported as informational/optional).
   - **Required Table Structure (`_find_roster_table` + `_populate_appendix_roster`):**
     - At least `1` table (`w:tbl`) whose first row has `>= 4` cells whose normalized headers equal `["no", "namanip", "jabatansaatini", "keterangan"]`.
     - At least `2` rows (`1` header row + `>= 1` prototype data row; populated with `No`, `Nama\nNIP`, `Jabatan`, and `Fisik`/`Virtual`).

---

## 2. Database Schema (`backend/sql/009_create_template_studio.sql`)

### 2.1 Conventions Alignment

Matching `backend/sql/001`–`008` and `backend/app/history_db.py`:
- Sequential prefix `009_` (immediately following `008_add_unit_is_active.sql`).
- `CREATE DATABASE IF NOT EXISTS pbncleaner` + `USE pbncleaner;` + `ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`.
- User attribution via `VARCHAR(80) NULL` with `FOREIGN KEY (...) REFERENCES users (`user`) ON DELETE SET NULL` (matching `007_create_user_feedback.sql`).
- Cross-dialect portability: MySQL/MariaDB in production and SQLite in `pytest`/`unittest`.
- **Single Active Version Invariant:** Guaranteed at the DB level across **both** MySQL/MariaDB and SQLite via a nullable unique sentinel column `active_slot_key VARCHAR(64) NULL UNIQUE`:
  - When `is_active = 1`, `active_slot_key` is set to `slot_key`.
  - When `is_active = 0`, `active_slot_key` is set to `NULL` (multiple `NULL`s are permitted in `UNIQUE` indexes on MySQL, MariaDB, and SQLite).
  - Combined with a transactional deactivation step inside `manager.py`, race conditions cannot leave two active versions for the same slot.

### 2.2 SQL DDL Specification (`backend/sql/009_create_template_studio.sql`)

```sql
-- Persistent versioned OOXML templates for No-Code Template Studio.
-- Run against the same MySQL database used by PBN Cleaner.
-- Fresh installs and upgrades are also reconciled by init_history_db() on startup.

CREATE DATABASE IF NOT EXISTS pbncleaner
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE pbncleaner;

CREATE TABLE IF NOT EXISTS template_versions (
  id INT NOT NULL AUTO_INCREMENT,
  slot_key VARCHAR(64) NOT NULL,
  version_number INT NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  stored_path VARCHAR(1024) NOT NULL,
  file_size_bytes BIGINT NOT NULL DEFAULT 0,
  sha256 CHAR(64) NOT NULL,
  detected_placeholders_json LONGTEXT NOT NULL,
  validation_report_json LONGTEXT NULL,
  validation_status VARCHAR(24) NOT NULL DEFAULT 'valid',
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  active_slot_key VARCHAR(64) NULL,
  notes TEXT NULL,
  uploaded_by VARCHAR(80) NULL,
  activated_by VARCHAR(80) NULL,
  activated_at TIMESTAMP NULL DEFAULT NULL,
  is_deleted TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_template_versions_slot_version (slot_key, version_number),
  UNIQUE KEY uq_template_versions_active_slot (active_slot_key),
  INDEX ix_template_versions_slot_active (slot_key, is_active, is_deleted),
  INDEX ix_template_versions_sha256 (slot_key, sha256),
  INDEX ix_template_versions_created_at (created_at),
  CONSTRAINT chk_template_versions_validation_status
    CHECK (validation_status IN ('valid', 'warning', 'invalid')),
  CONSTRAINT fk_template_versions_uploaded_by
    FOREIGN KEY (uploaded_by) REFERENCES users (`user`) ON DELETE SET NULL,
  CONSTRAINT fk_template_versions_activated_by
    FOREIGN KEY (activated_by) REFERENCES users (`user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS template_version_audit_logs (
  id INT NOT NULL AUTO_INCREMENT,
  slot_key VARCHAR(64) NOT NULL,
  version_id INT NULL,
  action VARCHAR(32) NOT NULL,
  actor_user VARCHAR(80) NULL,
  detail TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  INDEX ix_template_audit_slot_created (slot_key, created_at),
  CONSTRAINT fk_template_audit_version
    FOREIGN KEY (version_id) REFERENCES template_versions (id) ON DELETE SET NULL,
  CONSTRAINT fk_template_audit_actor
    FOREIGN KEY (actor_user) REFERENCES users (`user`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2.3 `history_db.py` Startup Migration Integration

In `backend/app/history_db.py:init_history_db()`:
1. Import `TemplateVersion` and `TemplateVersionAuditLog` from `app.models.template_version` prior to `Base.metadata.create_all(bind=engine)` so fresh installations and SQLite test databases automatically create both tables.
2. Add an idempotent schema-reconciliation guard (following the existing `inspect(engine).get_columns(...)` pattern in `history_db.py`) for future additive columns if needed.
3. No seed rows are inserted into `template_versions`; bundled defaults live strictly in git-tracked `backend/templates/` and are resolved automatically when no active DB row exists.

---

## 3. Storage & Fallback Strategy

### 3.1 Safe Local Storage Outside Git-Tracked `backend/templates/`

- **Git-tracked defaults (`backend/templates/`) are strictly read-only at runtime.** Template Studio never writes, overwrites, or deletes files inside `backend/templates/`.
- **Storage root resolution (`app/services/template_studio/storage.py`):**
  1. Primary: `TEMPLATE_STORAGE_ROOT` environment variable (documented in `backend/.env.example`, analogous to `DATASET_STORAGE_ROOT`).
  2. Default when unset: `<repo>/backend/local-data/templates` — `backend/local-data/` is already ignored in `.gitignore` (line 17), ensuring uploaded templates are never accidentally committed while working out-of-the-box in local dev and Windows deployments.
- **On-disk layout & path safety:**
  - `stored_path` in DB stores a **relative POSIX path** only:
    `<slot_key>/v<version_number>_<sha256[:12]>.<ext>` (e.g., `pelantikan_nd_daring/v3_9f4b2c1a8e0d.docx`).
  - User-supplied `original_filename` is **never** used in filesystem paths (only sanitized for metadata display and `Content-Disposition` headers).
  - Every disk read/write passes through `_resolve_template_storage_path(relative_path)` which calls `.resolve()` and enforces `candidate != root and root in candidate.parents` (identical to `stored_dataset_service._resolve_storage_path`), blocking path traversal.
- **Atomic writes & DB consistency:**
  - Write uploaded bytes to `<target>.tmp.<uuid4>` inside `<root>/<slot_key>/`, `fsync`, then `os.replace(tmp, target)`.
  - If `db.commit()` fails, roll back DB and unlink the newly written file (matching `stored_dataset_service.create_run`).
  - Deduplication note: if an upload's `sha256` matches an existing non-deleted version in the same slot, either allow creating a new version with a warning or reject duplicate upload (recommended: allow upload with `duplicate_of_version` warning metadata, or reject if identical to current active version to keep version history clean).

### 3.2 Resolution & Graceful Fallback Order

A single entry point `resolve_template(slot_key: str, db: Session | None = None) -> ResolvedTemplate` (returning `path: Path`, `source: Literal["custom", "bundled_default"]`, `version_id: int | None`, `version_number: int | None`) is used by all consumers:

```text
resolve_template(slot_key, db)
  │
  ├─ 1. Validate slot_key in TEMPLATE_SLOT_REGISTRY (else raise KeyError)
  ├─ 2. Resolve bundled default path: backend/templates/<default_rel_path>
  ├─ 3. If db is provided (or open short-lived read session via SessionLocal):
  │     Query active row:
  │       slot_key = :slot_key AND is_active = True AND is_deleted = False
  │       AND validation_status IN ('valid', 'warning')
  ├─ 4. If active row found:
  │     ├─ Resolve stored_path safely inside TEMPLATE_STORAGE_ROOT
  │     ├─ Verify file exists and is readable (.is_file())
  │     └─ If OK → return ResolvedTemplate(path=stored, source="custom", ...)
  │        If missing/unreadable/outside root →
  │          log WARNING ("Active template missing on disk; falling back to bundled default",
  │                       slot_key=..., version_id=...)
  │          and fall through to step 5
  └─ 5. Fallback: verify bundled default exists →
        return ResolvedTemplate(path=bundled_default, source="bundled_default", version_id=None, ...)
        (If bundled default itself is missing → raise FileNotFoundError, preserving existing behavior)
```

- **Zero-Breakage Consumer Wiring:**
  - `powerpoint_service.get_template_layout` / `build_baperjakat_profiles`: accept optional `template_path: Path | None = None` or resolve via `resolve_template(slot_key)`.
  - `candidate_preparation_service.build_single_profile` / `build_single_profiles` / `build_batch_profiles`: already accept `template_path: Path | None = None`! Simply default `selected_template = template_path or resolve_template(slot_key).path`.
  - `pelantikan_agenda/documents.py`: `build_agenda_docx` and `generate_lampiran_pengantar_docx` accept optional `template_path: Path | None = None`, defaulting to `resolve_template(slot_key).path`.
  - If MySQL is unreachable during a purely in-memory unit test or transient outage, `resolve_template` catches `SQLAlchemyError`, logs a warning, and returns the bundled default so existing unit tests and document generation never break.
- **Reset to Default:** Admin action `POST /api/templates/{slot_key}/reset-default` sets `is_active = False, active_slot_key = NULL` on the active row (preserving version history and files for future rollback) and writes an audit row (`action = "reset_default"`).

---

## 4. OOXML Inspection & Security Rules

All inspection runs strictly in-memory on `BytesIO(content)` using `zipfile.ZipFile`, `lxml.etree` (hardened), and `python-pptx` (all already present in `backend/requirements.txt` — no new dependencies required).

### 4.1 Pre-Parse Security Gate

Every upload (for `/inspect`, `/versions`, and `/preview`) must pass all checks in order before any XML is parsed:

| Check | Rule / Limit | Error Code |
| :--- | :--- | :---: |
| **Extension allowlist** | Must exactly match the target slot's expected extension (`.docx` or `.pptx`, case-insensitive). Rejects `.docm`, `.pptm`, `.dotx`, `.potx`, `.doc`, `.ppt`, `.zip`. | `415` / `422` |
| **Compressed upload limit** | Streamed read capped at `15 MB` (`15 * 1024 * 1024` bytes; read `MAX + 1` bytes like `api/dataset.py`). | `413` |
| **Magic bytes** | First 4 bytes must equal `b"PK\x03\x04"` (ZIP local file header). | `422` |
| **ZIP integrity** | `ZipFile(BytesIO(data)).testzip()` must return `None` (catches truncated/corrupt archives). | `422` |
| **ZipSlip path traversal** | Reject any archive member whose filename starts with `/`, `\`, contains `..` path segments, or contains Windows drive letters (`:`). | `422` |
| **ZIP-bomb / decompression limits** | Reject if: member count `> 500`, total declared uncompressed size `> 50 MB`, any single XML part uncompressed size `> 10 MB`, or actual streamed read exceeds those bounds (never trust `ZipInfo.file_size` blindly — enforce a byte counter during `zip.open(member).read(...)`!). Also reject compression ratio `> 100:1` for members whose uncompressed size exceeds `1 MB`. | `422` |
| **Required OOXML manifest** | Archive must contain `[Content_Types].xml`, `_rels/.rels`, and `word/document.xml` (`.docx`) or `ppt/presentation.xml` (`.pptx`). | `422` |
| **Macro & ActiveX prohibition** | Reject if archive contains any `vbaProject.bin`, `activeX/`, `oleObject`, or macro-enabled content type (`macroEnabled` in `[Content_Types].xml`). | `422` |
| **Hardened XML parser (XXE / Billion Laughs)** | All `lxml.etree` parsing must use a shared parser: `etree.XMLParser(resolve_entities=False, no_network=True, dtd_validation=False, load_dtd=False, huge_tree=False)`. Reject XML containing `<!DOCTYPE` or `<!ENTITY` declarations. | `422` |
| **External relationships check** | Scan all `*.rels` parts for `TargetMode="External"`. Allow benign `http://`/`https://` hyperlinks only with a `warning`; reject `file://`, UNC (`\\server\share`), or external `attachedTemplate` / `oleObject` relationships (`422`) to prevent NTLM hash leaks on Windows. | `422` / `warning` |

### 4.2 OOXML Content Scanning & Split-Run Reconstruction

Microsoft Word and PowerPoint routinely split a single placeholder like `(dt_employee.Unit Eselon II)` across multiple XML `<w:r><w:t>` or `<a:r><a:t>` runs due to spellcheck proofing tags (`w:proofErr`), revision IDs (`rsidR`), or partial formatting.

#### DOCX Scanning Algorithm
1. **Parts scanned:**
   - `word/document.xml` (primary body)
   - All `word/header*.xml` and `word/footer*.xml`
   - `word/footnotes.xml` and `word/endnotes.xml` (if present)
2. **Paragraph & nested-container traversal:**
   - Iterate every `w:p` element via `.findall(".//w:p", NS)` — this automatically covers top-level body paragraphs, table cells (`w:tbl//w:tc//w:p`), nested tables, and DrawingML/VML text boxes (`w:txbxContent//w:p`).
   - Concatenate all descendant `w:t` text nodes inside each `w:p`: `"".join(t.text or "" for t in p.findall(".//w:t", NS))` (treating `w:tab` as `\t` and `w:br` as `\n` so tokens never falsely merge across line breaks).
3. **Token extraction:**
   - Match all exact known tokens for the slot (required, optional, and preserved e-Office tokens `[@NomorND]` / `[@TanggalND]`) as well as generic placeholder patterns (`\([A-Za-z0-9_.\s-]+\)`, `\{\{[A-Za-z0-9_.-]+\}\}`, `\[@[A-Za-z0-9_]+\]`).
   - Record each detected token with its `location` (`body`, `table`, `header`, `footer`) and occurrence count.
4. **Table contract inspection:**
   - Scan every `w:tbl` in `word/document.xml`; extract normalized header row (`_normalize_column_name`) and row count (`len(w:tr)`).
   - Verify exact slot requirements (e.g., `["no", "namanip", "jabatansaatini"]` with `>= 2` rows for ND Daring/Luring; `["no", "namanip", "jabatansaatini", "keterangan"]` with `>= 2` rows for Lampiran Pengantar).

#### PPTX Scanning Algorithm
1. **Parts scanned:**
   - Open validated bytes via `Presentation(BytesIO(data))` (after pre-parse XML/ZIP checks pass) and also inspect raw slide XML parts (`ppt/slides/slide*.xml`) with hardened `lxml` parser.
2. **Recursive shape traversal (including nested grouped shapes):**
   - Recursively descend into `p:grpSp` / `GroupShape.shapes` at arbitrary nesting depth (not just 1 level) so shapes inside grouped cards are always discovered:
     - **Text frames (`has_text_frame`):** reconstruct every paragraph by joining `a:r/a:t` across split runs (respecting `a:br` as `\n`).
     - **Tables (`has_table`):** record `row_count`, `col_count`, header cell texts across all header rows, and scan every cell's paragraphs for tokens.
     - **Shape inventory:** collect every `shape_id`, `shape.name`, `has_text_frame`, `has_table`, and parent group ID for `candidate_profile_*` validation.
3. **Slot-specific structural assertions:**
   - `sitasi_es3_standard` / `sitasi_es3_three_row`: `len(slides) == 1`, `len(tables_on_slide_1) == 1`, `cols == 10`, `rows >= 4` (`warning` if `sitasi_es3_three_row` has `rows != 6`).
   - `sitasi_es4`: `len(slides) == 1`, `len(tables_on_slide_1) == 1`, `cols == 8`, `rows >= 2`.
   - `baperjakat_combined`: `len(slides) == 2`; slide 1 has `1` table (`10` cols, `7` rows); slide 2 has `1` table (`10` cols, `6` rows).
   - `candidate_profile_single`: `len(slides) == 1`; all required `shape_id`s `{8, 11, 12, 13, 17, 20, 22}` exist and have `has_text_frame = True`.
   - `candidate_profile_batch`: `len(slides) == 1`; slide title `8` + all 16 card `shape_id`s (`{39,40,41,44,48,73,79,80,82,83,84,88,89,93,98,99}`) exist and have `has_text_frame = True`.

### 4.3 Validation Status Outcomes

| Status | Meaning | Upload Allowed? | Activation Allowed? |
| :--- | :--- | :---: | :---: |
| `valid` | All security, structural, and required placeholder checks passed with 0 warnings. | Yes | Yes |
| `warning` | Required checks passed, but non-blocking warnings exist (e.g., optional `(level_jabatan)` absent, slide-number shape missing, `sitasi_es3_three_row` row count differs from 3 data rows, or benign external hyperlink). | Yes | Yes (UI shows warning banner requiring confirmation) |
| `invalid` | Missing required placeholder, missing required `shape_id`, wrong slide/table/column count, or malformed structure. *(Security violations such as ZIP bombs, macros, or XXE are rejected outright with HTTP `422` and never saved.)* | No (`422`) by default; optionally inspectable via `/inspect` | Never (`422`) |

---

## 5. Sample Render Preview Contract

### 5.1 Endpoint: `POST /api/templates/{slot_key}/preview`

Allows admins to verify a template end-to-end **before activating it in production**, rendering realistic dummy data directly through the real production generator functions (`powerpoint_service`, `candidate_preparation_service`, `pelantikan_agenda/documents.py`) in memory without touching database records or mutating active slots.

#### Input Modes (`multipart/form-data` or JSON)
1. **Candidate file upload:** `file` (`UploadFile`) — runs full Section 4 security & structural validation first, writes to a temporary in-memory `BytesIO` (or temp file cleaned up in `finally:` for consumers requiring `Path`), and renders sample output. Rejects with `422` if `validation_status == "invalid"`.
2. **Stored version preview:** `version_id` (`int`, form/query param) — loads stored version from `TEMPLATE_STORAGE_ROOT` and renders sample output.
3. **Active / bundled default preview:** neither `file` nor `version_id` supplied — renders whichever template `resolve_template(slot_key, db)` currently resolves.

Optional query parameter:
- `mode`: `"download"` (default) | `"summary"`

#### Realistic Dummy Fixtures per Slot (`app/services/template_studio/preview.py`)

| Slot Group | Dummy Data Fixture |
| :--- | :--- |
| `sitasi_es3_standard` / `sitasi_es3_three_row` | 5 realistic dummy Eselon III rows (`No`, `Nama/NIP` with synthetic 18-digit NIPs `197805142000121001`–`005`, `Usia Th/Bl`, `Pembina Tk. I / IV/b`, current & proposed Kanwil/KPPN titles, `Lama Jab`, `Keterangan`) — guarantees multi-slide duplication is exercised! |
| `sitasi_es4` | 7 realistic dummy Eselon IV rows (`No`, `Nama/NIP`, `Usia`, `Penata Tk. I / III/d`, `Jabatan Saat Ini`, `TMT Jabatan Lama`, `Usul Jabatan Baru`, `Homebase, Tour of Area`) — exercises 2-slide pagination (`6 + 1`). |
| `baperjakat_combined` | 5 `Mutasi` rows (exercises 2 Mutasi slides: `4 + 1`) + 4 `Promosi` rows including `Pendamping I` and `Pendamping II` (exercises vertical `vert270` label rotation and 2 Promosi slides: `3 + 1`). |
| `candidate_profile_single` | `target_jabatan = "Kepala KPPN Tipe A1 Jakarta II"` + 2 dummy candidates with full `nama`, `gol`, `eselon_id=3`/`4`, `jabatan`, `unit_eselon_ii`, `unit_eselon_iii`, `pendidikan/jurusan/universitas`, `consideration`, and 3-line `riwayat_jabatan`. |
| `candidate_profile_batch` | `target_jabatan = "Kepala Bagian Umum Kanwil DJPb Prov. DKI Jakarta"` + 3 dummy candidates (exercises 2 full cards on slide 1 + 1 card and 1 cleared empty card on slide 2!). |
| `pelantikan_nd_daring` / `pelantikan_nd_luring` | Synthetic `PelantikanAgenda` (`nd_undangan_pelantikan="ND-999/SJ/2026"`, `level_jabatan="Pejabat Administrator"`, `tanggal_pelantikan=date(2026, 8, 17)`, `jam_pelantikan="09.00"`, `dresscode="Pakaian Sipil Lengkap (PSL)"`) + 3 dummy `PelantikanAgendaPerson` records for `Kanwil DJPb Prov. Jawa Barat`. |
| `pelantikan_lampiran_pengantar` | Synthetic `PelantikanAgenda` with 4 dummy people (`2` `luring` → `"Fisik"`, `2` `daring` → `"Virtual"`), exercising sorting & 4-column appendix table rendering. |

#### Response Contract

- **When `mode=download` (default):**
  - HTTP `200 OK`
  - `Content-Type`:
    - `.pptx`: `application/vnd.openxmlformats-officedocument.presentationml.presentation`
    - `.docx`: `application/vnd.openxmlformats-officedocument.wordprocessingml.document`
  - `Content-Disposition`: `attachment; filename="preview_<slot_key>_<source>.<ext>"`
  - Custom diagnostic headers (added to `CORSMiddleware.expose_headers` in `backend/main.py`):
    - `X-Template-Slot`: `<slot_key>`
    - `X-Template-Source`: `candidate_upload` | `version_<n>` | `bundled_default`
    - `X-Template-Validation-Status`: `valid` | `warning`
    - `X-Template-Slide-Or-Page-Count`: integer count of rendered slides (`.pptx`) or rendered roster rows/tables (`.docx`)
- **When `mode=summary` (zero external dependencies on Windows):**
  - HTTP `200 OK` (`application/json`) returning `TemplatePreviewSummaryResponse`:
    - `validation`: full inspection result
    - `rendered_slide_count` (PPTX) or `rendered_table_row_count` (DOCX)
    - `rendered_snippets`: extracted plain-text preview per slide (PPTX) or key paragraphs + populated roster rows (DOCX) so admins can verify substitutions right inside the browser modal without downloading!
    - `visual_preview_supported`: `boolean` (`false` by default on standard Windows deployments without LibreOffice).
- **Optional Visual Slide/Page Thumbnail Rendering (No Heavy Required Dependencies):**
  - Because `backend/requirements.txt` intentionally avoids LibreOffice, MS Office COM, and Poppler on Windows, **binary download + structured text/table summary** is the baseline guaranteed contract.
  - If an administrator optionally configures `TEMPLATE_PREVIEW_LIBREOFFICE_BIN` (pointing to a headless `soffice.exe`) in `.env`, a future optional plug-in adapter can convert the rendered temp file to PDF/PNG thumbnails in a sandboxed temp directory with a strict 15-second timeout; when unset or unavailable, the API gracefully returns `visual_preview_supported: false` and never errors.

---

## 6. API Contract & TypeScript Interfaces

### 6.1 FastAPI Routes (`backend/app/api/templates.py`)

Router configuration mirrors `backend/app/api/unit_standards.py`:
- Prefix: `/api/templates`, Tags: `["templates"]`
- Router-level guard: `dependencies=[Depends(require_menu_access("admin", "view"))]`
- Write guards: `Depends(require_menu_access("admin", "edit"))` + `get_current_user`
- Production activation / rollback / deletion guards: `Depends(require_menu_access("admin", "edit"))` + `Depends(get_super_admin)` (auth level `>= 3`, matching `PATCH /admin/unit-standards/{unit_id}/active`).

| Method & Path | Access Guard | Request Body / Params | Success Response | Error Codes |
| :--- | :--- | :--- | :--- | :--- |
| `GET /api/templates/slots` | `admin:view` | — | `200` `TemplateSlotListResponse` | `401`, `403`, `503` |
| `GET /api/templates/{slot_key}` | `admin:view` | — | `200` `TemplateSlotDetailResponse` | `401`, `403`, `404` |
| `POST /api/templates/{slot_key}/inspect` | `admin:edit` + `get_current_user` | `multipart/form-data`: `file` | `200` `TemplateInspectionResponse` | `401`, `403`, `404`, `413`, `415`, `422` |
| `POST /api/templates/{slot_key}/versions` | `admin:edit` + `get_current_user` *(+ `auth_level >= 3` if `activate=true`)* | `multipart/form-data`: `file`, `notes?: string`, `activate?: bool = false` | `201` `TemplateVersionCreateResponse` | `401`, `403`, `404`, `413`, `415`, `422`, `500` |
| `POST /api/templates/{slot_key}/versions/{version_id}/activate` | `admin:edit` + `get_super_admin` | JSON: `{ confirm_warnings?: bool = false }` | `200` `TemplateVersionActionResponse` | `401`, `403`, `404`, `409`, `422` |
| `POST /api/templates/{slot_key}/reset-default` | `admin:edit` + `get_super_admin` | JSON: `{ reason?: string }` | `200` `TemplateSlotDetailResponse` | `401`, `403`, `404` |
| `GET /api/templates/{slot_key}/default/download` | `admin:view` | — | `200` binary `.docx`/`.pptx` (bundled default) | `401`, `403`, `404` |
| `GET /api/templates/{slot_key}/versions/{version_id}/download` | `admin:view` | — | `200` binary `.docx`/`.pptx` (stored version) | `401`, `403`, `404` |
| `DELETE /api/templates/{slot_key}/versions/{version_id}` | `admin:edit` + `get_super_admin` | — | `200` `{ "deleted": true, "version_id": number }` | `401`, `403`, `404`, `409` |
| `POST /api/templates/{slot_key}/preview` | `admin:view` *(or `admin:edit` when uploading candidate `file`)* | `multipart/form-data`: `file?`, `version_id?`; query `mode=download\|summary` | `200` binary `.docx`/`.pptx` OR `TemplatePreviewSummaryResponse` | `401`, `403`, `404`, `413`, `415`, `422`, `500` |

### 6.2 HTTP Error Code Semantics

| Code | Trigger Condition |
| :---: | :--- |
| `401` | Missing or expired Bearer token (`get_current_user`). |
| `403` | Missing `admin` menu access (`view`/`edit`) or non-Super Admin (`auth_level < 3`) attempting `activate`, `reset-default`, or `delete`. |
| `404` | Unknown `slot_key`, unknown/soft-deleted `version_id`, or stored file missing on disk during raw version download. |
| `409` | Conflict: attempting to delete the currently active version, or activating a `warning`-status version without `confirm_warnings: true`. |
| `413` | Uploaded file exceeds `15 MB` compressed limit. |
| `415` | Uploaded file extension does not match slot format (`.docx` vs `.pptx`). |
| `422` | Security check failure (invalid ZIP magic bytes, ZipSlip, ZIP bomb, macro/VBA detected, XXE/DOCTYPE, disallowed external `file://` rel) OR structural/placeholder validation failure (`validation_status == "invalid"`). |
| `500` | Unexpected rendering or storage I/O error (always wrapped in `HTTPException(500, detail=...)` so `CORSMiddleware` attaches CORS headers cleanly). |
| `503` | Database connectivity error while querying/persisting template metadata. |

### 6.3 Example JSON Payloads

#### `GET /api/templates/slots` (`200 OK`)
```json
{
  "storage_configured": true,
  "slots": [
    {
      "slot_key": "pelantikan_nd_daring",
      "display_name": "ND Undangan Pelantikan (Daring)",
      "module": "Agenda Pelantikan",
      "file_format": "docx",
      "default_filename": "template_pelantikan_daring.docx",
      "active_source": "custom",
      "active_version": {
        "id": 12,
        "slot_key": "pelantikan_nd_daring",
        "version_number": 3,
        "original_filename": "nd_daring_q3_2026.docx",
        "file_size_bytes": 131420,
        "sha256": "9f4b2c1a8e0d...",
        "validation_status": "valid",
        "is_active": true,
        "notes": "Update kop surat & nama Sesditjen",
        "uploaded_by": "salmanmfa",
        "activated_by": "salmanmfa",
        "activated_at": "2026-12-08T06:30:00Z",
        "created_at": "2026-12-08T06:28:11Z"
      },
      "version_count": 3,
      "contract": {
        "required_placeholders": [
          "(dt_employee.Unit Eselon II)",
          "(nomor_nd)",
          "(tanggal_nd)",
          "(hari)",
          "(tanggal)",
          "(time)",
          "(dresscode)"
        ],
        "optional_placeholders": ["(level_jabatan)"],
        "preserved_system_tokens": ["[@NomorND]", "[@TanggalND]"],
        "required_shape_ids": [],
        "table_rules": [
          "1 tabel daftar pegawai dengan header ['No', 'Nama/NIP', 'Jabatan Saat Ini'] dan minimal 1 baris data"
        ]
      }
    }
  ]
}
```

#### `POST /api/templates/{slot_key}/inspect` (`200 OK`)
```json
{
  "slot_key": "pelantikan_nd_daring",
  "original_filename": "nd_daring_draft.docx",
  "file_format": "docx",
  "file_size_bytes": 129880,
  "sha256": "3a71d0c9...",
  "validation_status": "warning",
  "can_activate": true,
  "detected_placeholders": [
    { "token": "(dt_employee.Unit Eselon II)", "kind": "required", "locations": ["body_table"], "count": 1 },
    { "token": "(nomor_nd)", "kind": "required", "locations": ["body"], "count": 1 },
    { "token": "[@NomorND]", "kind": "preserved_system", "locations": ["body", "header"], "count": 2 }
  ],
  "missing_required_placeholders": [],
  "missing_optional_placeholders": ["(level_jabatan)"],
  "missing_required_shape_ids": [],
  "structural_checks": [
    { "code": "roster_table", "passed": true, "message": "Found employee roster table (3 columns, 9 rows)." }
  ],
  "warnings": [
    "Optional placeholder '(level_jabatan)' was not found in word/document.xml."
  ],
  "errors": []
}
```

---

### 6.4 TypeScript Interfaces (`frontend/src/features/templates/types.ts`)

```ts
export type TemplateFormat = 'docx' | 'pptx';

export type TemplateValidationStatus = 'valid' | 'warning' | 'invalid';

export type TemplateActiveSource = 'custom' | 'bundled_default';

export type TemplateSlotKey =
  | 'sitasi_es3_standard'
  | 'sitasi_es3_three_row'
  | 'sitasi_es4'
  | 'baperjakat_combined'
  | 'candidate_profile_single'
  | 'candidate_profile_batch'
  | 'pelantikan_nd_daring'
  | 'pelantikan_nd_luring'
  | 'pelantikan_lampiran_pengantar';

export type PlaceholderKind =
  | 'required'
  | 'optional'
  | 'preserved_system'
  | 'unknown';

export interface DetectedPlaceholderItem {
  token: string;
  kind: PlaceholderKind;
  locations: string[];
  count: number;
}

export interface TemplateStructuralCheck {
  code: string;
  passed: boolean;
  message: string;
}

export interface TemplateSlotContract {
  required_placeholders: string[];
  optional_placeholders: string[];
  preserved_system_tokens: string[];
  required_shape_ids: number[];
  table_rules: string[];
  authoring_notes?: string | null;
}

export interface TemplateVersionSummary {
  id: number;
  slot_key: TemplateSlotKey;
  version_number: number;
  original_filename: string;
  file_size_bytes: number;
  sha256: string;
  validation_status: TemplateValidationStatus;
  is_active: boolean;
  notes: string | null;
  uploaded_by: string | null;
  activated_by: string | null;
  activated_at: string | null;
  created_at: string;
}

export interface TemplateVersionDetail extends TemplateVersionSummary {
  detected_placeholders: DetectedPlaceholderItem[];
  structural_checks: TemplateStructuralCheck[];
  warnings: string[];
  errors: string[];
}

export interface TemplateSlotSummary {
  slot_key: TemplateSlotKey;
  display_name: string;
  module: string;
  file_format: TemplateFormat;
  default_filename: string;
  active_source: TemplateActiveSource;
  active_version: TemplateVersionSummary | null;
  version_count: number;
  contract: TemplateSlotContract;
}

export interface TemplateSlotListResponse {
  storage_configured: boolean;
  slots: TemplateSlotSummary[];
}

export interface TemplateAuditLogItem {
  id: number;
  slot_key: TemplateSlotKey;
  version_id: number | null;
  action: 'upload' | 'activate' | 'reset_default' | 'delete';
  actor_user: string | null;
  detail: string | null;
  created_at: string;
}

export interface TemplateSlotDetailResponse {
  slot: TemplateSlotSummary;
  versions: TemplateVersionDetail[];
  audit_logs: TemplateAuditLogItem[];
}

export interface TemplateInspectionResponse {
  slot_key: TemplateSlotKey;
  original_filename: string;
  file_format: TemplateFormat;
  file_size_bytes: number;
  sha256: string;
  validation_status: TemplateValidationStatus;
  can_activate: boolean;
  detected_placeholders: DetectedPlaceholderItem[];
  missing_required_placeholders: string[];
  missing_optional_placeholders: string[];
  missing_required_shape_ids: number[];
  structural_checks: TemplateStructuralCheck[];
  warnings: string[];
  errors: string[];
}

export interface TemplateVersionCreateResponse {
  version: TemplateVersionDetail;
  inspection: TemplateInspectionResponse;
  duplicate_of_version: number | null;
}

export interface TemplateVersionActionResponse {
  slot: TemplateSlotSummary;
  version: TemplateVersionDetail;
}

export interface TemplatePreviewSnippet {
  index: number;
  title: string;
  lines: string[];
}

export interface TemplatePreviewSummaryResponse {
  slot_key: TemplateSlotKey;
  source: string;
  validation: TemplateInspectionResponse;
  rendered_slide_count: number | null;
  rendered_table_row_count: number | null;
  rendered_snippets: TemplatePreviewSnippet[];
  visual_preview_supported: boolean;
}
```

### 6.5 Domain Frontend API Module Outline (`frontend/src/services/api/templates.ts`)

Uses the shared `api` client from `frontend/src/services/api/client.ts` (with the same `Blob`-error JSON `detail` extraction pattern used in `downloadPbnOpenDataset`):
- `listTemplateSlots(): Promise<TemplateSlotListResponse>`
- `getTemplateSlotDetail(slotKey: TemplateSlotKey): Promise<TemplateSlotDetailResponse>`
- `inspectTemplateFile(slotKey: TemplateSlotKey, file: File): Promise<TemplateInspectionResponse>`
- `uploadTemplateVersion(slotKey: TemplateSlotKey, file: File, options?: { notes?: string; activate?: boolean }): Promise<TemplateVersionCreateResponse>`
- `activateTemplateVersion(slotKey: TemplateSlotKey, versionId: number, confirmWarnings?: boolean): Promise<TemplateVersionActionResponse>`
- `resetTemplateSlotToDefault(slotKey: TemplateSlotKey, reason?: string): Promise<TemplateSlotDetailResponse>`
- `deleteTemplateVersion(slotKey: TemplateSlotKey, versionId: number): Promise<{ deleted: boolean; version_id: number }>`
- `downloadBundledDefaultTemplate(slotKey: TemplateSlotKey): Promise<Blob>`
- `downloadTemplateVersion(slotKey: TemplateSlotKey, versionId: number): Promise<Blob>`
- `previewTemplateDownload(slotKey: TemplateSlotKey, params?: { file?: File; versionId?: number }): Promise<{ blob: Blob; filename: string; validationStatus: string | null }>`
- `previewTemplateSummary(slotKey: TemplateSlotKey, params?: { file?: File; versionId?: number }): Promise<TemplatePreviewSummaryResponse>`
