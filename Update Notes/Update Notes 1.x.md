# Update Notes 1.x

Consolidated release notes for all 1.x Web and Desktop releases (newest first).

---

<!-- Source: Update Notes 1.7.3 Web.md -->

# Update Notes: Web 1.7.3

> Catatan ini mencakup pembaruan terbaru setelah **1.7.2** (serta hal-hal yang belum tercantum pada rilis final **1.7.1**). Dokumen 1.7.1 tidak diubah.

## 1. Simulasi Mutasi SDM (Insight Hub → Standardisasi Unit)

- **Skenario Bersama Berbasis Database**: Menambahkan tabel `abk_mutation_simulations` dan `abk_mutation_simulation_items` (dengan migrasi otomatis kolom `finalized_by`, `finalized_at`, `finalized_snapshot_json` di `backend/app/history_db.py`) agar skenario simulasi dapat dibuat, disimpan, dan digunakan bersama oleh tim.
- **API & Hak Akses**: Menambahkan router `/insights/pbn/database/abk-simulations` (`backend/app/api/abk_mutation_simulations.py` & `backend/app/services/abk_mutation_simulation_service.py`) yang dilindungi hak akses `insights-beta` level **Edit** dan diblokir untuk akun `Visitor`.
- **Alur Draft, Finalisasi & Revert**:
  - Pengguna dapat menyusun atau mengubah draft mutasi kapan saja.
  - Tombol **Finalisasi** (`POST .../finalize`) menyimpan snapshot finalisasi untuk menghitung **Ringkasan Dampak** dan **Peta Sebelum & Sesudah**; tombol otomatis nonaktif jika tidak ada perubahan draft baru dan aktif kembali bila ada perubahan.
  - Tombol **Kembalikan ke Finalisasi Terakhir** (`POST .../revert`) mengembalikan daftar draft ke snapshot finalisasi terakhir.
- **UI 4 Tab & Popup**:
  - **Daftar Mutasi**: Pemilih skenario, kontrol finalisasi/revert, tabel daftar mutasi draft, serta popup **+ Tambah Manual** dan **Upload Excel**.
  - **Popup Tambah Manual**: Pencarian multi-kata kunci (`NIP`, `Nama Gelar`, `Unit Kerja`) yang diproses saat tombol **Cari** ditekan (atau `Enter`), dropdown **Unit Tujuan** yang dapat dicari dengan mengetik, serta **Antrean Mutasi** (staging beberapa pegawai sekaligus sebelum disimpan dalam satu transaksi melalui `POST .../items/bulk`).
  - **Popup Upload Excel**: Unduh template `.xlsx` (`Simulasi Mutasi` + `Referensi Unit Aktif`), impor mode **Append** (upsert NIP yang sama) atau **Replace**, lengkap dengan laporan validasi per baris.
  - **Ringkasan Dampak**: Tabel perbandingan **Sebelum vs Sesudah** khusus unit terdampak (otomatis memperhitungkan kategori Staf `Es. 5,7,8,9,10` dan proyeksi pensiun `<1` tahun, mengikuti toggle Mode, Horizon, dan Skema aktif).
  - **Peta Sebelum & Sesudah**: Komponen `SimulationBeforeAfterMap.tsx` dengan peta berdampingan (zoom/pan tersinkronisasi, sorotan lingkaran biru untuk unit terdampak, dan tooltip perbandingan), hanya dirender saat tab dibuka dan skenario sudah difinalisasi.
  - **Info Skenario**: Ubah nama/deskripsi skenario, riwayat pembuat/pengubah/finalisasi, dan hapus skenario.

## 2. Peningkatan Peta Standardisasi Unit (Insight Hub)

- **Filter Wilayah Interaktif**: Memilih preset wilayah di atas peta (`Indonesia`, `Sumatera`, `Jawa`, `Kalimantan`, `Sulawesi`, `Bali & Nusra`, `Maluku & Papua`) kini sekaligus memfilter kelima kartu ringkasan, penanda peta, dan tabel daftar unit di sisi kanan (mencocokkan nilai region database seperti `Bali Nustra` dan `Papamama` beserta fallback provinsi). Kartu pertama otomatis menghitung ulang persentase serta label (`Pemenuhan <Wilayah>`) mengikuti mode dan horizon aktif.
- **Download PNG (Dark / Light Mode)**: Menambahkan tombol dropdown **Download PNG** di samping kontrol zoom peta utama (`frontend/src/components/insight/abkMapExport.ts`) dengan pilihan **Mode Gelap (Dark)** dan **Mode Terang (Light)** untuk mengekspor peta sesuai kondisi filter/zoom saat ini beserta 5 kartu KPI pada resolusi 2× (khusus peta utama Standardisasi Unit, tidak diterapkan ke peta simulasi).

## 3. Penyempurnaan Tampilan Light Mode

- **Insight Hub**: Membatasi scrim gelap hanya pada backdrop modal (`div.fixed`), memperbaiki kontras tombol netral/berwarna agar tidak tampak redup/abu-abu, memperbaiki header kolom tabel Standardisasi (`thead` / `bg-slate-950/95`), serta memperbaiki header bagian, tab, dan popup pada **Simulasi Mutasi**.
- **Landing Page**: Mengganti backdrop/vignette gelap pada mode legacy dengan latar terang yang bersih, memperbaiki hover kartu fitur (`group-hover/card`), judul greeting mode alternatif (`text-slate-50`), kontrol pencarian/filter hero, dan banner notifikasi Plt./Plh.
- **Analisis Kinerja**: Melengkapi override permukaan gelap, header tabel (`thead`), hover baris, serta tombol filter/roster pada tab **Unit Eselon II** dan **Daftar Pegawai** (tetap mempertahankan `.performance-action-toolbar`).

## 4. Pengujian & Verifikasi

- **Backend**: Menambahkan `backend/tests/test_abk_mutation_simulations.py` (CRUD skenario, pencarian multi-kata kunci `Nama Gelar`, alur draft/finalisasi/revert, bulk upsert, serta ekspor/impor Excel mode Append & Replace).
- **Frontend**: Menambahkan `frontend/src/components/__tests__/MutationSimulationPanel.test.tsx` (4 tab, guard peta sebelum finalisasi, popup manual dengan tombol `Cari`, searchable Unit Tujuan, staging antrean, dan upload Excel) serta memperluas `frontend/src/components/__tests__/AbkMapPanel.test.tsx` (filter wilayah pada kartu & tabel, serta ekspor PNG tema terang/gelap).
- **Verifikasi**: Seluruh pengujian backend (`pytest`), frontend (`vitest`), dan production build (`tsc -b && vite build`) berjalan lulus tanpa galat.

---

<!-- Source: Update Notes 1.7.2 Web.md -->

# Update Notes: Web 1.7.2

> Catatan ini mencakup perubahan yang belum tercantum pada rilis final **1.7.1**. Dokumen 1.7.1 tidak diubah.

## 1. No-Code Template Studio

- **Registri Slot Template**: Menambahkan 9 slot template DOCX/PPTX untuk sitasi Eselon III/IV, Baperjakat, profil kandidat, dan agenda pelantikan beserta kontrak placeholder, shape ID, serta aturan tabel.
- **API Admin Template**: Menambahkan endpoint `/api/templates` untuk daftar slot, detail slot dan riwayat, inspeksi file, unggah versi, aktivasi, rollback, reset ke bawaan, unduh versi/bawaan, hapus lembut, dan ringkasan/pratinjau render.
- **Keamanan OOXML**: Menolak ekstensi salah, magic ZIP palsu, ZIP rusak, manifest tidak lengkap, traversal, archive bomb, macro/ActiveX, XML berbahaya, relasi eksternal berbahaya, placeholder wajib yang hilang, serta shape ID wajib yang hilang.
- **Split-Run Placeholder**: Rekonstruksi teks placeholder DOCX dan PPTX dari beberapa XML run terpisah sehingga placeholder yang dipotong oleh format teks tetap dikenali.
- **Versi & Fallback**: Menyimpan template unggahan di `TEMPLATE_STORAGE_ROOT` atau `backend/local-data/templates`, memberi nomor versi monoton per slot termasuk setelah soft-delete, dan memilih template kustom aktif melalui `resolve_template()` dengan fallback otomatis ke template bawaan.
- **Admin UI**: Menambahkan tab **Template Studio** pada Admin Page dengan pemilihan slot, drag-and-drop inspeksi, status cocok/hilang/peringatan, riwayat versi, aktifkan/rollback, unduh, hapus, reset default, dan modal ringkasan pratinjau.

## 2. Pengujian

- **Backend**: Menambahkan `backend/tests/test_template_studio.py` untuk split-run DOCX/PPTX, penolakan keamanan, lifecycle upload-aktivasi-rollback-reset-hapus-unggah ulang, penyelesaian template aktif/bawaan, dan akses non-admin `403`.
- **Frontend**: Menambahkan `frontend/src/features/templates/__tests__/TemplateStudio.test.tsx` untuk rendering slot dan badge, pemblokiran aktivasi/unggah saat inspeksi gagal, serta konfirmasi rollback versi berstatus peringatan.
- **Verifikasi**: Menjalankan pengujian backend Template Studio, seluruh Vitest frontend, TypeScript build, dan lint frontend.

---

<!-- Source: Update Notes 1.7.1 Web.md -->

# Update Notes: Web 1.7.1

## 1. Pembaruan Insight Hub
- **Tab Download Data**: Menambahkan tab **Download Data** (`POST /insights/pbn/database/download/columns` dan `POST /insights/pbn/database/download`) untuk mengunduh dataset aktif `pbncleaner.fetch_pbnopen` dalam format **Excel (.xlsx)** atau **CSV (.csv)** sesuai filter aktif atau seluruh database. Seluruh kolom `fetch_pbnopen` dipilih secara default, sedangkan kolom referensi lokasi/standar ABK (`ref_abk_unit`: `Kode Unit`, `Tipe Unit`, `Kelas`, `Provinsi`, `Region`, `Latitude`, `Longitude`, `Nomenklatur`, `Standar ABK Total`, `Standar ABK Staf`) serta kunci referensi tabel (`pangkat_id`, `eselon_id`, `pendidikan_id`, `unit_kerja_id`, `rumpun_id`) tersedia sebagai pilihan opsional.
- **Perbaikan Hitungan Standar Staf (`Es. 5, 7, 8, 9, 10`)**: Menghubungkan kolom teks `Eselon` pada `pbncleaner.fetch_pbnopen` ke tabel referensi `pbncleaner.ref_eselon` (dengan cadangan lookup NIP ke `pbncleaner.dt_employee`) sehingga perhitungan `staff_bezetting` pada peta Standardisasi Unit berjalan akurat tanpa memerlukan kolom `eselon_id` langsung di `fetch_pbnopen`.
- **Aktivasi / Nonaktifkan Unit Kerja (`is_active`)**: Menambahkan kolom `is_active` pada `ref_abk_unit` dan `pbncleaner.ref_unit_kerja` (`008_add_unit_is_active.sql` serta migrasi startup) beserta endpoint `PATCH /admin/unit-standards/{unit_id}/active`. Super Admin dan God User dapat mengaktifkan atau menonaktifkan unit langsung dari bar detail unit pada Peta ABK maupun dari modal **Standar Unit (ABK)**; unit nonaktif dikecualikan dari ringkasan KPI aktif dan disembunyikan secara default dengan opsi **Tampilkan unit nonaktif**.

## 2. Pembaruan Analisis Kinerja DJPb
- **Resync Skor Manual**: Menambahkan tombol **Resync Skor** (`POST /performance/datasets/{period}/resync-calculated`) pada tab **Daftar Pegawai** untuk menghitung ulang `nkp_perhitungan`, `status_nkp_perhitungan`, `nkp_akhir`, dan `status` dari nilai database terkini (misalnya setelah pembaruan `nilai_koreksi` langsung via SQL) serta membersihkan cache dashboard.
- **Filter Eselon Multi-Pilih (`Unit Eselon II`)**: Mengubah filter Eselon pada tab **Unit Eselon II** dari dropdown tunggal menjadi dropdown checkbox multi-pilih (`unit_eselon: list[str]`) yang terhubung ke tampilan hierarki dan ekspor Excel.
- **Grafik Persentase `NKP Akhir Sangat Istimewa` per Unit (`Overview`)**: Menambahkan grafik batang horizontal di bawah bagian *Hukdis dan Dampak Pengurangan* yang diurutkan dari persentase tertinggi ke terendah sesuai filter aktif `Overview`, menampilkan nama unit ringkas (*Setditjen*, *Dit. [Singkatan]*, *Tenji*, nama provinsi untuk Kanwil), serta membandingkan `NKP Perhitungan` vs `NKP Akhir` dalam satu batang untuk memperlihatkan dampak koreksi.
- **KPI `Jumlah NPK 120` (`Overview`)**: Mengganti kartu *Rata-rata Nilai Koreksi* dengan **Jumlah NPK 120** yang menampilkan jumlah dan persentase pegawai dengan `NPK = 120` sesuai filter aktif beserta perbandingan periode sebelumnya.
- **Tata Letak Header Ringkas & Sidebar Dataset**: Memadatkan header judul/subjudul lebih tinggi di bagian atas dan memindahkan **Periode Aktif**, **Periode Dataset**, serta **Kelola Dataset** ke sidebar kiri yang dapat disembunyikan/dibuka (`Panel Dataset`) agar area utama fokus penuh pada konten analisis.

