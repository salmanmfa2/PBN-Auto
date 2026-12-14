# Mobile View Adaptation Plan — MPK Workspace (PBN-Auto)

> **Status:** Aligned Design Specification (Pre-Implementation — No Codebase Edits)  
> **Target Repository:** MPK Workspace / PBN-Auto (`Project PBNCleaner`)  
> **Scope:** Global mobile shell (top bar + drawer, zero floating chrome), responsive primitives, **Ultra High Priority** mobile-first rework for **Insight Hub (including deep mobile editing for Simulasi Mutasi)** and **Analisis Kinerja**, summary-card table pattern, theme parity (`default` / `dark` / `light`), and phased delivery roadmap.

---

## 1. Locked Architectural Decisions

These decisions have been aligned during brainstorming and govern all phases of implementation:

| # | Decision Area | Locked Choice |
| :--- | :--- | :--- |
| **1** | **Global Mobile Navigation (`< 768px`)** | **Sticky Compact `MobileTopBar` + `MobileAccountDrawer` ONLY** — no global `MobileBottomNav`. Maximizes vertical viewport space for charts, maps, cards, and contextual editing bars. |
| **2** | **Floating Chrome (`AppToolbar`, `ChatWidget`, `FeedbackWidget`)** | **Zero floating UI on `< 768px`.** The draggable `AppToolbar` capsule and both floating bottom-right FABs (`ChatWidget`, `FeedbackWidget`) are removed on mobile and integrated directly into `MobileTopBar` / `MobileAccountDrawer` (opening as full-height `100dvh` overlays). |
| **3** | **Wide Tables on Mobile (`< 768px`)** | **Default to Mobile Summary Cards**, with a 1-tap segmented toggle (`Kartu` \| `Tabel`) to inspect a horizontally scrollable Lite table when needed. |
| **4** | **Heavy Workbenches & Priority Scope** | - **Simulasi Mutasi (Insight Hub):** **SUPER PRIORITY** — major mobile rework with dedicated contextual top/bottom action bars, full-screen editing sheets, searchable pickers, and single-canvas flip map.<br>- **PBN Analytics (`/pbn-analytics`):** Show an explicit non-blocking pre-usage warning (*"Modul ini lebih optimal diakses lewat desktop/web"*) and keep layout proportional/non-broken.<br>- **Analisis Mutasi (`/analisis-mutasi`):** Experimental / low priority — ensure layout fits cleanly without horizontal overflow (no deep mobile redesign for now). |
| **5** | **Top Delivery Priorities** | **Ultra High Priority:** **Insight Hub** (Overview, Proyeksi Pensiun, Peta ABK, **Simulasi Mutasi**, Estimasi Biaya Mutasi) and **Analisis Kinerja**. |

### 1.1 Engineering Guardrail Alignment (`ARCHITECTURE.md` & `CLAUDE.md`)
- **Single-Codebase Responsive-Adaptive UI:** Preserve all desktop layouts (`>= 1024px`) 100% intact. Switch to mobile-adapted shells/cards/sheets below `768px` (`md`) while reusing all existing hooks, API clients, caches, `AuthContext`, and `MenuAccessContext`.
- **Strict 250-Line `.tsx` Ceiling:** Do **not** expand existing page/component monoliths (`MutationSimulationPanel.tsx` at 1,531 lines, `PerformanceAnalysisFeature.tsx` at 5,170 lines, `AdminPage.tsx` at 2,247 lines, `PelantikanAgendaPage.tsx` at 2,275 lines, `MpkDocumentPage.tsx` at 1,784 lines). Extract state hooks (`use*.ts`) and build focused mobile subcomponents (`<= 250 lines` each) inside `frontend/src/components/mobile/` and `frontend/src/features/<domain>/components/mobile/`.
- **Theme Parity:** Every new mobile surface must support all 3 themes (`default`, `dark`, `light`) with explicit `html[data-theme="light"]` styles in `frontend/src/index.css`.
- **Mandatory Automated Tests:** Every new/refactored domain ships with Vitest + React Testing Library specs mocking mobile (`375px`) and desktop (`1280px`) viewports.

---

## 2. Current Codebase Responsive Audit

A read-only audit of `frontend/src/` identified **6 systemic mobile blockers** on phones (`360px–430px`):

