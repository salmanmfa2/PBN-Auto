# Update Notes: Web 1.5.2 (Planned)

This note describes the planned scope for Web 1.5.2. Web 1.5.1 remains finalized; the items below are not a claim that 1.5.2 has shipped.

## Legacy Database Upload

- Add a God User Legacy Database Upload workflow to the Admin page.
- Accept PBN Open CSV, XLSX, and XLS files together with a year and quarter.
- Validate the source schema, NIP values, and reference mappings before applying changes.
- Create or replace `fetch_pbnopen_q#_YYYY` and its matching `dt_employee_q#_YYYY` tables.
- Make created legacy employee tables available dynamically in Analisis Kinerja's employee-reference selector.
- Replace existing data for the same year and quarter only after confirmation.
- Map legacy source alias `II.B` to reference label `II.A` (`eselon_id = 2`) where the source data requires it.

## Summary PDF by Groq

- Added `Summary PDF by Groq` to both landing-page layouts.
- Users can upload PDF files up to 25 MB and 300 pages.
- The backend extracts selectable text and sends it to Groq with a configurable summary instruction.
- Long PDFs are divided into text chunks, summarized separately, then combined into one Markdown summary.
- The UI displays, copies, or downloads the generated Markdown summary.
- Image-only/scanned PDFs are not OCR-processed and return a clear extraction error.

## Analisis Kinerja module performance improvement

- Reduce period-switch latency by caching dashboard snapshots per period.
- Add revision-based invalidation so changing `Nilai Koreksi`, running batch corrections, undoing corrections, syncing EPRIDE, uploading or deleting a period refreshes only the affected period and dependent comparison periods.
- Keep other period snapshots reusable while the data is unchanged.
- Load the Daftar Pegawai and other inactive-tab data only when that tab is opened.
- Return Daftar Pegawai to on-demand loading and exclude employee-record responses from browser caching and adjacent-period preloading.
- Page, filter, search, and sort employee records in SQL so only the requested 50-row page is processed and returned.
- Show cached Dashboard data immediately during period changes and silently refresh it from the server.
- Preload adjacent periods only after the active period has loaded, if profiling confirms that the background work is safe.
- Do not clear all period caches when only one period or correction revision changes.
- EPRIDE sync applies only nonzero Pride corrections; zero or unmatched NIPs preserve existing corrections.
- EPRIDE conflicts support individual selection, Accept All Pride, or Ignore All Pride. Accept All uses the most recent submitted Pride value.
- The sync confirmation preview includes existing/Pride values and can hide matched scores.
- Correction edit logs are loaded and cached per period. EPRIDE sync clears only the affected period log.
- Measure cold-period, warm-period, and cached-period switching times before claiming an improvement.
- Added a `Mining PDF SKEP NKP` tab inside Analisis Kinerja with a Coming Soon development view.
- Added full-view Unit Eselon II columns for Rata-rata NKO and Rata-rata NKP Perhitungan. They are sourced from `nko` and `nkp_perhitungan` respectively and are included in unit comparison dialogs.

## Validation scope

- Preserve all existing Dashboard, employee-record, correction, export, and period-comparison behavior.
- Verify stale-cache prevention after manual correction, batch correction, undo, upload, delete, and EPRIDE synchronization.
- Confirm that period switching no longer refreshes inactive tabs.
- Report measured performance results only after baseline and post-change timing are available.

## UI Improvement
- Admin Page UI refinement
- Removing UI inconsistencies in `Analisis Kinerja` and `PBN Analytics`
