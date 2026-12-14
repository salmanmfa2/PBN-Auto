# Analisis Kinerja — Executive 16:9 Slide Report Specification (Finalized)

> **Status**: Finalized — Ready for Orchestrator Implementation  
> **Target Audience**: Director-level leadership (Eselon II / Pimpinan)  
> **Template Source**: `backend/templates/report-kinerja/report-kinerja.pptx` (`13.333" × 7.5"`, 16:9 widescreen)  
> **Output Formats**: **PDF (Primary — must work reliably everywhere)** + **PPTX (Secondary — generated from `report-kinerja.pptx`)**  
> **Access Control**: Allowed for all roles with `analisis-kinerja` `view` access, **including Level 5 Visitor (`guestkinerja`)** — contains strictly aggregate metrics and zero individual employee PII.

---

## 1. Template Geometry & Placeholder Rules

Inspected from `backend/templates/report-kinerja/report-kinerja.pptx`:

- **Slide Size**: `13.333 in × 7.500 in` (`297mm × 167mm` equivalent 16:9 landscape).
- **Master / Layout Elements**: Kemenkeu + DJPb logos (top-left), InTress logo (top-right), slide number (bottom-right, `#0070C0`).
- **Slide 1 Shapes**:
  | Shape Name | Position `(left, top, w, h)` | Placeholder / Text | Replacement Rule |
  | --- | --- | --- | --- |
  | `Title 6` | `(1.29", 0.25", 10.93", 0.52")` | `Laporan Penilaian Kinerja [Quarter] [Year]` | `[Quarter]` = `Q1`..`Q4`; `[Year]` = `YYYY` (e.g. `Laporan Penilaian Kinerja Q3 2026`) |
  | `TextBox 11` | `(0.23", 0.98", 0.76", 0.37")` | `Unit :` | **Slide 1 only** (removed on Slide 2+) |
  | `Rectangle: Rounded Corners 7` | `(1.00", 0.98", 3.71", 0.35")` | `[Unit Eselon II]` | **Slide 1 only**. No filter → `DJPb`; 1 unit → unit name; >1 units → `Custom` (+ appendix slide) |
  | `TextBox 158` | `(5.47", 0.95", 0.97", 0.37")` | `Eselon :` | **Slide 1 only** (removed on Slide 2+) |
  | `Rectangle: Rounded Corners 160` | `(6.44", 0.96", 3.71", 0.35")` | `[Eselon]` | **Slide 1 only**. No filter → `All`; 1–3 selected → comma-separated (or `Custom` if >3) |
  | `TextBox 14` | `(0.23", 7.11", 2.80", 0.28")` | `Dicetak oleh [user name] pada [timestamp]` | **Auto-widen to `8.00"`** so it never wraps/clips. `[user name]` = logged-in user `name` (fallback `Guest`); `[timestamp]` = current print time in WIB (e.g. `12 Des 2026 15:57 WIB`) |

- **Usable Safe Content Canvas**:
  - **Slide 1**: `x: 0.25" .. 13.08"` (`12.83"` wide) × `y: 1.48" .. 6.95"` (`5.47"` tall)
  - **Slide 2+**: `x: 0.25" .. 13.08"` (`12.83"` wide) × `y: 0.95" .. 6.95"` (`6.00"` tall — extra `0.53"` gained by removing the filter pill row)

---

## 2. Terminology & Scope Rules

1. **Mandatory Rename**: Every mention of `NKP Perhitungan` in the report MUST be displayed as **`NKP Akhir Sebelum Koreksi`**.
2. **Excluded Metrics**: Do **NOT** include `NHK`, `NKO`, the `Insight` narrative box, or any individual employee rows (`Daftar Pegawai` / NIP).
3. **Slide Count Rules**:
   - **Default**: **2 slides** (Slide 1 = Executive Summary, Status Shift & Calibration Impact; Slide 2 = Unit Highlights, NPK 120 Analysis & Eselon Breakdown).
   - **Auto-Overflow Slide (optional)**: If the active scope has **> 24 Unit Eselon II**, spill the full `UnitSangatIstimewaBarChart` onto a dedicated **full-width slide** so bars and unit labels remain legible (`>= 8.5pt`).
   - **Custom Unit Appendix Slide (conditional)**: Whenever **multiple Unit Eselon II** are selected (`[Unit Eselon II]` displays `Custom`), automatically append **1 final appendix slide** titled `Daftar Unit Eselon II Terpilih` displaying a clean numbered list (`1, 2, 3, ...`) of all chosen units (multi-column if >15 units).