## 3. Toolbar & Kualitas Rekayasa
- **Mode Sembunyi Penuh Toolbar (`AppToolbar`)**: Menambahkan tombol sembunyi kedua (*Sembunyikan seluruh toolbar ke tepi kanan*) yang menyembunyikan seluruh kapsul toolbar menjadi panah tipis di tepi kanan layar (*Tampilkan toolbar*), melengkapi tombol sembunyi parsial alat tambahan.
- **Guardrail Arsitektur & CI**: Menetapkan aturan modularitas frontend pada `ARCHITECTURE.md` / `.cursorrules` / `CLAUDE.md`, mengonfigurasi Vitest + React Testing Library, menambahkan workflow GitHub Actions CI (`.github/workflows/ci.yml`), menghapus duplikasi TopoJSON dan halaman landing lama, serta merapikan penomoran migrasi SQL (`007_create_user_feedback.sql`, `008_add_unit_is_active.sql`).

## Validation scope
- Pengujian backend `pytest` (`tests/test_performance_kinerja.py`, `tests/test_pbn_dashboard.py`, `tests/test_unit_standards.py`) untuk resync skor, filter multi-eselon, grafik Sangat Istimewa, ekspor Download Data beserta kolom referensi, pemetaan staf `ref_eselon`, dan toggle `is_active`.
- Pengujian frontend `tsc --noEmit`, `oxlint`, `vitest run`, dan `vite build` untuk `PerformanceAnalysisPage`, `DownloadDataPanel`, `AbkMapPanel`, dan `AppToolbar`.

---

<!-- Source: Update Notes 1.7.0 Web.md -->

# Update Notes: Web 1.7.0

## Struktur Tab Insight Hub
- Insight Hub database menjadi pengalaman utama tanpa pembeda versi pada nama tampilan.
- `/insights` menjadi rute kanonik; `/insights-beta` dialihkan agar tautan lama tetap berfungsi.
- **Overview** menampilkan demografi, KPIs umum, dan distribusi yang tidak khusus pensiun atau standardisasi.
- **Proyeksi Pensiun** menampilkan kartu Pegawai Mendekati Pensiun, Evaluasi Rotasi, Proyeksi Gelombang Pensiun, dan Distribusi Masa Jabatan.
- **Standardisasi Unit** menampilkan Peta Pemenuhan Standar Pegawai (Bezetting vs ABK). Super Admin dan God User dapat membuka popup pengaturan Standar Unit (ABK) langsung dari tab ini.

## 1. Pemutakhiran Insight Hub

### a. Proyeksi Mutasi
- **Proyeksi Gelombang Pensiun**: Menambahkan panel proyeksi kumulatif pegawai yang akan memasuki batas usia pensiun (BUP 58 tahun; Eselon ID 2 dan 11 = 60 tahun) pada rentang **3 Bulan**, **6 Bulan**, **1 Tahun**, **3 Tahun**, dan **5 Tahun**, lengkap dengan rincian per kelompok Eselon dan 5 Unit Eselon II paling terdampak.
- **Daftar Pegawai Mendekati Pensiun**: Tabel popup pada kartu *Pegawai Mendekati Pensiun* dan panel proyeksi mendukung pemilihan rentang waktu, pencarian, ekspor CSV, serta menampilkan kolom **NIP**, **Nama Gelar**, **UE-II**, **Jabatan**, **Eselon**, **Age** (`.. Y .. M`), dan **Tanggal Pensiun**.
- **Evaluasi Rotasi & Masa Jabatan**: Menambahkan kartu KPI **Perlu Evaluasi Rotasi** (pegawai dengan masa jabatan ≥ 4 tahun penuh sejak `TMT Jabatan`), tabel popup daftar pegawai terurut dari masa jabatan terlama beserta ekspor CSV, serta grafik **Distribusi Masa Jabatan** (`<1 Th`, `1 - 3 Th`, `4 - 5 Th`, `6+ Th`).

### b. Analisis Standardisasi
- **Peta Pemenuhan Standar Pegawai (Bezetting vs. ABK)**: Menambahkan peta vektor interaktif 38 provinsi Indonesia (`/maps/indonesia-38-provinces.topo.json` dengan `d3-geo` dan `d3-zoom`) pada tab Standardisasi Unit untuk memantau tingkat pemenuhan pegawai per unit kerja dengan kode warna status (**Kurang `<75%`** merah, **Ideal `75–125%`** kuning, **Berlebih `>125%`** hijau, dan **Belum Diatur** abu-abu), zoom/pan bebas, zoom cepat per wilayah, filter **Tipe** (`A1`, `A2`, `Kantor Wilayah`, `Khusus`), bar status hover persisten (`Unselected` saat tidak disorot), panel detail unit, relasi Kanwil–KPPN, serta dukungan penuh tema terang (*light mode*).
- **Pemisahan Standar Total & Staf**: Mendukung pergantian tampilan antara **Total Standar** (seluruh pegawai termasuk pejabat struktural/pengawas) dan **Standar Staf** (`eselon_id` 5, 7, 8, 9, 10), serta simulasi **Proyeksi -1 Tahun Pensiun**.
- **Pengelolaan Standar Unit Kerja**: Mengambil tampilan **Standar Unit (ABK)** dari halaman Admin ke popup pada tab **Standardisasi Unit** di Insight Hub. Super Admin dan God User dapat mengatur `Total Standard` dan `Staff Standard` secara langsung atau melalui unduh template `.xlsx` dan impor massal Excel/CSV, dengan referensi lokasi dan koordinat unit dari `backend/data-source/Referensi_lokasi.xlsx` (tabel `ref_abk_unit`).
- **Optimasi Performa & Caching**: Menambahkan cache TTL 5 menit di backend (`pbn_dashboard_repository.py`) serta cache IndexedDB (`pbncleaner-insight-cache`) dan `localStorage` di browser (`insightCache.ts`) untuk dashboard, peta ABK, TopoJSON, dan preferensi tampilan peta.

## Validation scope
- Verifikasi perhitungan proyeksi pensiun 3/6/12/36/60 bulan, masa jabatan, dan daftar evaluasi rotasi terhadap filter aktif Insight Hub.
- Verifikasi sinkronisasi koordinat `Referensi_lokasi.xlsx`, edit/impor/ekspor standar pada popup **Standar Unit (ABK)** di tab Standardisasi Unit, serta pemisahan perhitungan `total_bezetting` dan `staff_bezetting` (`eselon_id` 5, 7, 8, 9, 10) pada peta pemenuhan standar.

---

<!-- Source: Update Notes 1.6.0 Web.md -->

# Update Notes: Web 1.6.0

## Bahan Pendukung MPK

- Replaces the previous Bahan Pendukung MPK placeholder with a functional document library.
- Supports new documents and version control records.
- New documents start at `v1`; version control creates separate `v2`, `v3`, and subsequent rows linked to the selected document.
- Version creation copies Name, Description, and Cluster from the selected source while allowing a new Document Link and Last Updates date.
- Editing a version updates only the selected version row.
- Deleting a version removes that row and renumbers all remaining active versions in the document group.
- Deleting the base `v1` row promotes the oldest surviving version to the base record and rebinds remaining versions.
- Supports clusters for Mutasi, Kinerja, Grading, Research, IT, and a free-text Other cluster.
- Supports search, cluster filters, active/archived/all status filters, cluster-then-name sorting, and paginated separate version rows.
- Supports archive/restore for the whole document group and permanent deletion only for archived document groups.
- Warns, but does not block, when a new document has the same name as an existing document.
- Supports a per-record `High Security Encryption` toggle.
- When enabled, the form requires matching Password and Confirm Password fields. The password is hashed with Argon2 and never returned or displayed.
- The document link is also stored encrypted, and clicking **Buka** requires the matching password before the decrypted link is returned.
- Without High Security Encryption, the document uses the normal plaintext-link workflow.
- Protected Edit, Delete, Archive, Restore, Permanent Delete, Refresh Last Updates, and Version Control mutations require the current password and are enforced by backend authorization.
- Each version row has its own per-row refresh action that sets Last Updates to the current date.
- `MPK_DOCUMENT_ENCRYPTION_KEY` should be configured in `backend/.env` with a stable, backed-up secret for production. Changing or losing the key makes existing encrypted links undecryptable.
- The document password does not derive or replace the server encryption key.
- The UI warns that a forgotten password cannot be recovered or displayed; the affected record must be deleted and recreated.
- Version rows copy the source record's security mode, password hash, and encrypted-link protection.
- Stores creator/editor names and timestamps and rejects future Last Updates dates.
- External document links are not restricted to OneDrive domains or a fixed link format.

## Validation scope

- Verify v1/v2/v3 creation, source metadata copying, selected-version editing, and version renumbering after deletion.
- Verify archive/restore affects all versions and permanent delete is blocked for active documents.
- Verify custom cluster storage/filtering, duplicate-name warnings, date limits, and menu Edit/View permissions.
- Verify wrong-password rejection for open, edit, version creation, refresh, delete, archive, restore, and permanent-delete mutations.
- Verify Fernet ciphertext at rest, Argon2 password hashes, and server-key stability across restarts.

---

<!-- Source: Update Notes 1.5.3 Web.md -->

# Update Notes: Web 1.5.3 (Planned)

This note describes the planned scope for Web 1.5.3. The update is not a claim that 1.5.3 has shipped.

## Analisis Kinerja — Daftar Pegawai

- Add and edit individual employee records within a saved period dataset.
- Use checkbox dropdowns to choose multiple Unit Eselon II, III, IV, and Eselon values for Overview filters.
- Size Daftar Pegawai filter controls to their resizable columns to prevent slider and filter overlap.
- Show the count and unit-total percentage of employees with an exact NPK score of 120 in Unit Eselon II.
- Include NPK in Daftar Pegawai Lite View. In Unit Eselon II, show the NPK Maksimal count in Full View and NPK Maksimal (%) in Lite View; sort each column by its displayed value.
- Add employees either from the employee-reference source saved with that period or by entering the employee identity and data manually.
- Store each record as an independent period snapshot; manual edits do not need to match the reference database.
- Offer existing period category values as dropdown choices while allowing custom values.
- Reject duplicate NIPs within a period, including NIP changes that collide with another record.
- Add a per-record `Formula Used` choice: `70:30`, `90:10`, or `50:50`. The selected ratio is used by both NKP Perhitungan and NKP Akhir and remains selected when that record's scores change. For Eselon II.A and III.A, the default is `50:50` when NKO is below NKP Awal and `90:10` when NKO is above it; users can still change the selection.
- Preserve scores already stored from existing and newly uploaded data during migration. Recalculate derived scores when a record is edited or when the original formula is restored.
- Restore the original formula for the selected period only, using the existing NKP Akhir rule.
- Keep an audit history of record creation, edits, and formula restoration, including the editor, timestamp, and old/new values.
- Restrict record changes and audit access to users with Analisis Kinerja Edit permission.

## Validation scope

- Verify reference lookup uses the employee source saved for the selected period; older datasets without source metadata default to `fetch_pbnopen`.
- Verify duplicate NIPs, formula persistence, score recalculation, period-scoped restoration, and audit history.
- Confirm add/edit controls remain usable in Full View and Lite View.

---

<!-- Source: Update Notes 1.5.2 Web.md -->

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

---

<!-- Source: Update Notes 1.5.1 Web.md -->

# Update Notes: Web 1.5.1

## Analisis Kinerja

- Added an Eselon-level filter to the Unit Eselon II tab. It filters the Unit Eselon II/III/IV metrics and period comparisons without changing the Overview filters.
- The Unit Eselon II Excel export follows the selected Eselon filter.
- Updated the Overview's **Rata-rata Nilai Koreksi** calculation to divide the sum of all correction values by the number of nonzero corrections, excluding zero values from the denominator. The average is unavailable when there are no nonzero corrections.
- Added a **Wildcard Compare** action to Daftar Pegawai. It accepts the full semicolon/comma Kinerja CSV format, matches NIPs against the active Daftar Pegawai filters/search, and shows only differing rows in a modal with optional CSV download. It is a one-time comparison and does not cache uploaded data.
- Repositioned the Unit Eselon II **Eselon** filter as a compact control inside the table action toolbar.