1. **Floating Chrome Collision (`AppToolbar.tsx`, `ChatWidget.tsx`, `FeedbackWidget.tsx`):**
   - Floating draggable `AppToolbar` forces inconsistent page padding hacks (`pt-24 sm:pt-28`, `pt-[4.5rem] xl:pr-[360px]`, `xl:pr-[420px]`).
   - Clock, **2-hour session countdown**, and **1-click session refresh** are hidden on `< 640px` (`hidden sm:block`).
   - Hover tooltips (`group-hover/tip:opacity-100`) do not work on touchscreens.
   - `ChatWidget` and `FeedbackWidget` use two `40×40px` floating FABs (`< 44px` touch target) and `100vh` sizing (clipped by mobile keyboards/URL bars).
2. **Simulasi Mutasi Mobile Friction (`MutationSimulationPanel.tsx`, `SimulationBeforeAfterMap.tsx`):**
   - Top bar packs scenario selector, status badges, create/finalize/revert buttons, and 4 sub-tabs into a tall wrapping block that consumes half a phone screen.
   - `Tambah Mutasi Manual` crams employee search, results list, selected employee card, inline target-unit combobox, notes, multi-employee queue, and submit bar into one `max-h-[90vh]` modal — unusable when a mobile keyboard occupies 45% of the screen.
   - `Daftar Mutasi` (`min-w-[760px]`) and `Ringkasan Dampak` (`min-w-[780px]`) require awkward horizontal panning.
   - `SimulationBeforeAfterMap` renders **two** stacked D3 maps with synchronized `d3-zoom` and hover-only unit tooltips — creating double touch scroll traps and making Before/After comparison difficult on portrait phones.
3. **Wide Data Tables & Popovers:**
   - `PerformanceAnalysisFeature.tsx`: 22 unit columns (~2,800px total `minWidth`) + pointer-drag column resizers + per-column header sliders.
   - `PltPlhManagementPage.tsx`: `min-w-[1100px]`; `AdminPage.tsx`: `min-w-[540px]` / `min-w-[720px]`.
   - `DataTable.tsx`: `absolute left-0 top-full w-64` filter popovers clip off-screen on narrow phones.
4. **D3 Map Touch Scroll Traps (`AbkMapPanel.tsx`, `RouteArcMap.tsx`, `SimulationBeforeAfterMap.tsx`):**
   - `d3-zoom` bound directly to `<svg>` intercepts single-finger vertical page scrolling on touch devices.
   - Hover-only unit tooltips (`hoveredUnitId`) need tap-to-inspect bottom sheets.
5. **Fixed-Ratio Slide Modal (`PerformanceReportModal.tsx`):**
   - 16:9 print slides (`297mm × 167mm`) require pinch/scroll adaptation and a prioritized **Download PPTX** CTA on mobile.
6. **Mobile Browser Ergonomics (`index.html`, `index.css`, `LandingView.tsx`):**
   - Missing `viewport-fit=cover` and `env(safe-area-inset-*)` support.
   - `12px–14px` inputs trigger automatic zoom on iOS Safari (must be `16px` on `< 768px`).
   - `LandingView.tsx` `onMouseMove` spotlight/parallax runs unnecessarily on touch devices.

---

## 3. Priority-Tiered Module Matrix

| Priority Tier | Modules & Routes | Adaptation Depth |
| :--- | :--- | :--- |
| **Tier 0 — Foundation & Global Shell** | `index.html`, `index.css`, `AppToolbar` → `MobileTopBar` + `MobileAccountDrawer`, `ChatWidget`, `FeedbackWidget`, `/login`, `/` (`LandingPage`) | Full mobile-native shell; zero floating UI on `< 768px`; restore session countdown & refresh on phones. |
| **Tier 1A — ULTRA HIGH PRIORITY** | **`/insights` (`InsightHubPage`)** — Overview, Proyeksi Pensiun, Standardisasi Unit (Peta ABK), **Simulasi Mutasi (Major Deep-Editing Rework)**, Estimasi Biaya Mutasi (`FlightEstimateTab`) | Full native-like mobile redesign: bottom sheets, touch-guarded D3 maps, contextual top/bottom bars for Simulasi Mutasi, summary cards. |
| **Tier 1B — ULTRA HIGH PRIORITY** | **`/analisis-kinerja` (`PerformanceAnalysisPage`)** — Overview, Unit Eselon II, Daftar Pegawai, Laporan Kinerja PPTX | Full mobile-first redesign: period switcher, bottom-sheet filters, default Mobile Summary Cards (+ Lite table toggle), full-screen record editor, mobile report modal. |
| **Tier 2 — Daily Operational Tools** | `/manajemen-plt-plh`, `/bahan-pendukung-mpk`, `/summary-pdf-groq` | Mobile summary cards, `100dvh` sheets, auto-collapsing PDF input bar for full-screen Markdown reading. |
| **Tier 3 — Standard Operational Workflows** | `/undangan-pelantikan`, `/penyusunan-kandidat`, `/fragment-petikan`, `/admin` (+ `TemplateStudioTab`) | Stacked layouts, dropdown/sheet nav selectors, summary cards for lists/tables, touch-friendly controls. |
| **Tier 4 — Proportional / Non-Priority** | **`/pbn-analytics`** (show pre-usage desktop warning + proportional fit)<br>**`/analisis-mutasi`** (experimental — proportional fit, zero overflow only) | Minimal safe adaptation: pre-usage warning modal/banner on PBN Analytics, collapsible sidebar, zero horizontal page overflow. |