---

## 3. Slide-by-Slide Content & Layout Plan

### Slide 1 — Ringkasan Eksekutif, Status NKP & Dampak Koreksi

```text
+---------------------------------------------------------------------------------+
| [Kemenkeu/DJPb]    Laporan Penilaian Kinerja Q3 2026                  [InTress] |
| Unit : [ DJPb / Unit / Custom ]      Eselon : [ DJPb / Eselon ]                 |
+---------------------------------------------------------------------------------+
| [ZONE 1A: KPI STRIP — 5 Cards, Full Width (y: 1.48" .. 2.48")]                  |
| +---------------+ +---------------+ +---------------+ +-----------+ +---------+ |
| | Jumlah        | | Rata-rata     | | Rata-rata     | | NKP Akhir | | Rata2   | |
| | Pegawai       | | NPK           | | NKP Awal      | | Sblm Kor. | | NKP     | |
| | 6.420 (+1,2%) | | 114,8 (+0,4)  | | 112,1 (+0,3)  | | 113,2     | | Akhir   | |
| |               | |               | |               | | (+0,2)    | | 113,9   | |
| +---------------+ +---------------+ +---------------+ +-----------+ +---------+ |
|                                                                                 |
| [ZONE 1B: LEFT ~58% (y: 2.62" .. 6.90")]  | [ZONE 1C: RIGHT ~42%]               |
| PERBANDINGAN STATUS NKP                   | DAMPAK NILAI KOREKSI                |
| (Q-1 vs NKP Akhir Sblm Koreksi vs Akhir)  | +---------------------------------+ |
|                                           | | Total Terkoreksi : 795 (12,4%)  | |
| Status          | Q-1  | Sblm | Akhir | Δ | |  • Koreksi (+)   : 612          | |
| ----------------|------|------|-------|---| |  • Koreksi (−)   : 183          | |
| Sangat Istimewa | 18%  | 16%  | 21%   |+3 | |                                 | |
| Istimewa        | 54%  | 55%  | 52%   |-2 | | Pergeseran Status:              | |
| Baik            | 25%  | 26%  | 24%   |-1 | |  ▲ Masuk Sangat Istimewa : +142 | |
| Butuh Perbaikan |  2%  |  2%  |  2%   | 0 | |  ▼ Turun dari S. Istimewa:  -18 | |
| Kurang          |  1%  |  1%  |  1%   | 0 | |    (ke Istimewa / lainnya)      | |
|                                           | |                                 | |
| [Compact Horizontal Comparison Bars]      | | Top 3 Unit (% Koreksi):         | |
|  Q-1 vs NKP Akhir Sblm Koreksi vs Akhir   | |  1. Kanwil X — 34,2% (41/120)   | |
|                                           | |  2. Dit. Y   — 28,0% (28/100)   | |
|                                           | |  3. Kanwil Z — 22,5% (36/160)   | |
|                                           | +---------------------------------+ |
|                                           |                                     |
|                                           | [FAKTOR PENGURANG — Compact Strip]  |
|                                           | Hukdis: 4 (-1) | Pelangg: 2 | Prl:1 |
+---------------------------------------------------------------------------------+
| Dicetak oleh [user name] pada [timestamp]                                     1 |
+---------------------------------------------------------------------------------+
```

- **Zone 1A (5 KPI Cards)**:
  1. `Jumlah Pegawai` (`employee_count` + QoQ delta)
  2. `Rata-rata NPK` (`average_npk` + QoQ delta)
  3. `Rata-rata NKP Awal` (`average_nkp_awal` + QoQ delta)
  4. `Rata-rata NKP Akhir Sebelum Koreksi` (`average_nkp_perhitungan` + QoQ delta)
  5. `Rata-rata NKP Akhir` (`average_nkp_akhir` + QoQ delta)