## Accounts and sessions

- Increased the authenticated session expiry from one hour to two hours. Session refresh and expiry checks use the same two-hour limit.

## Penyusunan Kandidat

- Batch and Single exports both generate PPTX presentations with a separate slide for each candidate where required. Single export no longer creates a ZIP of separate PPTX files.
- Batch candidate cards now replace the `Masa Kerja` tenure placeholders using each employee's `TMT Jabatan`, with durations calculated in years and months.
- Candidate records stage database-derived profile fields and Pertimbangan for manual review/editing before export. Export uses the staged values when they have been reviewed or changed; if no edit is made, the initial database values remain.
- The Single format includes the **Tour of Duty** field from `ref_history_jabatan.Jabatan` (up to three nonempty lines). Candidate staging now fetches this history initially, and legacy blank staged history falls back to the live history value. The Batch format does not include Tour of Duty.

## Insight Hub

- Insight Hub now supports employee-name keyword search by `fetch_pbnopen.Nama Gelar` above the filter panel.
- The employee table supports choosing visible/exported columns, while retaining the default preview columns.
- Replaced the Pendidikan Dominan card with the live Employee Nearing Retirement count. Employees in Eselon IDs 2 and 11 use age 60; all other employees use age 58. The count includes employees retiring within the next 3 calendar months.

## Menu authorization

- Fixed the Set Auth Menu save button, which was disabled because it checked for 9 menu policies while the application has 11.
- Set Auth Menu now permits Guest/Level 0 as a Minimum Edit level for any menu policy. Edit level must still not be lower than View level. This enables temporary/local guest editing permissions without requiring a permanent account.

---

<!-- Source: Update Notes 1.5.0 Web.md -->

# Update Notes: Web 1.5.0

This note consolidates Web 1.5.0 implementation work not already covered by the Web 1.4.1 notes. The toolbar Patch Notes panel now includes a Web 1.5.0 entry, while the application version label remains 1.4.1; this does not announce that 1.5.0 has shipped.

## Analisis Mutasi/Promosi

- Added the experimental **Analisis Mutasi/Promosi** menu and Administrator/Pengawas workspace workflow.
- Workspaces support title, TMT, description, status, editing, and deletion. Each workspace owns its dataset; uploaded and cleaned files are persisted and restored when the in-memory cache is cleared.
- Administrator workspaces use Sitasi Es.III cleaning; Pengawas workspaces use Sitasi Es.IV cleaning. Data Load derives NIP from `Nama/NIP` and checks it against `pbncleaner.dt_employee`, preserving NIP values as text to avoid Excel precision loss.
- Employee lookups enrich the cleaned data with `Masa Jabatan`, calculated from `dt_employee.TMT Jabatan` through the current date.
- `Kategori` is assigned using the workspace-specific `dt_employee.eselon_id` mapping:

| Workspace | Eselon IDs | Category |
|---|---|---|
| Administrator | 11, 3 | Mutasi |
| Administrator | 4, 5, 6 | Promosi |
| Administrator | 2 | Demosi |
| Pengawas | 4 | Mutasi |
| Pengawas | 6 | Perpindahan dari Fungsional |
| Pengawas | 5, 7, 8, 9, 10 | Promosi |
| Pengawas | 1, 2, 3, 11 | Demosi |

- Unmatched or unmapped rows show `Pilih/Unidentified`. Users can choose a category manually for either workspace type; manual values persist, override automatic classification, and remain after reanalysis or restore.
- Added the **Talent Finder** tab for both workspace types. It is independent of CSV upload and searches `dt_employee` with Eselon and Rumpun checkbox filters plus a name search.
- Talent Finder counts matches before loading results, then fetches paginated and server-sortable rows. Columns include Nama, Eselon, Usia, Jabatan, Pendidikan, Jurusan, Universitas/Sekolah Tinggi, Lama Eselon, Lama Jabatan, and Homebase. `Lama Eselon` uses the TMT field corresponding to the employee's Eselon.
- The Overview and Daftar Pegawai tabs remain placeholders.

## Fragment Petikan

- Added an experimental **Fragment Petikan** menu and PDF splitting workflow. PDFs up to 100 MB can be split into user-selected page-count fragments and downloaded together as a ZIP.
- The default name is extracted from the first text match between configurable start/end markers (`Sdr.` and `(NIP` by default) in each fragment. Image-only/scanned text is not OCR-processed.
- Output files use the format `1_<name>_Petikan.pdf`. Names are sanitized and limited to 50 characters; duplicate names receive a sequence suffix. Fragments without a name match use `Tanpa Nama`.
- Users can exclude individual pages or page ranges, for example `1,3-5`. Any final partial fragment is included and reported.

## Insight Hub

- Refreshed the cleaned-dataset and live-database versions of Insight Hub with a responsive filter workspace, searchable checkbox filters, range inputs for age and tenure, and active-filter controls.
- Added cross-filtering from eligible charts and a filtered employee list with search and CSV export.
- Chart views support switching between chart and table representations where applicable.
- Removed the legacy Insight Hub menu and route; the live-database Insight Hub is now available.

## Accounts and sessions

- New and reset passwords are stored as Argon2 hashes using `pwdlib`. Existing plaintext passwords are upgraded to a hash after a successful login.
- Registration and Admin account creation reject usernames containing whitespace and report the validation error before submission.
- Added session status and refresh endpoints. The toolbar shows remaining session time and supports explicit refresh with token rotation while retaining the one-hour session limit.

## Landing page and interface

- Added an alternative landing-page layout alongside the legacy layout. Users can switch layouts from the toolbar; the choice is stored per user for signed-in accounts and locally for guests.
- Refined the UI across all application modules for a more consistent experience.
- Added a standalone Jabatan analysis UI prototype, but it is intentionally not connected to the active Kinerja route or API. It remains deferred until the employee-to-unit mapping and historical-period rules are confirmed.

## Data sync and Kinerja details

- Employee-table synchronization recognizes long-form Kanwil source labels and maps them to existing canonical `ref_unit_kerja` labels, preserving reference IDs rather than creating duplicate units.
- Unit Kinerja metrics now expose correction percentage for display and comparison.
- Split Kinerja and Pelantikan backend services into workflow-focused packages. Removed their compatibility facades and changed API/auth callers to import the modules they use directly. This is a maintainability refactor; no runtime performance gain is claimed without measurement.

---

<!-- Source: Update Notes 1.4.2 Web.md -->

# Update Notes: Web 1.4.2 (Planned)

This note describes the planned scope for Web 1.4.2. Web 1.4.1 remains the current release; items below are not a claim that 1.4.2 has shipped.

## Refactoring

- Split the Analisis Kinerja DJPb service into workflow-focused modules under `backend/app/services/kinerja/`: shared calculations and period handling, uploads, corrections, dashboard/cache, record data, queries, and exports.
- Remove the `performance_kinerja_service.py` compatibility facade and keep `kinerja/__init__.py` lightweight; API and authentication code import only the modules they use.
- Preserve existing endpoint behavior, data rules, correction transactions, and dashboard cache invalidation while reorganizing the implementation.

## Performance improvement focus

Web 1.4.2 will focus on refactoring and performance improvements. Performance work should be guided by profiling and representative datasets rather than assumptions. Areas to assess include:

- Dashboard aggregation and cache behavior.
- Employee record filtering, sorting, and pagination.
- Workbook generation and other data-heavy backend operations.
- Frontend rendering and state updates on large result sets.

The service refactor improves separation of responsibilities but does not, by itself, claim faster runtime. Any performance gains should be measured and reported against a baseline, while regression tests confirm that existing results and workflows remain correct.

---

<!-- Source: Update Notes 1.4.1 Web.md -->

# Update Notes: Web 1.4.1

This update documents web changes not included in the finalized [Web 1.4.0 notes](./Update%20Notes%201.4.0%20Web.md). It does not describe a new desktop build.

## Analisis Kinerja DJPb

### EPRIDE correction synchronization

- Super Admins can synchronize correction values directly from EPRIDE and choose the source year and TW independently from the target performance dataset period.
- Available submitted EPRIDE periods are checked when the **Kelola dataset** panel opens. The list includes eligible submitted forms with detail rows and a valid 13-digit `idUnit`.
- A preview shows the selected source data before applying it. Conflicting nonzero corrections can be resolved per NIP; synchronization fetches the source again and validates those choices before updating the dataset.

### NKP Perhitungan

- Each employee now has a persisted `NKP Perhitungan`, calculated as 70% NKP Awal + 30% NKO when NKP Awal >= NKO, or 90% NKP Awal + 10% NKO otherwise. `Status NKP Perhitungan` uses the existing five score bands.
- Status classification follows the score rounded to the two decimal places shown in the employee table. Startup migration backfills older scores and refreshes saved statuses, including values that display as 115.00.
- The Unit Eselon II analysis counts employees with `Status NKP Perhitungan` of `Sangat Istimewa`. The score and status are available in Daftar Pegawai, including Lite View, and in exports.

### Unit analysis and comparison

- **Gap Status** is now the Unit's `NKP Akhir Sangat Istimewa` count minus its `NKP Perhitungan Sangat Istimewa` count. Positive values are green, zero uses the default text color, and negative values are red. Gap Status is also available in Unit Eselon II Lite View.
- Unit comparisons now show status distributions for NKP Perhitungan and NKP Akhir instead of the obsolete NKP Awal status distribution. The Gap Status comparison label reflects the updated calculation.
- The Overview Compare toggle uses a scales icon.

### Table usability

- Unit Eselon II and Daftar Pegawai tables now scroll inside height-limited containers with frozen column headers. The employee table's column-filter row remains visible with its header.
- The scrollable tables support both Full View and Lite View; horizontal scrolling remains available for wide tables.
- Daftar Pegawai Lite View now shows only Nama, Unit Eselon II, Eselon, NKP Awal, Nilai Koreksi, NKO, Nilai Perhitungan, Status NKP perhitungan, NKP Akhir, and Status.
- Daftar Pegawai columns can be resized with a pointer or keyboard, with per-user browser persistence, a reset control, and automatic fit to the table when Lite View is activated.

### Manual correction editing

- Admins and Super Admins can click a `Nilai Koreksi` value in Daftar Pegawai to edit it. Manual values may be between -5 and 5 inclusive, and saving recalculates NKP Akhir with the existing formula.
- The **Koreksi Edit Log** records the previous/new value, period, NIP, editor, and timestamp. Undo restores the value before the selected edit and removes that edit plus later edits for the same NIP and period.
- A successful full dataset upload or EPRIDE sync clears correction-edit logs for every period; failed operations keep the history.
- The **Batch input koreksi** action downloads a two-column `nip`/`nilai_koreksi` Excel template and applies valid rows to the displayed period. NIP cells must be text; apostrophe/backtick prefixes are accepted. Each changed row is recalculated and logged. Validation is all-or-nothing, with duplicate/unknown NIPs rejected. The synchronous batch is capped at 5,000 rows and 5 MB.
- Super Admins can delete a dataset period from the period selector after confirmation; the period's employee data and correction-edit logs are removed together. Switching periods, exporting either performance workbook, and saving manual corrections now show a spinning loader while the request is running.

### Browser persistence

- Employee query results are stored in per-user IndexedDB and shown immediately after reload while the server is rechecked. The active tab, period, employee filters, search, sort, page, and Lite View are also restored.
- Cached edit logs are checked against the server before Undo is enabled.

## Menu access controls

- Each web menu has configurable minimum access levels for **View** and **Edit**. All nine menu cards remain visible; opening a menu without View permission shows a **No Auth** dialog, and direct routes and API requests are also enforced.
- View-only access keeps data browsing and exports available while disabling data-changing controls. Edit access enables the menu's permitted changes, subject to existing protections for sensitive operations.
- Only God User (Auth Level 4) can update menu policies. Admin Page defaults to Super Admin (Level 3), and Auth Level 2 is displayed as **Special User**.
- Fixed the **Set Auth Menu** button: its dialog now opens independently instead of being nested inside the Database Management dialog.

---

<!-- Source: Update Notes 1.4.0 Web.md -->

# Update Notes: Web 1.4.0

This update documents web changes added after Web 1.3.0. It does not describe a new desktop build; desktop navigation and release scope remain separate.

## Generate ND Undangan Pelantikan