---

## 4. Shared Mobile Foundation (`frontend/src/components/mobile/`)

### 4.1 Proposed Shared Primitives (All `<= 250 lines`)

```text
frontend/src/
├── hooks/
│   └── useViewport.ts                  # matchMedia: isMobile (<768), isTablet (768–1023), isDesktop (>=1024), isCoarsePointer
└── components/
    └── mobile/
        ├── MobileTopBar.tsx            # Sticky h-14 top bar replacing floating AppToolbar on <md
        ├── MobileAccountDrawer.tsx     # Full account, clock, session refresh, theme, Chat, Feedback, diagnostics, logout
        ├── BottomSheet.tsx             # Accessible 100dvh bottom sheet (drag indicator, backdrop, Escape, safe-area)
        ├── FullScreenSheet.tsx         # Accessible 100dvh full-screen modal sheet for deep mobile forms/pickers
        ├── ResponsiveDataView.tsx      # Default Mobile Summary Card list + 1-tap toggle to Lite horizontal scroll table
        ├── TouchMapGuard.tsx           # Prevents d3-zoom vertical scroll trap + 44px zoom/reset controls
        ├── DesktopOptimalWarning.tsx   # Pre-usage warning dialog/banner for desktop-optimal modules (PBN Analytics)
        └── __tests__/                  # Vitest + RTL test suite for all shared mobile primitives
```

### 4.2 Unified Global Mobile Shell (`< 768px` — Zero Floating Chrome)

- **Sticky `MobileTopBar` (`sticky top-0 z-40 h-14 pt-safe`):**
  - **Left:** Back / Home button (`44×44px`) on inner routes, or MPK logo on `/`.
  - **Center:** Concise current page title (e.g., `Insight Hub`, `Analisis Kinerja`, `Plt./Plh.`).
  - **Right:**
    1. **Compact Session Pill** (when authenticated): displays remaining session time, shifts to amber/rose below 5 minutes, 1-tap triggers `refreshSession()`.
    2. **Quick AI Chat icon button (`44×44px`)** (authenticated users) — opens `ChatWidget` in full-screen `100dvh` sheet mode (no floating FAB!).
    3. **Menu / Profile Avatar button (`44×44px`)** — opens `MobileAccountDrawer`.
- **`MobileAccountDrawer` (Slide-over Sheet from right):**
  - Identity block: Avatar, User Name, Authority Level, live WIB Clock, Session Countdown + **"Perbarui Sesi"** button.
  - **Appearance Switcher:** 3 large touch tiles (`Default`, `Dark`, `Light`).
  - **Landing Mode Toggle:** `Legacy` / `Alternative`.
  - **Integrated Tools (No Floating Widgets):**
    - **PBN Auto Assistant (AI Chat)** → opens full-screen chat sheet.
    - **Kirim Feedback** → opens bottom/full-screen feedback sheet.
    - **Uji Koneksi API** → opens diagnostics dialog.
    - **Patch Notes** & **Catatan Staging** → opens scrollable sheet.
  - **Account Action:** Sticky bottom `Keluar` / `Masuk` button with `pb-safe`.
- **Desktop (`>= 768px`):** Keeps existing floating draggable `AppToolbar` + bottom-right `ChatWidget` & `FeedbackWidget` untouched.

### 4.3 Viewport & CSS Foundation (`index.html` & `index.css`)
- Add `viewport-fit=cover` to `frontend/index.html`.
- Add safe-area utility classes (`.pt-safe`, `.pb-safe`), dynamic viewport sizing (`100dvh` / `90dvh`), `16px` mobile form input rule (`@media (max-width: 767px)`) to stop iOS Safari auto-zoom, `@media (hover: none)` hover-tooltip suppression, and complete `html[data-theme="light"]` overrides for every `.mobile-*` surface.

---

## 5. Ultra High Priority Deep-Dive Blueprints

### 5.1 ULTRA HIGH PRIORITY #1 — Insight Hub (`/insights`)