- **Zone 1B (Status Distribution Comparison)**:
  - Compares percentages across 3 columns:
    1. `Q-1 (NKP Akhir)` (shows `—` if no previous quarter exists)
    2. `NKP Akhir Sebelum Koreksi` (current quarter)
    3. `NKP Akhir` (current quarter) + `Δ vs Q-1` (percentage points)
  - Accompanied by compact horizontal comparison bars.
- **Zone 1C (Nilai Koreksi + Compact Kepatuhan)**:
  - **Nilai Koreksi Card**:
    - Total corrected count & `% Pegawai Terkoreksi`
    - `Koreksi (+)` count vs `Koreksi (−)` count
    - Status transitions:
      - `Naik ke Sangat Istimewa`: `status_nkp_perhitungan != 'Sangat Istimewa' AND status == 'Sangat Istimewa'`
      - `Turun dari Sangat Istimewa`: `status_nkp_perhitungan == 'Sangat Istimewa' AND status != 'Sangat Istimewa'`
    - Top 3 Unit Eselon II by `% Pegawai Terkoreksi` (ignoring `0%`)
  - **Faktor Pengurang Strip** *(very small 1-row card at bottom right)*:
    - `Hukdis`, `Dampak Pelanggaran`, `Dampak Perilaku` (counts + compact QoQ delta).

---

### Slide 2 — Sorotan Unit Eselon II, Analisis NPK 120 & Distribusi Eselon

*(No `Unit :` / `Eselon :` pill row — full `6.00"` vertical content height)*

```text
+---------------------------------------------------------------------------------+
| [Kemenkeu/DJPb]    Laporan Penilaian Kinerja Q3 2026                  [InTress] |
+---------------------------------------------------------------------------------+
| [ZONE 2A: LEFT ~56% (y: 0.95" .. 6.90")]  | [ZONE 2B: RIGHT ~44%]               |
| DAMPAK KOREKSI PADA "SANGAT ISTIMEWA"     | ANALISIS NPK MAKSIMAL (120)         |
| PER UNIT ESELON II                        | (Sesuai dialog NPK 120, nilai > 0%) |
|                                           | +----------------+----------------+ |
| Legend:                                   | | Top 5 Unit     | Lowest 5 Unit  | |
|  [■] NKP Akhir Sangat Istimewa            | | 1. Unit A  48% | 1. Unit P   4% | |
|  [■] NKP Akhir Sblm Koreksi (Naik)        | |    (48/100)    |    (3/75)      | |
|  [■] NKP Akhir Sblm Koreksi (Turun)       | | 2. Unit B  44% | 2. Unit Q   6% | |
|                                           | | ...            | ...            | |
| [Reuses Overview Tab's                    | | 5. Unit E  37% | 5. Unit T  11% | |
|  UnitSangatIstimewaBarChart]              | +----------------+----------------+ |
|                                           |                                     |
|  Kanwil A  █████████████░░  42% (+8%)     | DISTRIBUSI PER JENJANG ESELON       |
|  Dit. B    ███████████░░░░  38% (+4%)     | +-----------+------+-------+------+ |
|  Kanwil C  ██████████░░░░░  35% (-2%)     | | Eselon    | Peg. | NKP   | % SI | |
|  ...       ...                            | |-----------|------|-------|------| |
|                                           | | Eselon II |   42 | 116,2 |  45% | |
|                                           | | Eselon III|  215 | 115,1 |  31% | |
|                                           | | Eselon IV |  890 | 114,4 |  24% | |
|                                           | | Fungsional| 1120 | 113,8 |  19% | |
|                                           | | Pelaksana | 4153 | 113,2 |  17% | |
|                                           | +-----------+------+-------+------+ |
+---------------------------------------------------------------------------------+
| Dicetak oleh [user name] pada [timestamp]                                     2 |
+---------------------------------------------------------------------------------+
```

- **Zone 2A — Grafik *Sangat Istimewa* per Unit Eselon II**:
  - Uses the exact visualization from `UnitSangatIstimewaBarChart` (`overview_unit_sangat_istimewa`) showing `NKP Akhir Sebelum Koreksi` vs `NKP Akhir` (emerald = NKP Akhir, sky = baseline naik setelah koreksi, amber = baseline turun setelah koreksi).
  - If `units.length > 24`, this chart automatically moves to its own full-width **Slide 3** (with 2-column bar layout) so labels never truncate or shrink below `8.5pt`.