- The all-sheets workflow is now the primary Generate ND route. It supports combining all sheets, combining selected sheets, isolating sheets, or processing a single sheet. The former experimental URLs redirect to the primary workflow; existing single-sheet agendas remain resumable.
- Agenda history and editing are streamlined, with read-only details by default and icon-only edit/save/cancel controls. The Daring/Luring choice is available as a quick toggle. Employees mapped to DKI Jakarta default to Luring; other employees default to Daring.
- Duplicate NIP occurrences remain individually visible, but duplicate selections are blocked when saving or generating; Select All selects no more than one occurrence per NIP.
- The roster has a Lite View and adjustable column widths saved in the browser. Lite View emphasizes the eight compact roster fields. Preview groups retain their unit and modality, show the matched city, and can be filtered by match status or modality; isolated-sheet workflows also retain the source sheet.
- Users can select which complete generated documents to download. A single selected Unit × modality document downloads as DOCX; multiple selected documents are packaged as ZIP. For isolated-sheet imports, source sheet is also part of the group. The backend checks that requested participant selections form complete document groups.
- The preview can generate one ND Pengantar appendix DOCX for selected participants. Rows are ordered Luring before Daring and then by unit ID.
- Pelantikan monitoring can be exported to Excel with participant details and per-unit counts.

## Analisis Kinerja DJPb

- Performance data is retained by quarter. A period selector sits above and outside the Overview, Unit Eselon II, and Daftar Pegawai tabs; the newest available quarter is selected by default. Dashboard views, records, filters, and exports follow the selected period.
- Uploading a quarter that already exists replaces only that quarter. Other quarters remain available.
- Overview status distributions show counts and percentages for the selected and preceding quarter; status changes are percentage-point differences between each status share. Analysis controls use compact icon toolbars; employee filters use values present in the selected dataset, and supported numeric metrics have range filters.
- The Overview `Compare` toggle compares cards and charts in place with the immediately preceding calendar quarter. Unit Eselon II, III, IV, and Eselon filters apply to both periods; missing prior-quarter data is explained while the selected-period dashboard remains visible. Positive changes are green, negative changes red, and unchanged values neutral.
- Overview and Daftar Pegawai dropdown options update dynamically based on the other active filters; the employee list also considers numeric ranges and name/NIP search.
- Super Admin upload and adjustment forms are accessed from a compact data-management control rather than taking up space in the dashboard.
- Full-dataset uploads snapshot matched employee details from `fetch_pbnopen` by default or the selected historical `dt_employee_q2_2026` reference. Unit Eselon II and Daftar Pegawai use those snapshots instead of re-reading the default employee table, so the chosen source remains consistent across analysis tabs.
- Daftar Pegawai Lite View hides Rating Hasil Kerja, Rating Perilaku Kerja, and Predikat Kinerja for both Awal and Akhir; exports still include all columns.
- A validated adjustment recalculates NKP Akhir from `adjusted base = NKP Awal - abs(Hukdis) - abs(Nilai Dampak Pelanggaran Disiplin) + Nilai Koreksi`. If this adjusted base is greater than NKO, NKP Akhir is `70% × adjusted base + 30% × NKO`; otherwise it is `90% × adjusted base + 10% × NKO`. Nilai Dampak Perilaku is excluded, and imported NKP Awal remains unchanged.
- Unit Eselon II rows can open a comparison with the immediately preceding calendar quarter, and a separate control compares the entire selected dataset. The comparison includes available numeric metrics, deltas, percentage changes where meaningful, and NKP status distributions. If the exact prior calendar quarter is missing, no comparison is shown. Percentage changes are bold, red when negative, and green when positive; the print icon opens a report-only browser print view for PDF export.
- Unit rows default to ascending `unit_kerja_id` order with missing IDs last. Numeric columns can be sorted in either direction at Unit Eselon II, III, and IV levels. The ID is snapshotted from `ref_unit_kerja` for `fetch_pbnopen` uploads or directly from `dt_employee_q2_2026`.
- Unit Eselon II search matches names across Eselon II, III, and IV and preserves the matching hierarchy path.
- Lite View and Full View include `Pemberian Koreksi (%)`, calculated as employees with a nonzero correction divided by unit employee count. This value can also be sorted numerically.
- Dashboard calculations and filter metadata are cached per period for up to five minutes. Successful uploads and adjustments invalidate the affected cache.

## Admin database management

- Added the Level 4 God User role with Super Admin capabilities and database-maintenance access. The role is username-independent; startup promotes `salmanmfa`, and Level 4 administrators can assign Level 4 to other accounts.
- The existing Admin database popup now contains an allowlisted table selector, preview, and explicit apply/sync actions. Level 3 Super Admins see `You have no authority to view this page.` in the popup and are independently denied by the database APIs.
- Current and Q2-2026 `fetch_pbnopen` source tables can be replaced from a validated CSV. Corresponding `dt_employee` tables are sync-only and map shared reference tables by label while preserving `employee_id` for matching NIPs.
- The five shared `ref_*` tables can be updated by primary ID. Existing IDs are preserved and an ID still used by either employee table cannot be removed. Source replacement, reference updates, and employee synchronization are transactional and use preview counts before applying.
- The role migration was verified with SQLite fixtures, including session/preference foreign keys. It has not been run against the live MySQL/MariaDB database; back up and test against a copy before deployment.

## Developer setup

- Added a one-time Windows bootstrap (`setup-developer.bat` / `setup-developer.ps1`) for prerequisite checks, backend/frontend dependency setup, a production frontend build, local XAMPP database import, and creation of the Git-ignored backend `.env`.
- The bootstrap requires a separately supplied schema/reference-data dump and explicit confirmation before importing into local `pbncleaner`. The dump should include empty `fetch_pbnopen` and `dt_employee` tables and populated reference tables; employee data is uploaded and synchronized later through Admin. It is not a production database migration tool.

## Backend and database notes

- PBN dashboard database reads are separated into a repository, while filtering and aggregation remain in the service layer. The cleaned-dataset and database versions of Insight Hub continue to share dashboard behavior.
- Startup schema migration changes performance records from NIP-only identity to `(dataset_id, nip)` and makes the period unique. It preserves the existing dataset in its recorded quarter; it does not intentionally discard prior data.
- The updated `backend/sql/006_create_performance_kinerja.sql` describes fresh installations. Existing installations are migrated by `init_history_db()` at startup. The legacy-schema migration was verified with SQLite fixtures, not against the live MySQL/MariaDB database. Back up and test on a database copy before deploying schema changes; the development launcher uses the configured database as well.

## Unchanged scope

- Bahan Pendukung MPK and Simulasi Mutasi remain web placeholders.
- This is a web update only; it does not claim that a desktop build was produced.

---

<!-- Source: Update Notes 1.3.0 Web.md -->

# Update Notes: Web Version 1.3.0

## Scope

Version 1.3.0 records the web application changes not covered by [Update Notes 1.2.1 Web](./Update%20Notes%201.2.1%20Web.md). These changes do not imply that a corresponding desktop build or release has been produced.

## Analisis Kinerja DJPb

### Shared data and access

- The performance analysis and extracted employee table are available to Guest, User, Admin, and Super Admin. Full-data uploads and adjustment uploads remain restricted to Super Admin.
- The application uses one globally shared active dataset. A validated full upload replaces it; the dataset is not partitioned by account.
- Full-data uploads accept 16- or 18-digit NIPs. Employees that cannot be matched to the current PBN Open source are retained and shown under `Unidentified` for Unit Eselon II and Eselon.
- Uploaded `NKP Awal` and `NKP Akhir` are preserved as the source baseline. A validated adjustment upload recalculates `NKP Akhir` without changing NKO or `NKP Awal`.
- Positive Hukuman Disiplin and Dampak Pelanggaran Disiplin magnitudes are normalized to negative deductions. Blank adjustment cells preserve their existing values, and invalid or duplicate adjustment NIPs prevent the upload from being applied.
- The adjustment workbook keeps NIP values as text to prevent spreadsheet precision loss.

### Dashboard and employee data

- The analysis is organized into three tabs: **Overview**, **Unit Eselon II**, and **Daftar Pegawai**.
- Overview includes score and status summaries, an NPK histogram covering 80–120, filters for Unit Eselon II and Eselon, and correction/discipline-impact counts.
- The Unit Eselon II table expands to Unit Eselon III and includes score/status summaries, correction and discipline-impact metrics, and **Gap Status** (NKP Akhir Sangat Istimewa count minus NKP Perhitungan Sangat Istimewa count; positive is green, zero uses the default text color, and negative is red).
- The employee list supports search, per-column filtering, sorting, and pagination. Filter results remain mounted during refresh to avoid page-position jumps, and dashboard summaries are cached to speed up filtering.
- Excel exports are available for the Unit Eselon II analysis and employee list. The employee export follows the active search, filters, and sort and includes all matching records, not only the current page.
- Admin and Super Admin can edit a shared Insight Text; all dashboard viewers can read it.

## Generate ND Undangan Pelantikan Experimental

- A separate experimental workflow imports a single sheet, all workbook sheets, selected sheets, or keeps sheet groups isolated in one agenda. The standard Generate ND workflow remains available and unchanged.
- Empty or incompatible sheets are skipped with import feedback. Source sheet and row information are retained with imported participants.
- Duplicate NIPs are reported and only the first occurrence in workbook order can be selected.
- In combined import modes, employees from different sheets with the same Unit Eselon II can be grouped together. Isolated mode keeps preview and generated-document groups separated by source sheet.
- **Deselect All** is available in both the standard and experimental participant-selection workflows.

## Employee Data Source and Admin

- The Admin workspace identifies `pbncleaner.fetch_pbnopen` as the shared Employee Data Source used across application features.
- Super Admin can replace the source with a column-validated CSV. The app records the last replacement time and the acting username/display name.
- A separate Super-Admin action synchronizes `pbncleaner.dt_employee` from the current `fetch_pbnopen` data. Existing `employee_id` values are preserved for matching NIPs, new employees are inserted, and employees no longer in the source are removed. Reference labels are mapped to their existing reference-table IDs, and the changes run transactionally.
- The duplicate Plt./Plh. management link was removed from the Admin page; the Plt./Plh. feature remains available through its application menu.

## Session expiry

- When an authenticated request reports an expired or invalid session, the app clears the local session and redirects the user to the login page with a session-expired notice.
- For a generic 403 response, the app checks `/auth/me` before ending the session. A valid user who lacks permission remains signed in.

## Cleaning modes

- **Sitasi Es.III (Lite)** was retired from the cleaning workflow. The standard **Sitasi Es.III** mode remains available.

## Implementation and verification

- Frontend implementation areas include `PerformanceAnalysisPage.tsx`, `PelantikanAgendaPage.tsx`, `AdminPage.tsx`, `AuthContext.tsx`, and `AppToolbar.tsx`.
- Backend implementation areas include the performance and Pelantikan services/APIs, employee-source synchronization, and authentication.
- Focused backend suites passed for the performance dashboard (23 tests), PBN Open import/synchronization (17 tests), authentication (10 tests), and the experimental Pelantikan workflow (88 tests). The frontend production build passed. Lint completed with existing warnings.

---

<!-- Source: Update Notes 1.2.1 Web.md -->

# Update Notes: Web Version 1.2.1

## Scope

Version 1.2.1 adds the web-only **Generate ND Undangan Pelantikan** workflow. It does not change the desktop application or add this menu to the desktop app. For the broader Web 1.2 behavior, see [Update Notes 1.2 Web](./Update%20Notes%201.2%20Web.md).

## Generate ND Undangan Pelantikan

### Agenda workflow

- The menu opens on the signed-in user's agenda history. Agenda creation is available from a popup; each user can manage only agendas they created.
- An agenda stores the pelantikan date, ND number and date, pelantikan time, dress code, and `level_jabatan`. The weekday is inferred from the pelantikan date.
- `Level jabatan` is selected from Administrator or Tinggi Pratama. `Dresscode` offers Wastra Nusantara, PSL Lengkap, or Lainnya with a custom text value.
- Agenda cards show the number of days until pelantikan; dates before the current Jakarta date are tagged Berakhir.
- Any signed-in User, Admin, or Super Admin can use the feature. Guest access is not allowed.
- The history list is wide and left-aligned. Each agenda card has a compact delete icon with confirmation.

### Workbook import and matching

- Upload one `.xlsx` or `.xls` workbook per agenda. The first two rows are skipped and the third row is used as the header.
- Rows with an empty `Nama/NIP` value are removed. The NIP is extracted from the last non-empty line of `Nama/NIP` and matched against `pbncleaner.fetch_pbnopen`.
- The review table retains the workbook's `No`, `Nama/NIP`, `Jabatan Saat ini/Grade`, and `Usul Jabatan Baru/Grade` fields alongside lookup results.
- `Pendamping` rows marked in the `No` column are always excluded. **Pilih Semua** selects eligible matched employees only; unmatched employees and employees without a Unit Eselon II are ignored.
- Duplicate NIPs may be selected only on their first occurrence. Each selected employee is assigned Daring or Luring.