#### A. Insight Hub Shell, Filters & Core Tabs
- **Top Navigation Tabs** (`Overview`, `Proyeksi Pensiun`, `Standardisasi Unit`, `Estimasi Biaya Mutasi`, `Download Data`):
  - Single-row horizontally scrollable pill bar (`overflow-x-auto snap-x whitespace-nowrap`) that auto-scrolls the active tab into view.
- **Global Filters (`InsightFilters.tsx`):**
  - Triggered via header **"Filter (N)"** button → opens `BottomSheet` with accordion groups (`Usia`, `Masa Jabatan`, `Nama`, `Eselon`, `Pendidikan`, `Region`, `Unit`, `Rumpun`, `Zona`) and sticky footer (`Reset` + `Terapkan`).
  - Active filter chips strip scrolls horizontally with a sticky `Reset Semua` pill.
- **Overview & Proyeksi Pensiun (`InsightCharts.tsx`, `WorkforceOutlook.tsx`):**
  - KPI cards in `grid-cols-2` compact layout; retirement wave horizon buttons (`3 Bln`, `6 Bln`, `1 Th`, `2 Th`, `5 Th`) in scrollable segmented strip.
  - Employee list popups (`InsightModals.tsx`) render as `FullScreenSheet` with **Mobile Summary Cards** (Nama/NIP, Unit, Eselon, Tanggal Pensiun / Masa Jabatan) + sticky search box.
- **Standardisasi Unit — Peta ABK (`AbkMapPanel.tsx`, `AbkMapSummaryStrip.tsx`):**
  - Summary strip: `grid-cols-2` compact KPI tiles + full-width status bar.
  - Map wrapped in `TouchMapGuard`: vertical page scroll works naturally; 1-tap **"Interaksi Peta"** unlocks pan/zoom, paired with horizontal scrollable **Region Preset pills** (`Indonesia`, `Sumatera`, `Jawa`, `Kalimantan`, `Sulawesi`, `Bali & Nusra`, `Maluku & Papua`) and `44×44px` `+` / `−` / `Reset` controls.
  - **Tap Unit Marker → `BottomSheet` Unit Inspector** (Unit Name, Zona badge, Kelas, Bezetting vs Standar, %, Gap, `-1 Th Pensiun` projection, and Admin toggle `Aktifkan/Nonaktifkan` + `Buka Standar Unit`).
  - Unit table below map defaults to **Mobile Summary Cards** (`Kartu` \| `Tabel` toggle).
  - Compact **"Simulasi Mutasi"** prominent CTA button in the Standardisasi Unit header to launch the full mobile Simulasi Mutasi Studio.
- **Estimasi Biaya Mutasi (`FlightEstimateTab.tsx`, `RouteArcMap.tsx`):**
  - Sub-tabs (`Simulator Rute`, `Cache Tarif`, `Riwayat Sesi`) as clean 3-item segmented control.
  - `EstimateControls`: stacked Origin → Swap button → Destination; tapping Origin/Destination opens a `FullScreenSheet` searchable unit picker (`UnitSearchSelect` mobile mode) so keyboards never crush dropdowns.
  - `RouteArcMap`: wrapped in `TouchMapGuard` + prominent `Fit Rute` button + 1-tap external links to Google Maps & Google Flights.
  - `CostBreakdownPanel`, `SavedCachePanel`, and `EstimateHistoryPanel` default to Mobile Summary Cards.

---

#### B. SUPER PRIORITY — Simulasi Mutasi Major Mobile Rework (`MutationSimulationPanel.tsx` & `SimulationBeforeAfterMap.tsx`)

> **Refactoring Strategy (250-Line Rule):** Extract shared state/handlers out of the 1,531-line `MutationSimulationPanel.tsx` into `frontend/src/features/insight/simulation/useMutationSimulation.ts`, and build dedicated mobile-first studio components (`<= 250 lines` each) under `frontend/src/features/insight/simulation/components/`.

##### 1. Dedicated Mobile Studio Shell (Contextual Top Bar + Contextual Bottom Bar)
Because Simulasi Mutasi requires **deep multi-step mobile editing** (switching scenarios, queuing multiple employee transfers, reviewing impacted units, flipping maps, and finalizing/reverting drafts), it gets a dedicated full-focus mobile workspace layout below `MobileTopBar`:

- **Sticky Contextual Top Bar (`SimulationMobileHeader.tsx`):**
  - **Row 1 (Scenario Switcher + Back):**
    - Left: `← Peta ABK` back icon button (`44×44px`).
    - Center: **Tappable Scenario Selector Pill** displaying active scenario name + status dot (`Finalized` emerald / `Draft Pending` amber / `Draft Baru` slate). Tapping opens the **Scenario Manager Bottom Sheet** (switch between scenarios with item counts & badges, `+ Skenario Baru`, or jump to Rename/Delete).
    - Right: `⋯` Overflow button opening quick actions (`Upload Excel`, `Download Template`, `Kembalikan ke Finalisasi Terakhir`, `Info Skenario`).
  - **Row 2 (4-Tab Segmented Bar):**
    - Compact sticky tab bar: **`Mutasi (N)`**, **`Dampak (N)`**, **`Peta`**, **`Info`** + tiny context pill (`Total · Saat Ini` / `Staf · -1 Th`).

- **Sticky Contextual Bottom Command Bar (`SimulationMobileActionBar.tsx`, `pb-safe`):**
  - Anchored to the bottom *only inside Simulasi Mutasi* (never overlaps global chrome because global floating FABs & global bottom nav are disabled on mobile):
    - **On `Daftar Mutasi` tab:**
      - Primary Left Button (`flex-1`, `h-11`): **`+ Tambah Mutasi`** → launches full-screen Manual Add Studio.
      - Primary Right Button (`flex-1`, `h-11`): **`Finalisasi`** (glows/highlights when `has_pending_changes === true`, shows `✓ Final` muted state when synced).
      - Quick Icon Button (`44×44px`): **`Excel`** (opens `Upload Excel` bottom sheet).
    - **On `Ringkasan Dampak` or `Peta` tab when `!is_finalized` or `has_pending_changes`:**
      - Displays a contextual action bar: **"Ada perubahan draft belum difinalisasi"** + 1-tap **`Finalisasi`** (and **`Revert`** button if `canRevert`) — zero scrolling back to the top!
    - **On `Ringkasan Dampak` / `Peta` when synced:**
      - Collapses cleanly to maximize map/card viewing area (or shows compact `+ Tambah Mutasi` quick button).