- **Zone 2B (Top) — Analisis NPK Maksimal (120)**:
  - Reuses the exact filtering & sorting logic from `NpkMaksimalUnitsDialog`:
    - `Top 5 Unit`: `units.filter(u => u.npk_maksimal_percentage > 0)` sorted descending by `%` (tie-break count, then label), `.slice(0, 5)`.
    - `Lowest 5 Unit`: `units.filter(u => u.npk_maksimal_percentage > 0)` sorted ascending by `%`, `.slice(0, 5)`.
  - Zero-value units are **ignored** in both lists.
- **Zone 2B (Bottom) — Distribusi per Jenjang Eselon**:
  - Compact table showing `Eselon`, `Jumlah Pegawai`, `Rata-rata NKP Akhir`, and `% Sangat Istimewa`.

---

### Conditional Appendix Slide — Daftar Unit Eselon II Terpilih

*(Rendered ONLY when `unit_eselon_ii.length > 1` so Slide 1 shows `Unit : Custom`)*

- **Title**: `Laporan Penilaian Kinerja [Quarter] [Year]` (with section subtitle `Daftar Unit Eselon II Terpilih (N Unit)`).
- **Content**: Clean numbered list (`1.`, `2.`, `3.`, ...) in 2 or 3 columns depending on count.
- **Footer**: Same `Dicetak oleh [user name] pada [timestamp]` and slide number (`3` or `4`).

---

## 4. Technical Architecture & Implementation Blueprint

### 4.1 Backend (`backend/app/`)

1. **New Schema** (`backend/app/schemas/performance_kinerja.py`):
   - `PerformanceReportKpiSummary`: `employee_count`, `average_npk`, `average_nkp_awal`, `average_nkp_perhitungan`, `average_nkp_akhir`, plus QoQ `comparison` dict.
   - `PerformanceReportCorrectionSummary`: `count`, `percentage`, `positive_count`, `negative_count`, `upgraded_to_sangat_istimewa_count`, `downgraded_from_sangat_istimewa_count`, `top_corrected_units` (top 3 with `label`, `employee_count`, `correction_count`, `correction_percentage`).
   - `PerformanceReportEselonItem`: `eselon`, `employee_count`, `average_nkp_akhir`, `sangat_istimewa_count`, `sangat_istimewa_percentage`.
   - `PerformanceReportSummaryResponse`:
     - `period`, `quarter`, `year`, `previous_period`
     - `unit_eselon_ii_filter`, `eselon_filter`, `unit_label`, `eselon_label`, `has_custom_units`
     - `kpi`, `status_nkp_akhir_current`, `status_nkp_sebelum_koreksi_current`, `status_nkp_akhir_previous`
     - `correction`
     - `governance` (`hukdis_count`, `dampak_pelanggaran_count`, `dampak_perilaku_count`, + QoQ deltas)
     - `npk_maksimal_top5`, `npk_maksimal_lowest5` (both filtered `> 0%`)
     - `unit_sangat_istimewa` (`PerformanceOverviewUnitSangatIstimewa[]`)
     - `eselon_summary` (`PerformanceReportEselonItem[]`)
     - `generated_by`, `generated_at`

2. **New Service Module** (`backend/app/services/kinerja/report.py` & `backend/app/services/kinerja/report_pptx.py`):
   - `build_performance_report_summary(db, filters..., current_user)`: aggregates from the same filtered record query used by `dashboard.py` (reusing `kinerja_dashboard` helpers so numbers match the on-screen Overview tab 100%).
   - `build_performance_report_pptx(summary)`: loads `backend/templates/report-kinerja/report-kinerja.pptx`, clones Slide 1 for Slide 2+ (removing filter pill shapes on Slide 2+), fills placeholders, widens `TextBox 14` to `8.0"`, and renders native `python-pptx` KPI cards, tables, and bar visuals inside the safe zones.