### Preview and document generation

- Before generating a ZIP, users can preview expandable lists grouped by Unit Eselon II and Daring/Luring. Each group corresponds to one DOCX file.
- Formal recipient labels are derived for recognized unit names: `Kanwil DJPb Prov.` becomes `Kepala Kantor Wilayah Direktorat Jenderal Perbendaharaan Provinsi`; `Direktorat` becomes `Direktur`; and `Badan` becomes `Kepala Badan`. Unrecognized unit names are preserved.
- In the generated roster, append the expanded Unit Eselon II name to `Jabatan` only when the employee has a known `eselon` other than 2. Eselon II employees and records without an `eselon` value keep the title alone.
- Only app-owned parenthesized template placeholders are replaced. Official square-bracket placeholders such as `[@NomorND]` and `[@TanggalND]` remain unchanged.
- Documents are grouped by Unit Eselon II and modality and downloaded together in a ZIP.

### Data retention and database

- The original workbook and generated DOCX/ZIP files are not retained. The agenda and participant snapshot are saved so the owner can resume later; reuploading replaces that agenda's participant snapshot.
- The snapshot includes the four displayed workbook fields, lookup data (including `eselon`), and the employee's selection and modality.
- Application startup adds missing snapshot columns to an existing `pelantikan_agenda_people` table. Fresh database setup is described in `backend/sql/005_create_pelantikan_agendas.sql`.
- No new frontend or backend dependencies were added.

## Plt./Plh. employee lookup

- Admin and Super Admin can search PBN Open by employee name or NIP when entering the replacement official. Selecting a result fills the name and definitive job title; the selected NIP is stored as a snapshot on the existing monitoring record.
- Definitive job titles use the shared formatting rule: append the expanded Unit Eselon II only when Eselon is known and not II. Other monitoring fields remain manual.
- The lookup reuses `pbncleaner.fetch_pbnopen`; no new employee table is required. Fresh monitoring schemas include the nullable NIP field, and startup adds it to existing installations.

## Magnetic toolbar

- Dragging the global clock toolbar snaps it to the nearest screen edge on release.
- A short transition softens the snap; resizing the browser repositions a manually placed toolbar to keep it aligned and within view.

## Dynamic network host discovery

- Network launch now detects the active Wi-Fi/LAN IPv4 address and uses it for the app URL, frontend API URL, and backend CORS origin.
- The backend launcher continues to choose the next available port when its configured port is occupied.
- `config.json` uses `host: "auto"` by default. A hostname or reserved address can still be set as an explicit override; if DHCP later changes the address, restart the launcher and share its updated URL.

## Implementation and verification

- Frontend: `frontend/src/pages/PelantikanAgendaPage.tsx`, `frontend/src/services/api.ts`, and `frontend/src/types/index.ts`.
- Backend: `backend/app/api/pelantikan_agenda.py`, `backend/app/services/pelantikan_agenda/`, `backend/app/models/pelantikan_agenda.py`, and `backend/app/schemas/pelantikan_agenda.py`.
- Verification: 7 focused Plt./Plh. tests and 9 Pelantikan tests passed; toolbar lint and the frontend production build passed. The build reports the existing advisory for a JavaScript chunk over 500 kB. Full backend unittest discovery did not complete under Python 3.14, and the live PBN Open lookup/database migration has not been tested against the production database.

---

<!-- Source: Update Notes 1.2 Web.md -->

# Update Notes: Web Version 1.2

## Scope and compatibility

This document records the web implementation and behavior of update **1.2**, following version **1.1.0**, dated **2 November 2026**. The follow-up **1.2.1** release summary is in [Update Notes 1.2.1 Web](./Update%20Notes%201.2.1%20Web.md). This remains the behavioral and implementation reference for the web account/admin workflow, Insight Hub, web-only menus, monitoring, toolbar preferences, chat assistant, and Undangan Pelantikan.

- The behavior described here is implemented in the React/FastAPI web application. The corresponding desktop requirements for shared features are in [Update Notes 1.2 Desktop](./Update%20Notes%201.2%20Desktop.md); desktop code must follow its own UI, API, storage, and packaging architecture.
- The desktop application's main navigation is limited to **PBN Analytics** and **Insight Hub** and has no login system. Additional menus and account workflows in this document are web-only.
- **Manajemen Plt./Plh. is web-only. There is no plan to port or integrate it into the desktop application.**
- Do not infer that the desktop counterpart is already implemented, packaged, or released merely because its requirements are documented here.

## 1. Generate Bahan Baperjakat

### Purpose

Provide one action that generates a combined Sitasi Es.III PowerPoint for the Baperjakat workflow:

1. Mutasi records use the standard template with **4 people per slide**.
2. Promosi records use the 3-row template with **3 people per slide**.
3. The Mutasi presentation is placed before the Promosi presentation in the combined output.

### Availability and selection rules

- Show **Generate Bahan Baperjakat** only when the selected cleaning mode is exactly **Sitasi Es.III**.
- The selected dataset and sheet must already be loaded.
- The selected sheet must contain a column whose trimmed name matches `Kategori` case-insensitively. If absent, do not generate a file; show the Indonesian error that the `Kategori` column was not found on the selected sheet.
- Always filter the source rows to exact category values `Mutasi` and `Promosi`, respectively.
- Ignore any existing user filter on the `Kategori` column and replace it with the required category for each half of the output. Preserve the other active table filters for both halves.
- Generate Mutasi first with the 4-person starter slide and Promosi second with the 3-person starter slide from `backend/templates/combined_tempalate.pptx`.
- Keep the output as one presentation using the combined template; do not merge two separately generated PPTX files for this action. Download one file named `bahan_baperjakat.pptx`.
- Do not add the intermediate presentations to the user's separate staging queue.

### Progress and errors

- While either presentation is being generated or the merge is running, show a busy state and prevent duplicate Baperjakat requests.
- If generation or merging fails, leave the regular export/staging state untouched and show the actual error in the Baperjakat error area. Always clear the busy state after success or failure.
- The action is a convenience workflow; it does not change the normal single-template PPTX export or manual staging behavior.

### Web implementation map

- `frontend/src/pages/AnalyticsPage.tsx` — visibility/eligibility, category filtering, one-request generation, download name, and error/progress state (`handleGenerateBahanBaperjakat`).
- `frontend/src/services/api.ts` — Baperjakat generation request, regular PPTX generation/merge, and download helpers.
- `backend/app/services/powerpoint_service.py` — combined-template Baperjakat generation and regular profile/merge behavior.
- `backend/app/api/dataset.py` — PowerPoint generation, Baperjakat, and merge endpoints.

## 2. Global topbar, update notes, and API diagnostics

### Placement and clock

- Render the topbar at the upper-right of the application shell on all React routes.
- Display the current date and time in Indonesian formatting using the `Asia/Jakarta` time zone (WIB); refresh the displayed clock once per second.
- The topbar contains icon buttons for Patch Notes, unresolved notes, Snake, and API Test. Preserve visible keyboard focus and accessible button names; the SVG icons are decorative.
- The clock toolbar is draggable; dragging must move its actual interactive hitbox along with its appearance.
- For a logged-in user, show the user's name and authority level alongside the clock. Do not treat this account display as desktop functionality.
- Provide **Default**, **Dark**, and **Light** appearance choices from the toolbar. Default retains the application's original dark appearance. Apply the theme across the web app, not just to the toolbar.
- Persist a logged-in user's most recent theme in the account's `user_preferences` database row so it follows that account across sessions/devices. Guest mode stores its theme only in that browser's local storage. A failed preference load/save must be reported to the user.
- Keep toolbar utility actions compact behind an accessible show/hide control. This controls Patch Notes, unresolved notes, Snake, API Test, and Admin when available; the account sign-in/sign-out action stays visible. Utility visibility does not change navigation permissions.

### Patch Notes and unresolved notes

- **Patch Notes** opens a modal containing the release/update summary maintained in the toolbar component.
- **Catatan Staging** opens a modal stating that the staging process was fixed in update 1.2.0.
- Both dialogs close from the close button, Escape, or clicking the backdrop. They must not navigate away from the current route.

### API Test popup: meaning of a passing check

The API Test button opens a modal and runs the following read-only/contract checks:

1. `GET /health` must return JSON with `status: "ok"`.
2. Read `GET /openapi.json` and confirm that the expected method/path pairs for Cleaning, Dataset & Export, Insight Hub, Manajemen Plt./Plh., Undangan Pelantikan, and Snake are registered.
3. Call `GET /stored-datasets` and report how many stored dataset runs were returned.
4. Call `GET /plt-plh/records` and `GET /plt-plh/notifications` to verify those read endpoints and their database access.

Display each group independently with a success or failure indicator and a useful error detail. If OpenAPI cannot be loaded, the route groups that depend on it must report failure; do not report those checks as successful.

This is a connectivity, route-registration, and read-access diagnostic, **not** a full functional test of every menu. It does not upload or mutate datasets, execute each cleaning operation, generate an Insight Hub dashboard, or test create/update/delete/export workflows. Do not describe a passing route-registration check as proof that all section functionality works.

Measure elapsed time in the browser from the start of the diagnostic until all checks finish. Show the total as milliseconds for runs below one second and as seconds for longer runs. Keep the dialog open to display results; allow it to close while the app remains on its current route. Prevent a second simultaneous run while one is in progress.

### API diagnostic implementation map

- `frontend/src/components/AppToolbar.tsx` — global toolbar, clock, dialogs, loading/results states, elapsed-time display, and accessible labels.
- `frontend/src/services/api.ts` — `runApiDiagnostics`, the expected OpenAPI route groups, read-only requests, and theme-preference requests.
- `backend/main.py` — `/health` and `/games/snake`; other router registration occurs in this application entry point.

## 3. Snake mini game in the topbar

- The topbar's game icon opens **Mini Game · Snake** in a modal iframe. It must not replace the current application route.
- Serve the supplied standalone game page from the backend at `GET /games/snake`; the frontend obtains this URL through `getSnakeGameUrl()`.
- Preserve the game page's own controls and presentation: WASD or arrow keys to steer, Space/P to pause or resume, and R to restart. The game also includes sound controls and stores the sound preference and high score in browser `localStorage`.
- Keep the game embedded in a bounded, responsive iframe inside the popup. Use a descriptive iframe title and retain the modal's close button, backdrop close, and Escape behavior.
- The game endpoint is a page-serving route, not a game-data API.

### Web implementation map

- `backend/app/Games/snake.html` — standalone game UI, gameplay, controls, sound, and local high-score persistence.
- `backend/main.py` — serves the HTML page at `/games/snake`.
- `frontend/src/services/api.ts` — constructs the configured backend URL for the game page.
- `frontend/src/components/AppToolbar.tsx` — topbar game button and modal iframe.

## 4. Manajemen Plt./Plh. monitoring (web-only)

### Scope and data model

This module tracks active Pelaksana Tugas/Pelaksana Harian appointments. It is separate from PBN dataset cleaning but is reachable from the web application's home menu. **Do not implement it in the desktop app; desktop integration is not planned.**

Each monitoring record contains:

- `Jabatan Kosong`
- `Pejabat Pengganti`
- `NIP Pejabat Pengganti` (snapshot reference; nullable for older/manual records)
- `Jabatan Definitif Pengganti`
- `Nomor Surat`
- `TMT` (Terhitung Mulai Tanggal)
- Calculated `Masa Kerja`
- Calculated `Status`

The database has a generated primary key used internally by API mutations and table actions. Do not present this key as the row number. The table and Excel export instead display contiguous `No.` values from 1 to N in the current record order. Deleting a record therefore does not leave numbering gaps; no primary-key reset or destructive database migration is needed.

### Ordering, tenure, and status

- List active records before inactive records, then by TMT descending, then by internal primary key descending.
- Calculate only completed months from TMT to today: subtract one month when today's day-of-month is earlier than the TMT day. Display completed tenure as years and remaining months (`Y M`).
- For an active record, fewer than 5 completed months means `Aktif`; 5 to fewer than 6 means `Mendekati 6 Bulan`; 6 or more means `Lebih dari 6 Bulan`.
- An explicitly deactivated record always has status `Inaktif`, regardless of tenure.
- TMT cannot be in the future. Required text fields are trimmed and cannot be blank; each is limited to 2,000 characters.

### CRUD, password, and access