##### 2. Deep Mobile Editing — Full-Screen Manual Add Flow (`MobileManualMoveSheet.tsx`)
Replaces the cramped 1-modal desktop layout with a keyboard-proof `FullScreenSheet` (`100dvh`):
- **Sticky Header:** `"Tambah Mutasi"` + **`Antrean (N)` Pill Button** on the right (tapping slides up a sub-sheet to review/edit/remove queued employees so the queue never crowds the search area) + Close `×`.
- **Focused Vertical Editing Flow (16px inputs, zero keyboard overlap):**
  1. **Step 1 — Pilih Pegawai:**
     - Search input (`enterKeyHint="search"`, placeholder `"NIP / Nama / Unit…"`) + `44px` **`Cari`** button.
     - Matching results render as spacious tap cards (Nama, NIP, Unit Asal, Eselon/Staf/Pensiun `<1 th` badges).
     - Upon selection, collapses into a clean **Selected Employee Summary Card** with a `Ganti` button so vertical space immediately opens up for Step 2.
  2. **Step 2 — Pilih Unit Tujuan (Dedicated Full-Screen Sub-Picker):**
     - Renders as a tappable selector card (`"Pilih Unit Tujuan…"`).
     - Tapping opens **`MobileUnitPickerSheet.tsx`** (auto-focused search by nama/kode/kelas/provinsi, automatically excluding source unit, displaying each unit's `Kelas · Provinsi` AND live **Bezetting/ABK status pill** so decision-makers pick understaffed units accurately on mobile!).
  3. **Step 3 — Catatan (Opsional):**
     - Clean single-line text input (`16px`).
- **Sticky Bottom Footer (always pinned above safe area / keyboard):**
  - Secondary Button: **`+ Antrean`** (stages current move, clears inputs for rapid next employee, shows subtle inline confirmation toast `"Ditambahkan ke antrean (N)"`).
  - Primary Button: **`Simpan (N)`** (bulk-saves all queued + active move directly to draft via `bulkUpsertAbkMutationSimulationItems`, closes sheet, highlights **`Finalisasi`** in the bottom command bar).

##### 3. Tab-by-Tab Mobile Views inside Simulasi Mutasi
- **Tab 1 — `Daftar Mutasi` (`MobileMovesList.tsx`):**
  - Default **Mobile Summary Cards** (with optional `Tabel` toggle):
    - Card top: Employee Name + NIP + status chips (`Eselon`, `Staf`, `Pensiun <1 th`, `Tidak di DB`, `Unit sama`).
    - Route visualization: `Unit Asal` → **`Unit Tujuan`** (clear visual arrow row).
    - Optional Notes line.
    - Action row: Tap `Ubah Tujuan` (re-opens `MobileUnitPickerSheet` for quick 1-tap reassignment!) or `Hapus` (with confirmation prompt/sheet to prevent accidental thumb taps).
  - Compact in-list search bar + quick filter chip (`Perlu Perhatian` when `unresolved_count > 0` or `is_same_unit`).
- **Tab 2 — `Ringkasan Dampak` (`MobileImpactList.tsx`):**
  - Top 3-column mini KPI strip (`Unit Terdampak`, `Mutasi Efektif`, `Status Berubah`).
  - Filter toggle pill: **`Hanya Status Berubah`** (instant executive triage on small screens).
  - Default **Mobile Impact Cards** (with optional `Tabel` toggle):
    - Card header: Unit Name + `Kelas · Provinsi` + `+In` / `-Out` pills.
    - Split comparison box:
      - **Sebelum:** `Bez / Std` (`%`, `gap`) + colored status pill.
      - **→**
      - **Sesudah:** `Bez / Std` (`%`, `gap`, net delta) + colored status pill (ring highlight if status changed).
- **Tab 3 — `Peta Sebelum & Sesudah` (`MobileBeforeAfterMap.tsx`):**
  - **Single-Canvas Instant Flip (Default on `< md`):**
    - Instead of stacking two cramped maps, renders **one large interactive map (`h-[340px]`)** with a high-contrast segmented toggle right above it: **`[ Sebelum ] | [ Sesudah ]`**.
    - Preserves exact `d3-zoom` transform when flipping so markers visibly shift color in place!
    - Includes optional secondary toggle for `Tumpuk` (stacked view) if desired.
  - Wrapped in `TouchMapGuard` + scrollable Region Preset pills + `44×44px` zoom controls.
  - **Tap Marker → `BottomSheet` Before/After Diff Card** showing unit name, incoming/outgoing counts, Before vs After Bezetting/%, and status transition badge (replaces desktop hover-only tooltip).
- **Tab 4 — `Info Skenario` & `Upload Excel` Sheet:**
  - `Upload Excel` renders as a `BottomSheet` with tappable radio cards (`Append` vs `Replace`), `Download Template (.xlsx)`, native file picker, and scrollable row-error cards.
  - `Info Skenario` renders stacked `16px` inputs, full-width Save/Delete buttons, and a compact 3-row audit metadata card.

---

### 5.2 ULTRA HIGH PRIORITY #2 — Analisis Kinerja (`/analisis-kinerja`)

> **Refactoring Strategy (250-Line Rule):** Extract mobile views into `frontend/src/features/performance/components/mobile/` (`<= 250 lines` each) rather than modifying the 5,170-line `PerformanceAnalysisFeature.tsx` inline.

- **Compact Mobile Header & Period Selector:**
  - Replace desktop header + collapsible sidebar with a clean 2-row header:
    - Row 1: Compact **Period Selector Dropdown / Pill** (e.g., `TW II 2026 ▾`) + **"Kelola Dataset"** button (opens dataset/upload/sync options in a `BottomSheet`, role-gated to Super Admin) + **"Laporan"** button.
    - Row 2: Scrollable 4-tab bar (`Overview`, `Unit Eselon II`, `Daftar Pegawai`, `Mining PDF`).
- **Tab 1 — Overview:**
  - KPI metrics in `grid-cols-2` compact cards (Total Pegawai, Rata-rata NPK, NPK 120, Rata-rata NKP Akhir, Sangat Istimewa, Koreksi).
  - Multi-select filters (`Unit Eselon II`, `Eselon III`, `Eselon IV`, `Eselon`) moved into a sticky **"Filter Overview (N)"** button opening a `BottomSheet` with searchable checkbox lists and `Terapkan`.
  - Visuals (`Histogram`, `StatusDistribution`, `UnitSangatIstimewaBarChart`): responsive containers; dense horizontal/vertical bar charts scroll smoothly inside a bounded container with readable labels.
- **Tab 2 — Unit Eselon II (`MobileUnitCardList.tsx` — Default Summary Cards):**
  - Replaces the 22-column (~2,800px) table by default on `< md` with **Expandable Hierarchical Unit Cards**:
    - Header: Unit Eselon II name + Pegawai count badge + Gap Status delta pill (`+N` emerald / `-N` rose).
    - 2×2 key metric grid: `Rata-rata NPK`, `NPK Maks (%)`, `Koreksi (%)`, `NKP Akhir S. Istimewa`.
    - Action row: **`Drilldown Es. III/IV`** (expands nested child unit cards smoothly) + **`Bandingkan`** (opens `UnitComparisonDialog` as `FullScreenSheet`).
  - Top bar includes search input, Eselon filter sheet trigger, sort dropdown (`Gap Status`, `NPK Maks %`, `Rata-rata NPK`, `Pegawai`), and **`Kartu` \| `Tabel`** toggle (`Tabel` opens Lite View inside `ResponsiveDataView`).
- **Tab 3 — Daftar Pegawai (`MobileEmployeeCardList.tsx` — Default Summary Cards):**
  - Sticky Search Bar (Nama / NIP) + **`Filter (N)`** button opening `BottomSheet` (Unit, Eselon, Status NKP, Formula, numeric range min/max inputs instead of tiny desktop column sliders) + **`Kartu` \| `Tabel`** toggle.
  - Each **Employee Summary Card** shows:
    - Nama + NIP + Eselon/Unit subtitle.
    - Formula pill (`70:30` / `90:10` / `50:50`) + Status NKP Akhir badge.
    - Compact score strip: `NPK` · `NKP Hitung` · `Koreksi` · **`NKP Akhir`**.
    - Tap card → expands full score breakdown or opens `PerformanceRecordEditor` (for authorized editors) in a `FullScreenSheet` (`100dvh`).
  - Clean mobile pagination bar (`‹ Sebelumnya` · `Hal X / Y` · `Berikutnya ›` with `44px` buttons).
- **Laporan Kinerja (`PerformanceReportModal.tsx`):**
  - On `< md`, sticky header puts **`Unduh PPTX`** as primary CTA, with scaled horizontal-scroll / pinch-friendly slide previews and a concise executive summary fallback.

---

## 6. Tier 2, Tier 3 & Tier 4 Module Summary

### Tier 2 — Daily Operational Tools
- **Manajemen Plt./Plh. (`/manajemen-plt-plh`):**
  - Default **Mobile Assignment Cards** replacing `min-w-[1100px]` table (Jabatan, Pejabat Plt./Plh. + NIP, Masa Berlaku + status badge, tap for full details/edit).
  - Add/Edit modal becomes `FullScreenSheet` (`100dvh`, `16px` inputs).
- **Bahan Pendukung MPK (`/bahan-pendukung-mpk`):**
  - Sticky search + horizontally scrollable cluster chips (`Mutasi`, `Kinerja`, `Grading`, `Research`, `IT`, custom).
  - Default **Mobile Document Cards** with prominent 1-tap **"Buka Tautan"**, version badge (`vN`), lock badge, and `⋯` overflow sheet (Version Control, Edit, Refresh, Archive).
  - High-security password dialog optimized for mobile password managers.
- **Summary PDF by Groq (`/summary-pdf-groq`):**
  - Auto-collapse upload/settings panel into a compact summary bar once a summary is generated, giving full-screen readable `.pdf-summary-markdown` with sticky `Salin` / `Unduh .md` bar.

### Tier 3 — Standard Operational Workflows
- **Generate ND Undangan Pelantikan (`/undangan-pelantikan`):** Agenda cards + participant Lite cards with 1-tap `Daring` / `Luring` switch and sticky download bar (DOCX/ZIP).
- **Penyusunan Kandidat (`/penyusunan-kandidat`):** Workspace selector dropdown/sheet replacing left sidebar; candidate cards with Pertimbangan sheet & Single/Batch PPTX export.
- **Fragment Petikan (`/fragment-petikan`):** Single-column form, prominent tap file picker, `inputMode="numeric"` inputs, collapsible guide accordion.
- **Admin Console (`/admin` + `TemplateStudioTab`):** Horizontal scrollable section tabs replacing sticky left nav; mobile summary cards for Accounts & Feedback; dropdown `SlotSelector` for Template Studio.

### Tier 4 — Proportional / Non-Priority Modules
- **PBN Analytics (`/pbn-analytics` — `AnalyticsPage.tsx`):**
  - Display a clear pre-usage warning on `< 768px` (`DesktopOptimalWarning`: *"Modul PBN Analytics lebih optimal diakses melalui komputer/desktop untuk olah data massal."* with a **"Lanjutkan Tetap di Mobile"** button and **"Kembali ke Beranda"** option).
  - Keep layout proportional and non-broken: hide vertical drag resizer on `< lg`, move upload/cleaning tools into a collapsible drawer/accordion, constrain `DataTable` horizontal scroll & center column filter popover so nothing clips off-screen.
- **Analisis Mutasi (`/analisis-mutasi` — `MutationAnalysisPage.tsx`):**
  - Marked experimental / low priority. Ensure stepper labels, cards, tables, and Talent Finder modal fit within `360px` viewport with zero horizontal page overflow (no dedicated mobile redesign).

---

## 7. Phased Implementation Roadmap (Priority-Driven)

Each phase ships independently and must pass all CI gates (`tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`) with zero desktop regression.

### Phase 0 — Mobile Foundation & Zero-Floating Shell
- `index.html` (`viewport-fit=cover`) + `index.css` (safe areas, `100dvh`, `16px` mobile inputs, coarse-pointer rules, light-theme mobile tokens).
- `useViewport.ts` + `BottomSheet.tsx` + `FullScreenSheet.tsx` + `ResponsiveDataView.tsx` + `TouchMapGuard.tsx` + `DesktopOptimalWarning.tsx`.
- `MobileTopBar.tsx` + `MobileAccountDrawer.tsx` replacing floating `AppToolbar`, `ChatWidget` FAB, and `FeedbackWidget` FAB on `< 768px` (restoring session timer & refresh on mobile).
- Polish `LoginPage` and `LandingView` / `LandingHero` (disable touch parallax, scrollable filter chips, `44px` tap targets).

### Phase 1 — ULTRA HIGH PRIORITY: Insight Hub + Simulasi Mutasi Major Rework
- `InsightHubPage` shell: scrollable tabs, `BottomSheet` filters, 2-col KPIs, mobile `InsightModals`.
- `AbkMapPanel` & `FlightEstimateTab` (`RouteArcMap`, `EstimateControls`, `UnitSearchSelect` mobile picker): `TouchMapGuard`, tap-to-inspect bottom sheets, Mobile Summary Cards.
- **Simulasi Mutasi Deep Rework:** extract `useMutationSimulation.ts` + build `SimulationMobileHeader`, `SimulationMobileActionBar`, `MobileManualMoveSheet` + `MobileUnitPickerSheet` + Queue drawer, `MobileMovesList`, `MobileImpactList`, and single-canvas flip `MobileBeforeAfterMap`.

### Phase 2 — ULTRA HIGH PRIORITY: Analisis Kinerja
- Extract mobile subcomponents into `features/performance/components/mobile/`:
  - Compact period switcher & dataset sheet.
  - Overview `BottomSheet` multi-select filters & responsive charts.
  - `MobileUnitCardList.tsx` (default cards + Eselon III/IV drilldown + `Kartu` \| `Tabel` toggle).
  - `MobileEmployeeCardList.tsx` (default cards + search/filter sheet + full-screen `PerformanceRecordEditor`).
  - Mobile-adapted `PerformanceReportModal` (prioritized PPTX download).

### Phase 3 — Tier 2 Daily Operational Tools
- Mobile Summary Cards & `100dvh` sheets for `PltPlhManagementPage` and `MpkDocumentPage`.
- Collapsible upload bar & sticky Markdown action bar for `PdfSummaryPage`.

### Phase 4 — Tier 3 Workflows & Tier 4 Proportional Fit
- `PelantikanAgendaPage`, `CandidatePreparationPage`, `FragmentPetikanPage`, `AdminPage` (+ `TemplateStudioTab`).
- `AnalyticsPage` pre-usage desktop warning (`DesktopOptimalWarning`) + proportional fit & centered filter sheet.
- `MutationAnalysisPage` proportional overflow check only.
- Full 13-route QA sweep at `360px` & `390px` across all 3 themes (`default`, `dark`, `light`).

---

## 8. Verification & Quality Gates

1. **Zero Horizontal Overflow Invariant:** At `360px` width, `document.documentElement.scrollWidth <= window.innerWidth` on all 13 routes.
2. **Zero Floating Clutter on `< 768px`:** Verify no draggable toolbar capsule and no floating bottom-right Chat/Feedback FABs render below `768px`.
3. **Touch Target Floor:** All interactive buttons, tabs, and triggers `>= 44×44px` on `< 768px`.
4. **Simulasi Mutasi Deep-Edit Verification:** End-to-end mobile flow tested via RTL (`375px`): create/switch scenario → search employee → pick target unit in full-screen picker → queue multiple moves → bulk save → inspect move cards → finalize via sticky bottom bar → inspect impact cards → flip Before/After map → revert draft.
5. **Theme Parity:** Every new mobile component verified in `default`, `dark`, and `light` themes.
6. **Desktop Non-Regression & CI:**
   - Desktop layouts (`1280px+`) and `@media print` rules remain untouched.
   - All 4 CI checks pass with 0 errors: `npx tsc --noEmit`, `npm run lint`, `npm run test`, `npm run build`.