3. **New Endpoints** (`backend/app/api/performance_kinerja.py`):
   - `GET /performance/report-summary` — returns `PerformanceReportSummaryResponse`. Inherits router's `require_menu_access("analisis-kinerja")` (`view` action), so **Level 5 Visitor is allowed**.
   - `GET /performance/exports/report-pptx` — streams `.pptx` file (`laporan-kinerja-{period}.pptx`). Also `view` action, allowed for **Level 5 Visitor**.

### 4.2 Frontend (`frontend/src/features/performance/`)

Follows `ARCHITECTURE.md` guardrails (all new `.tsx` components **< 250 lines**):

1. **API & Types**:
   - Add `getPerformanceReportSummary(...)` and `downloadPerformanceReportPptx(...)` in `frontend/src/features/performance/api/performanceApi.ts` and types in `performanceTypes.ts`.
2. **Modular Report Components** (`frontend/src/features/performance/components/report/`):
   - `ReportSlideFrame.tsx` — 16:9 slide container (`297mm × 167mm`) faithfully reproducing `report-kinerja.pptx` header (extracted Kemenkeu/DJPb + InTress logos as static assets in `frontend/src/assets/report/`), `#0070C0` italic title, optional Slide 1 navy `#002060` pills, footer, and slide number.
   - `ReportSlideOverview.tsx` — Slide 1 (5 KPI cards, 3-state status comparison table + bars, Nilai Koreksi card, compact Faktor Pengurang strip).
   - `ReportSlideUnits.tsx` — Slide 2 (Unit Sangat Istimewa chart reusing `UnitSangatIstimewaBarChart` in print-light mode, NPK Maksimal 120 Top 5 / Lowest 5 card, Eselon breakdown mini-table).
   - `ReportSlideAppendix.tsx` — Optional full-width unit chart overflow slide (>24 units) + conditional numbered `Custom` Unit Eselon II list slide.
   - `PerformanceReportModal.tsx` — Interactive 16:9 slide preview modal triggered by a **"Cetak Laporan"** button in `PerformanceAnalysisFeature.tsx`, with two actions:
     - **`Simpan / Cetak PDF`** (Primary): triggers clean `@media print` with `@page { size: 297mm 167mm; margin: 0; }` printing ONLY the 16:9 slides with exact colors (`print-color-adjust: exact`).
     - **`Unduh PPTX`** (Secondary): calls `GET /performance/exports/report-pptx`.
3. **Print CSS** (`frontend/src/index.css` or dedicated `report-print.css`):
   - `@page { size: 297mm 167mm; margin: 0; }`
   - Hides app chrome/toolbar/modals on print and renders each `.kinerja-report-slide` with `break-after: page; page-break-after: always;`.

---

## 5. Verification Plan (CI Gates)

1. **Backend (`pytest`)**:
   - Unit test `build_performance_report_summary` verifying:
     - `NKP Akhir Sebelum Koreksi` status counts & average match `nkp_perhitungan`
     - Status transitions (`upgraded_to_sangat_istimewa_count`, `downgraded_from_sangat_istimewa_count`)
     - NPK 120 Top 5 / Lowest 5 strictly exclude `0%`
     - Filter label logic: no filter → `DJPb`, 1 unit → unit name, multiple units → `Custom` + `has_custom_units = True`
     - Level 5 Visitor (`auth_level = 5`) gets HTTP `200` on `/performance/report-summary` and `/performance/exports/report-pptx`
   - Unit test `build_performance_report_pptx` verifying valid `.pptx` bytes, placeholder substitution (`Q3`, `2026`, `DJPb` / `Custom`), footer width widened to `8.0"`, filter pills omitted on Slide 2+, and appendix slide appended when multiple units are selected.
2. **Frontend (`tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`)**:
   - Vitest + RTL tests for `PerformanceReportModal` verifying:
     - Opens from `Cetak Laporan` button (including for Level 5 Visitor)
     - Renders `NKP Akhir Sebelum Koreksi` (never `NKP Perhitungan`) and omits `NHK`/`NKO`
     - Shows `DJPb` when unfiltered and `Custom` + numbered appendix slide when multiple units are selected
     - Triggers `window.print()` for PDF and downloads `.pptx` via API.