- Guest and authenticated User accounts can view monitoring records. Add, edit, activate/deactivate, and delete actions require an authenticated Admin (level 2) or Super Admin (level 3).
- The former shared edit password is no longer used for this module. Existing installations may retain the old password table; do not read, seed, or modify it.
- Add/edit fields are entered in a popup opened by **Tambah Monitoring** or the row's edit icon. The popup closes from its close/cancel controls, Escape, or backdrop click when a save is not in progress.
- Admin and Super Admin can search `pbncleaner.fetch_pbnopen` by employee name or NIP when entering `Pejabat Pengganti`. Selecting a result snapshots its NIP and fills `Jabatan Definitif Pengganti` from `Jabatan` plus the formatted Unit Eselon II according to the shared Eselon rule; the title remains editable. Other fields remain manual.
- The employee search uses the existing PBN Open table. No new table is required; application startup adds the nullable NIP column to existing monitoring tables, and the Excel export includes it.
- Deactivate/reactivate and delete actions use confirmation dialogs. Use accessible names/titles for icon-only row actions.
- Surface API/validation errors to the user. Do not silently treat failed mutations as successful.

### Notifications and Excel export

- The home page requests notifications and shows a link to the monitoring page when at least one active record has status `Mendekati 6 Bulan` or `Lebih dari 6 Bulan`.
- The monitoring page also lists records needing attention.
- Excel export includes all rows in the same list order, without app-side filters. The first column is `No.` numbered 1–N, followed by the four text fields, TMT, Masa Kerja, and Status. Format TMT as a date and retain the styled header/frozen header row.

### API and persistence

- Prefix: `/plt-plh`.
- `GET /records` — list all records with computed tenure and status.
- `GET /notifications` — records with either warning status.
- `GET /records/export` — download the complete `.xlsx` workbook.
- `POST /records` — create; Admin or Super Admin bearer token required.
- `PUT /records/{record_id}` — update fields; Admin or Super Admin bearer token required.
- `PATCH /records/{record_id}/active` — activate/deactivate; Admin or Super Admin bearer token required.
- `DELETE /records/{record_id}` — delete; Admin or Super Admin bearer token required.
- Persist monitoring rows in the configured `pbncleaner` MySQL-compatible database. The SQL bootstrap is `backend/sql/002_create_plt_plh_monitoring.sql`; application startup also registers the ORM models and creates missing tables.

### Implementation map

- `frontend/src/pages/PltPlhManagementPage.tsx` — monitoring table, sequential display numbering, add/edit popup, confirmations, notifications, and export action.
- `frontend/src/pages/LandingPage.tsx` — home menu entry and warning notification.
- `frontend/src/App.tsx` — `/manajemen-plt-plh` route and shared toolbar.
- `frontend/src/services/api.ts` and `frontend/src/types/index.ts` — API requests and frontend record types.
- `backend/app/api/plt_plh.py` — HTTP endpoints.
- `backend/app/schemas/plt_plh.py` — request/response validation.
- `backend/app/models/plt_plh.py` and `backend/app/history_db.py` — persistence model registration.
- `backend/app/services/plt_plh_service.py` — calculation, status rules, CRUD helpers, notification selection, and `.xlsx` generation.
- `backend/sql/002_create_plt_plh_monitoring.sql` — manual database bootstrap and views.

### Explicitly deferred

- Word-template/document generation. Wait for the user to provide the approved document templates and specify which formal letters to generate.
- Any desktop implementation of Manajemen Plt./Plh.

## 5. Account and admin workflow (web-only)

### Roles and access

- The login page supports account login, public registration, and **Lanjut sebagai Guest**.
- Public registration immediately creates a level-1 User; there is no approval workflow.
- Levels are fixed as `1 = User`, `2 = Admin`, and `3 = Super Admin`. Guest is an unauthenticated app mode and is not stored as a database account.
- Guest and User can use the normal dataset-cleaning workflows and view Plt./Plh. records. Only Admin and Super Admin can mutate shared Plt./Plh. records.
- Admin and Super Admin can access `/admin`. The Admin workspace exposes shared Plt./Plh. management; only Super Admin can list, create, update, deactivate, or delete accounts.
- Do not infer that the desktop app has login, registration, an Admin workspace, or account management.

### Database, bootstrap, and session behavior

- `backend/sql/003_create_users_and_sessions.sql` creates `users` with the requested `user`, `name`, `auth_level`, and plain-text `password` columns, plus `is_active` and `created_at`; it also creates `user_sessions` and `user_preferences`.
- `user_preferences` stores one `theme` value (`default`, `dark`, or `light`) per account and is deleted with the account. Missing preferences resolve to `default`.
- Do not seed an account automatically. Insert the first level-3 Super Admin manually using the commented SQL example, then use the Admin workspace to manage accounts.
- Account passwords are intentionally stored as plain text for this functional phase. Never return passwords from API responses. Password hashing and broader security hardening remain explicitly deferred; this setup is not production-secure.
- Sessions use random bearer tokens; only token hashes are persisted. Sessions expire one hour after login and are revoked on logout or account update/deletion. At least one active Super Admin must remain, and a Super Admin cannot demote, deactivate, or delete their own account.
- API routes: `/auth/register`, `/auth/login`, `/auth/me`, and `/auth/logout`; Super-Admin-only account routes are under `/admin/users`.
- Authenticated `GET /auth/preferences/theme` reads the current user's theme; `PUT /auth/preferences/theme` updates only the current user's value.
- The existing MySQL connection configured for application history is shared by the account/session tables. Startup creates missing mapped tables. The SQL script is also provided for explicit/manual bootstrap.

### Implementation map

- `frontend/src/pages/LoginPage.tsx` — login, public registration, and Guest entry.
- `frontend/src/contexts/AuthContext.tsx` — session and Guest state, login/logout, and startup session resolution.
- `frontend/src/pages/AdminPage.tsx` — Admin workspace and Super Admin account management.
- `frontend/src/App.tsx` — session and Admin route guards.
- `frontend/src/components/AppToolbar.tsx` — account sign-in/sign-out entry.
- `frontend/src/services/api.ts` and `frontend/src/types/index.ts` — auth requests and account types.
- `backend/app/api/auth.py` — authentication and role-protected account routes.
- `backend/app/services/auth_service.py` and `backend/app/models/auth.py` — account/session persistence, token lifecycle, and per-user theme preference.
- `backend/sql/003_create_users_and_sessions.sql` — manual schema bootstrap and first-Super-Admin example.

## 6. Web home menu and web-only navigation

- The web home menu includes **PBN Analytics**, **Insight Hub**, **Manajemen Plt./Plh.**, **Generate ND Undangan Pelantikan**, and **Analisis Kinerja DJPb**.
- **Insight Hub** is a web-only database-backed dashboard using `pbncleaner.fetch_pbnopen`. It shares the cleaned-dataset Insight Hub filters, charts, and employee table; no new database table or schema change is required.
- Only a **Super Admin** can replace the Insight Hub source from the Admin page. The CSV must have exactly the table's column names (column order may differ); successful validation opens a separate confirmation popup. The server validates again and replaces the table rows transactionally only after confirmation. Empty files and mismatched or duplicate columns are rejected.
- **Generate ND Undangan Pelantikan** is available to signed-in Users, Admins, and Super Admins; Guest mode cannot access it. Each user sees and manages only agendas they created.
- **Analisis Kinerja DJPb** remains a placeholder that opens the “On development” message.
- Show the **Admin** menu at the bottom of the menu list for users with Admin or Super Admin access.
- These additional menus and their ordering are web-only. They must not be added to the desktop app, whose main menu contains only PBN Analytics and Insight Hub.

### Update 1.2.1: Generate ND Undangan Pelantikan

- The agenda menu shows the signed-in user's history first; create an agenda from a popup before uploading a workbook. The agenda contains the pelantikan date, ND number and date, one shared pelantikan time, dress code, and shared `level_jabatan`. Infer the weekday from the pelantikan date.
- Accept one `.xlsx` or `.xls` workbook per agenda. Skip the first two rows and use the third row as headers. Remove rows with a blank `Nama/NIP`; extract the 18-digit NIP from the last non-empty line in that cell and look it up in `pbncleaner.fetch_pbnopen`. Keep only `No`, `Nama/NIP`, `Jabatan Saat ini/Grade`, and `Usul Jabatan Baru/Grade` from the workbook for display; these source fields do not replace the database lookup values.
- Keep the workbook and generated documents out of persistent storage. Persist the agenda and participant lookup snapshot, including the four displayed source fields, NIP, lookup result, selection, and Daring/Luring choice, so the owner can resume later. Reuploading replaces that agenda's participant snapshot.
- Users can include only a matched employee with a Unit Eselon II. Rows marked `Pendamping` in the `No` column are always excluded. The **Pilih Semua** action selects eligible matched employees only. For duplicate workbook NIPs, the first occurrence may be selected and later occurrences are excluded. Excel NIP cells should be stored as text to avoid numeric precision loss.
- Generate one ND per **Unit Eselon II and modality**. A unit containing both Daring and Luring participants receives two separate documents. Download all generated DOCX files in one ZIP.
- Before generating the ZIP, preview each Unit Eselon II/modality document group; expand a group to review its employee list. Format known recipients as formal titles (Kanwil DJPb → Kepala Kantor Wilayah Direktorat Jenderal Perbendaharaan, Direktorat → Direktur, Badan → Kepala Badan); preserve unrecognized unit names.
- In the generated roster, append the formal Unit Eselon II name to `Jabatan` only when the employee has a known `eselon` value other than 2. Keep the title alone for Eselon II and when `eselon` is unavailable.
- Replace only the app-owned parenthesized placeholders in the templates. Preserve square-bracket placeholders such as `[@NomorND]` and `[@TanggalND]` for the official internal app.
- The source templates are `backend/templates/undangan_pelantikan/template_pelantikan_daring.docx` and `backend/templates/undangan_pelantikan/template_pelantikan_luring.docx`.
- Implementation map: `frontend/src/pages/PelantikanAgendaPage.tsx`, `frontend/src/services/api.ts`, `frontend/src/types/index.ts`, `backend/app/api/pelantikan_agenda.py`, `backend/app/services/pelantikan_agenda/`, `backend/app/models/pelantikan_agenda.py`, `backend/app/schemas/pelantikan_agenda.py`, and `backend/sql/005_create_pelantikan_agendas.sql`. Application startup adds any missing source columns to an existing `pelantikan_agenda_people` table.

## 7. Groq chat assistant (web-only)

- Authenticated web users can open the compact chat widget in the lower-right corner. Chat is not a desktop menu or desktop capability.
- The widget renders assistant Markdown, including headings, lists, tables, links, inline code, and code blocks. Raw HTML is not rendered; user messages remain plain text.
- **Clear** empties the visible in-memory conversation, draft, and error state. Clearing while a request is pending must prevent its eventual response from restoring the cleared conversation. Chat history is not persisted.
- The backend sends messages and conversation context to Groq using a server-side `GROQ_API_KEY`; never expose the key in frontend code. The widget warns users not to submit passwords or sensitive personal data.
- The assistant is instructed to rely on confirmed app capabilities, avoid inventing menus and workflows, and admit uncertainty. This reduces unsupported claims but does not guarantee that generated answers are always correct.

## 8. Verification guidance

When modifying these features:

- For Baperjakat, verify the category column lookup, replacement of any existing Kategori filter, retention of other filters, Mutasi-before-Promosi order, 4-person/3-person starter slides from the combined template, output filename, progress state, and visible error handling.
- For the API Test, verify it performs only the documented health, OpenAPI, and read requests; each missing route group or failed data request must display a failure. Confirm elapsed time is reported after completion.
- For Snake, verify the backend route serves the game and the toolbar opens/closes the iframe without changing the current app route.
- For monitoring, test the 5- and 6-completed-month boundaries, deactivation override, future-TMT rejection, password rejection, CRUD, notification selection, and export. Include a regression test where database IDs are non-contiguous (for example 7 and 11) and assert visible/export row numbers are 1 and 2.
- The current focused backend monitoring tests cover completed-month boundaries, inactive status, and contiguous export numbering. Frontend production build and lint are the available frontend checks; existing lint warnings in cleaning components are unrelated unless a change affects those files.

---

<!-- Source: Update Notes 1.2 Desktop.md -->

# Update Notes: Desktop Version 1.2

## Scope and relationship to the web update

This is the implementation specification for the desktop counterpart to web update **1.2**. The intended behavior is aligned with the web update only for the shared features listed below; desktop code must follow the desktop project's existing UI, API, local-file, and packaging architecture. Do not copy React components, web route assumptions, or browser-only storage behavior verbatim.

### Desktop menu and account scope

- The desktop application has exactly two main navigation menus: **PBN Analytics** and **Insight Hub**.
- Do not add any other main navigation menu to desktop as part of this update. Any additional menus or menu-specific workflows belong only in the web update notes unless the user separately changes this requirement.
- Desktop has no login, registration, Guest mode, Admin workspace, or account-management system. Do not add an authentication flow or imply that desktop menus require an account.
- Toolbar actions such as Patch Notes, API Test, and Snake are utility controls, not additional main navigation menus.
- Do not port web-only modules, database tables/views, notifications, or access-control behavior into desktop. Keep existing desktop data-table numbering and export behavior unchanged, except for the Baperjakat-specific numbering and layout requirements below.

The web behavioral reference is [Update Notes 1.2 Web](./Update%20Notes%201.2%20Web.md). This document spells out which behavior applies to desktop and the desktop-specific constraints. It does not by itself claim that a desktop build, installer, or release has already been produced or published.

## 1. Generate Bahan Baperjakat

Provide the same user-facing convenience workflow as web 1.2 where it is explicitly in scope for desktop:

1. Make **Generate Bahan Baperjakat** available only for the **Sitasi Es.III** cleaning/export mode after a dataset and sheet are loaded.
2. Locate a source column named `Kategori`, ignoring surrounding whitespace and letter case. If the selected sheet lacks that column, show a clear error and do not generate output.
3. Use the supplied combined template `backend/templates/combined_tempalate.pptx`, whose first starter slide has space for **4 Mutasi people per slide** and second starter slide has space for **3 Promosi people per slide**.
4. Preserve all active filters other than `Kategori`; replace any existing Kategori filter with the required category for each output section.
5. Produce one presentation with Mutasi slides first and Promosi slides second; do not generate separate presentations and merge them for this action. Download one file named `bahan_baperjakat.pptx`.
6. Keep this convenience workflow separate from the user's manual staging queue and preserve the existing single-file PPTX export.
7. Show a busy state during generation, prevent duplicate requests, surface failures, and clear the busy state after either success or failure.
8. Number rows sequentially from 1 independently within each category. Preserve the Promosi `No.` values `Pendamping I` and `Pendamping II` instead of replacing them with numbers.
9. Rotate only the `No.` cells containing `Pendamping I` or `Pendamping II` by 270 degrees. Do not rotate other `No.` cells or cells in other columns.

Use the desktop's PowerPoint template, filter model, and error UI. Keep the combined template's layouts and slide-master design intact in the generated file.

## 2. Global topbar and update-note dialogs

Add a compact application-wide toolbar at the upper-right of the desktop app, using the desktop project's established window layout and component conventions. Include:

- A live date/time clock formatted for Indonesian users and WIB (`Asia/Jakarta`), refreshed once per second.
- A **Patch Notes** icon button that opens the update summary.
- A **Catatan Staging** icon button that states: “Proses Staging telah diperbaiki pada update 1.2.0.”
- A **Mini Game · Snake** button.
- An **API Test** button.

Provide descriptive accessible names/tooltips, visible keyboard focus, and clear modal close controls. Dialogs should close on Escape and backdrop click when supported by the desktop UI framework; closing a dialog must not navigate away from the current screen.

The patch-note content should describe the features actually included in the desktop build. Do not claim that Manajemen Plt./Plh. is available on desktop.

## 3. API Test: desktop diagnostics

The API Test action opens a result popup rather than only showing a small success/failure toast. It should report separate results for:

1. Backend health/connectivity: request the desktop backend's health endpoint and require the expected successful response.
2. PBN Analytics · Cleaning: confirm the cleaning/upload capabilities needed by the desktop UI are available.
3. PBN Analytics · Dataset & Export: confirm dataset retrieval and supported export/merge capabilities are available.
4. Insight Hub: confirm dashboard capabilities are available.
5. Mini Game · Snake: confirm the packaged/local game resource can be loaded.
6. Any database-backed read checks already used by the desktop application's normal startup, if applicable.

For each group show a success/failure marker and a useful diagnostic detail. Measure elapsed time from the start of the run until all checks finish; display milliseconds below one second and seconds for longer runs.

This check is intended as a fast connectivity/capability diagnostic, not as a destructive end-to-end test. Do not upload, clean, rename, delete, or mutate user datasets just to make the status look more comprehensive. Clearly distinguish a route/capability check from a true functional workflow test. Prevent overlapping runs and show failures rather than returning success-shaped fallbacks.

Adapt how capabilities are discovered to the desktop backend. If it exposes OpenAPI, route registration can be checked there; otherwise use non-mutating health/capability probes already supported by that backend. Do not hardcode a success result merely because the desktop UI contains a menu.

## 4. Mini Game · Snake

- Add Snake to the desktop topbar and open it in a popup/window embedded using the desktop application's established web-content mechanism. Do not replace the current page.
- Package the standalone game asset with the desktop distribution and load it using a reliable local resource path or the desktop's existing local backend route. A web-only URL must not be required for offline desktop play.
- Preserve the game behavior: WASD or arrow keys to steer; Space/P to pause or resume; R to restart; sound toggle; score, speed, and best-score display.
- Preserve browser/local user preference behavior where the desktop runtime supports it; ensure local high score and sound preference do not require a remote service.
- Keep the game view responsive within the popup and provide a descriptive accessible title plus a clear close action.
- Verify the packaged installer includes the game asset and that it opens with networking disabled.

The web reference game is `backend/app/Games/snake.html`. Reuse or adapt that asset only in accordance with the desktop repository's asset packaging and runtime security conventions.

## 5. Desktop implementation and validation guidance

Before implementation, inspect the separate desktop repository and identify its existing equivalents for:

- Analytics export controls and the Sitasi Es.III template selection.
- PPTX generation/merge services and their package relationship handling.
- Shared toolbar/window chrome and modal/dialog patterns.
- Backend health/capability checks and the API base URL.
- Static/local asset packaging, offline runtime, and installer configuration.

Do not add or port web-only module code, schemas, SQL migrations, database views, routes, notifications, or documentation that implies desktop support.

Minimum verification for the in-scope features:

- Baperjakat is visible only in Sitasi Es.III, rejects a missing Kategori column, applies exact Mutasi/Promosi filters while preserving other filters, uses the combined template with 4-person/3-person layouts, orders Mutasi before Promosi, numbers each category independently, preserves and rotates only the Pendamping No. cells, downloads the specified filename, and reports errors/progress correctly.
- The generated Baperjakat PPTX retains the combined template's slide layouts and master design.
- The topbar works across desktop app screens; clock and dialogs are usable by keyboard.
- API Test shows each capability result, reports failures accurately, does not mutate user data, and displays elapsed time.
- Snake works inside the desktop app and in an installed/offline package; high score and sound preference remain local.
- Build and inspect a desktop installer/runtime bundle before calling the update complete. Do not state that the update has been built, installed, or published until those steps have actually been performed.

---

<!-- Source: Update Notes 1.1.0.md -->

THIS UPDATE IS SYNCED TO DESKTOP VERSION

# Update Notes: Web App to Desktop Sync

The web-app changes below have been ported to the separate Windows desktop project as version **1.1.0**. Keep this document as a behavioral reference for future maintenance; the listed sync work is complete in the desktop source. The desktop backend tests, frontend build/lint, Electron syntax checks, and packaging-script syntax checks have passed. The versioned installer/runtime bundle has also been built, structurally verified, and published at [GitHub Releases](https://github.com/salmanmfa2/PBNCLeaner-desktop-releases/releases/tag/v1.1.0). End-to-end runtime download and app-update testing remain.

## How to use this guide

1. Use the behavior and test notes below when changing these features in either app.
2. Keep the desktop and web implementations aligned without assuming their UI, API, or packaging architecture is identical.
3. Preserve single-file PowerPoint export while maintaining staging as an additional workflow.
4. Run the desktop project's focused tests and build/package checks after future changes.
5. Do not copy web-only React or FastAPI code verbatim into a desktop app; preserve the behavior using its established UI, storage, and API patterns.

---

## 1. Remove Secure Link Building placeholder and center the landing page

### Product decision

Secure Link Building is no longer part of the planned app experience. The user decided not to build an in-app link shortener because established link-shortening services are more reliable. Do not recreate the placeholder or add a replacement link-building feature as part of this sync.

### Web changes already made

- Removed the **Secure Link Building / Coming soon** card from the landing page.
- Removed the `/menu-builder` route, `MenuBuilderPage.tsx` placeholder, and unused `logo_link.png` asset.
- The app's existing catch-all route redirects old `/menu-builder` URLs back to `/`.
- Updated the landing-page introduction and changed the feature grid from three columns to a centered, narrower two-column group for **PBN Analytics** and **Insight Hub**.
- Center-aligned the text inside both feature cards.
- Updated English/Indonesian README and developer documentation to remove Secure Link Building references and describe the remaining routes/features.
- The latest landing-page centering adjustment limits the feature area to a centered `max-w-2xl` grid, uses two equal columns at the `sm` breakpoint, and centers the text inside each card.

### Desktop sync result

The desktop placeholder route/page and landing-page card were removed, and the remaining landing-page cards were centered. Do not recreate the Secure Link Building placeholder or add a replacement link-building feature as part of this sync. This does not concern unrelated external links or tools.

### Web reference files

- `frontend/src/pages/LandingPage.tsx` — two remaining feature cards, centered grid/text, updated introduction.
- `frontend/src/App.tsx` — application routes; no `/menu-builder` route.
- Removed `frontend/src/pages/MenuBuilderPage.tsx` and `frontend/src/assets/logo_link.png`.
- Updated `README.md`, `README.id.md`, `DEVELOPER.md`, `DEVELOPER.id.md`, and `frontend/README.md`.

---

## 2. Compact Analytics action bar

### Expected behavior

Keep the dataset action bar compact, especially at the bottom of the Analytics screen where multiple export actions and the Es.III template selector can otherwise take up too much horizontal space.

- Replace long visible action captions with a short label and recognizable icon: `CSV`, `Excel`, `PPTX`, and `Stage`. The optional dashboard shortcut is labeled `Insights`.
- Keep the full action description available on mouse hover and keyboard focus using a tooltip. Buttons must also have descriptive accessible names; icon SVGs are decorative to assistive technology.
- Use concise labels for the other long actions as well: `Use first row` for promoting the first row to column headers, and `Combine & Download` for combining staged presentations in queue order. Keep the complete explanation in a tooltip and accessible name; show a short `Combining…` progress label.
- Preserve the existing actions and behavior: CSV/Excel exports include active filters; PPTX export uses the selected Es.III template; staging generates and queues a filtered PPTX; Insights opens the current dataset dashboard.
- Keep the Es.III selector understandable but compact. Its choices identify the number of people per slide (`4-row · 4 people` and `3-row · 3 people`).
- Keep Reset visible and unchanged. Buttons must remain keyboard-operable, with disabled and progress states intact.

### Desktop sync result

The desktop export toolbar now uses compact labels/icons and tooltips while preserving the existing actions and export behavior.

### Web reference

- `frontend/src/pages/AnalyticsPage.tsx` — `ActionTooltip` and the Analytics action bar markup.
- The app uses existing inline SVG icons and Tailwind utility classes; no new icon dependency was added.
- Verify at both narrow and wide window widths that actions wrap cleanly and tooltips are not clipped.

---

## 3. Sitasi Es.III and Es.IV PowerPoint column alignment

### Expected behavior

Center-align the following cells in every generated profile slide:

| Mode | Column names | Zero-based PowerPoint table column indexes |
|---|---|---|
| Sitasi Es.III | Usia (Th), Usia (Bl), Golongan, Lama Jab (Th), Lama Jab (Bl) | `2, 3, 4, 6, 7` |
| Sitasi Es.IV | Usia, Golongan, TMT Jabatan Lama | `2, 3, 5` |

The indexes refer to columns in the PowerPoint template table, not source spreadsheet column positions. Es.IV `Pertimbangan` is intentionally not included in its PowerPoint output.

### Desktop sync result

Desktop profile generation centers the specified Es.III and Es.IV table columns while preserving all other column alignments.

### Implementation details

- In the PowerPoint generator, associate the centered-column indexes with the relevant mode/template layout.
- Apply `PP_ALIGN.CENTER` to each cell in those columns on every generated slide. In the web implementation this is handled by `_center_table_columns` in `backend/app/services/powerpoint_service.py`.
- Keep other columns' existing alignment unchanged.

### Reference and tests

- Reference implementation: `backend/app/services/powerpoint_service.py` (`get_template_layout`, `_center_table_columns`, and the slide-generation loop).
- Tests: `backend/tests/test_sitasi_esiii_rule.py`, class `SitasiEsIVPowerPointLayoutTests` and the Sitasi Es.III generated-PowerPoint alignment test.
- Original focused validation passed 6 alignment-related tests.

---

## 4. Sitasi Es.III cleaning refinements and 3-row template option

### Cleaning behavior

During **Sitasi Es.III** cleaning only:

- Remove the exact text `Latar Belakang: -` from the `Keterangan` column.
- Remove the exact text `Ex Officio: -` from the `Jabatan Baru` column.

Preserve all other text and existing cleaning behavior. Verify how the desktop cleaner handles missing columns and whitespace before porting; do not broaden these exact replacements into unrelated cleanup rules.

### Template behavior

- Keep the existing `backend/templates/template.pptx` as the standard Sitasi Es.III template. It has **4 profile rows (4 people per slide)**.
- Add `backend/templates/template_3 Row.pptx` as an alternative. It has **3 profile rows (3 people per slide)**.
- Let the user choose the template when exporting **Sitasi Es.III**.
- The choice is manual per export. It is also used when adding an export to staging; changing the selection for a later export must not alter a presentation already generated and staged.
- Do not offer the 3-row option for Sitasi Es.III (Lite) or Sitasi Es.IV. Those continue using their existing templates.

### Desktop sync result

The desktop cleaner applies the two Es.III-only placeholder removals. The Es.III export offers the 4-row standard and 3-row template options; staging captures the generated PPTX and the selected template.

### Implementation details

1. Include `template_3 Row.pptx` in the desktop app's source assets and packaged/released application. Verify the packaged app can open it after installation, not only from a development checkout.
2. Add an Es.III-only template selector to the export UI. Default it to the existing standard template.
3. Pass the selected variant through the desktop UI to the PowerPoint generator. The web API represents the variants as `standard` and `three-row`; use equivalent typed values or enums if the desktop architecture differs.
4. Select the corresponding template before generating slides and compute the number of people per slide from the template's actual data rows where possible. Keep the header rows and field mapping correct for each template.
5. Ensure both direct download and staging use the same selected template.

### Reference and tests

- Cleaning implementation/tests: search the web backend cleaning code and `backend/tests/test_sitasi_esiii_rule.py` for the two exact replacement strings.
- Template selection and generation: `backend/app/services/powerpoint_service.py` (`get_template_layout`, `build_sitasi_profiles`) and `frontend/src/pages/AnalyticsPage.tsx` (the Es.III template selector).
- API parameter: `template_variant` on the PowerPoint export routes in `backend/app/api/dataset.py`.
- Frontend request/download helpers: `frontend/src/services/api.ts` (`SitasiEsIIITemplateVariant`, `generatePowerPoint`, `downloadPowerPoint`).
- Preserve/adapt tests that cover both template choices, slide row counts, and the cleaning replacements.

---

## 5. Sitasi PowerPoint staging and ordered merge (Es.III and Es.IV)

### User workflow and intended data flow

Staging stores **generated PowerPoint files**, not table rows or employee records:

1. Load and clean a dataset.
2. Apply a table filter (for example, filter Sitasi Es.III to Mutasi).
3. Choose the desired template for that export.
4. Click **Add filtered slides to staging**. Generate the PPTX immediately and keep that PPTX in the staging queue.
5. Change the filter and, if desired, the template; generate and stage another PPTX.
6. Reorder or remove staged presentations as needed.
7. Combine staged presentations into one downloadable PPTX. Their slides appear in staging order, and each keeps its own template/layout.

Staged files are held in browser memory for the current page session. They are lost when the page is reloaded or left. The app does not persist the staged employee/table data. Keep this session-only behavior unless a separate persistence feature is explicitly requested.

### Per-mode template rules

| Mode | Template choice | People per slide | Staging label |
|---|---|---:|---|
| Sitasi Es.III | User chooses standard or 3-row for each export | 4 or 3 | Show the selected 4-row or 3-row template |
| Sitasi Es.IV | Only the existing/default `template_es4.pptx`; no selector | 6 | Identify the default template as 6 people per slide |

Sitasi Es.III example: filter to Mutasi, choose the standard 4-people template, and stage it; then filter to Promosi, choose the 3-people template, and stage that. Combining both must retain the 4-row layout on the Mutasi slide(s) and the 3-row layout on the Promosi slide(s). Es.IV can also be staged and combined using its single default six-people template.

Sitasi Es.III (Lite) keeps its existing template behavior. Do not expose the Es.III template selector to Lite or Es.IV.

### UI behavior to preserve

- Staging is available for Sitasi Es.III, Sitasi Es.III (Lite), and Sitasi Es.IV profile exports.
- The standard single-presentation **Download Profiles PPTX** action remains available and continues to work independently of staging.
- Each staged entry should identify the mode, selected template where applicable, and active filter values (or say `No filters`).
- Allow moving an entry up/down, removing an entry, and clearing the queue.
- Disable conflicting actions while a PPTX is being generated or the queue is being combined; show errors instead of silently dropping a failed stage/combine.
- Combining requires at least two presentations. The web backend currently accepts at most 20 presentations, at most 25 MB per file, and 100 MB total. It validates `.pptx` filenames and presentation validity. If the desktop version uses different practical limits, preserve clear validation and user-facing errors, and keep the UI constraints in sync with its backend.

### Desktop sync result

Desktop staging generates and stores each PPTX before combining. Users can order/remove/clear entries; Es.III can mix its 4-row and 3-row layouts, while Es.IV uses its single six-row template. Combined slide order follows the staging queue.

### Web implementation map

1. **UI state and actions — `frontend/src/pages/AnalyticsPage.tsx`**
   - `StagedPowerPoint` stores an ID, a display label, and the generated PPTX `Blob`.
   - `handleStagePowerPoint` calls the generator with the active mode, sheet, current filters, and selected Es.III variant. It then appends the returned PPTX and a descriptive label to the queue.
   - Es.III staging labels distinguish `4-row template` from `3-row template`; Es.IV labels its default as `6 people per slide`.
   - `handleCombinePowerPoints` posts staged PPTX files in current queue order and downloads the returned merged file.
   - `moveStagedPowerPoint` and the staging panel implement reorder, remove, clear, progress, and error UI.
2. **Frontend export and upload — `frontend/src/services/api.ts`**
   - `generatePowerPoint` generates the filtered PPTX with the selected mode and template variant.
   - `combinePowerPoints` appends every staged PPTX to multipart form data as `files`, in order, and posts to `/export/powerpoint/merge`.
   - `downloadCombinedPowerPoint` downloads the response as `sitasi_profiles_combined.pptx`.
3. **Backend routes and validation — `backend/app/api/dataset.py`**
   - `POST /export/powerpoint/{dataset_id}` generates a filtered PPTX; its body contains filter selections and its query parameters include mode, sheet, and `template_variant`.
   - `POST /export/powerpoint/merge` accepts repeated multipart fields named `files`, reads and validates the uploads, calls the merge service, and returns a combined PPTX.
   - Route limits are defined by `MAX_STAGED_POWERPOINTS`, `MAX_STAGED_POWERPOINT_SIZE`, and `MAX_STAGED_POWERPOINT_TOTAL_SIZE`.
4. **PPTX generation and merging — `backend/app/services/powerpoint_service.py`**
   - `build_sitasi_profiles` filters the dataset and creates the PPTX before staging. Thus each stage is a self-contained export using the selected template.
   - `merge_sitasi_presentations` appends the source slides in input order. It retains each source slide's layout and related Open XML package parts under distinct package paths, remapping relationships and content-type entries rather than applying the first presentation's master/layout to every slide.
   - When adapting this logic, verify mixed-template merging specifically. A naive copy of slide XML alone may leave broken relationships or cause every slide to use the same master/layout.

### Reference tests and validation

- Staging/merge tests: `backend/tests/test_powerpoint_staging.py`.
  - Mixed standard Es.III, 3-row Es.III, and Es.IV presentations merge in input order.
  - The test verifies profile text, row counts/layout parts, invalid presentation rejection, and the upload route handler.
- Es.IV capacity/layout assertion: `backend/tests/test_sitasi_esiii_rule.py`, `SitasiEsIVPowerPointLayoutTests.test_layout_uses_esiv_template_and_6_data_rows`.
- Most recent web validation: all 35 backend tests passed and the frontend production build passed.
- A browser workflow check staged two Es.III generated PPTX files and submitted both in order to the merge request. The browser check used mocked HTTP responses; PPTX package merging itself is exercised by backend tests.

---

## Final desktop sync checklist

- [x] Remove the Secure Link Building placeholder/menu, its route/page, and unused asset; center the remaining landing-page cards.
- [x] Compact the Analytics action bar with icons, short labels, tooltips, and accessible names without changing actions.
- [x] Align Es.III and Es.IV PowerPoint columns; keep Es.IV `Pertimbangan` excluded.
- [x] Apply the two exact Sitasi Es.III text cleanups.
- [x] Package `template_3 Row.pptx` and expose its manual choice for Sitasi Es.III only.
- [x] Add staging for Es.III, Es.III (Lite), and Es.IV; identify the selected template/filter in each entry.
- [x] Keep Es.IV on its single default template with **6 people per slide** and no template selector.
- [x] Preserve each generated PPTX as the staged item and combine presentations in queue order while retaining mixed layouts.
- [x] Keep direct PPTX download independent of staging.
- [x] Add focused desktop tests and validate backend/frontend source behavior.
- [x] Build and structurally inspect the versioned installer/runtime bundle, verify updater metadata names the generated installer, and check runtime contents/checksum.
- [x] Publish the v1.1.0 installer/runtime release and verify its assets are present.
- [ ] Verify first-launch runtime download, subsequent offline launch, and confirmed update installation on an installed desktop app.

---

## Desktop runtime bundles and GitHub Releases updater

This infrastructure is desktop-only and does not change web deployment.

- Desktop version `1.1.0` targets the public `salmanmfa2/PBNCLeaner-desktop-releases` repository.
- `package-offline.ps1` creates a versioned NSIS installer without embedding the PyInstaller backend. The backend/dependencies are archived separately as `pbn-cleaner-backend-<version>-win-x64.zip` with a `.sha256` sidecar.
- First launch requests permission to download the runtime matching the installed app version, verifies its SHA-256 checksum, extracts it under Electron's `app.getPath('userData')`, and starts the local backend. Internet is required for initial setup; SQLite/workbook user data remains under `%LOCALAPPDATA%\\PBNCleaner`.
- Packaged apps check GitHub Releases for updates and download available installers automatically; the user confirms before an update installs and restarts the app.
- `publish-release.ps1` uploads the installer, `latest.yml`, blockmap, runtime ZIP, and checksum using the authenticated GitHub CLI. The v1.1.0 release has been published; future releases require a version bump, a new package build, and authenticated GitHub CLI.
- The `1.1.0` build is complete. `latest.yml` points to the exact generated installer filename; the runtime ZIP has the root executable, all three PowerPoint templates, and a matching SHA-256 sidecar; `app.asar` contains the updater/bootstrap dependencies; and the installer resources do not embed the Python runtime.
- The `v1.1.0` release is live at `https://github.com/salmanmfa2/PBNCLeaner-desktop-releases/releases/tag/v1.1.0` with installer, blockmap, updater metadata, runtime ZIP, and checksum assets. Build and asset checks passed. First-run runtime download, subsequent offline startup, and confirmed update flow still need validation on an installed app.

### Finalized 1.1.0 desktop patch

- Added two home-screen buttons: **Catatan Pembaruan** opens Indonesian patch notes, and **Catatan yang Belum Diperbaiki** opens the current staging caveat.
- The caveat instructs users to choose **Repair** if prompted while opening a PPTX and manually add any missing title header from staging.
- Rebuilt the finalized package without changing the app version using `.\package-offline.ps1 -Finalized`; local output is `release\desktop-win-1.1.0 Finalized`.
- Replaced the assets on the existing public `v1.1.0` GitHub release with the finalized installer, blockmap, updater metadata, and backend runtime bundle/checksum.
- Added `PBN-Cleaner-Setup-1.1.0.exe.sha256` and `SHA256SUMS-1.1.0.txt` for this final 1.1.0 publication. Verified every manifest entry locally and compared all seven uploaded GitHub asset SHA-256 digests against the local finalized files. Also verified the installer SHA-512 against `latest.yml` and the runtime SHA-256 sidecar.
- These additional checksum files are a one-off for finalized 1.1.0. The runtime's existing SHA-256 verification and electron-updater's SHA-512 validation from `latest.yml` continue to work as normal app behavior.
- Since the app version remains 1.1.0, existing 1.1.0 installations will not auto-update to the replaced same-version assets; users must download and run the finalized installer manually.
- Fixed stale same-version runtime caching: uninstalling Electron can leave `%APPDATA%` user data behind, and the old 1.1.0 bootstrap previously reused any cached `PBNCleaner.exe` without knowing it was built before the finalized UI. Only version 1.1.0 uses the `.runtime.sha256` marker: a cached executable without it triggers a consent prompt to refresh from the finalized release, then gets replaced with the verified runtime. The marker is not required by later app versions. After reinstalling the finalized installer, accept this refresh when prompted.

