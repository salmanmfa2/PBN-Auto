# Panduan Pengembang

Dokumen ini membantu kontributor baru—terutama pengembang pemula—memahami bagian yang perlu diubah, struktur proyek, dan tugas pengembangan yang umum.

## Cakupan Rilis

- Pembaruan web saat ini adalah **2.0**. Lihat [Catatan pembaruan 2.x](./Update%20Notes/Update%20Notes%202.x.md) serta [Catatan pembaruan 1.x](./Update%20Notes/Update%20Notes%201.x.md) untuk seluruh rilis Web dan Desktop 1.x (1.7.1 tetap final dan tidak diubah).
- Navigasi utama desktop hanya berisi PBN Analytics dan Insight Hub serta tidak memiliki sistem login. Menu tambahan dan alur akun hanya berlaku untuk web.
- Generate ND Undangan Pelantikan tersedia bagi pengguna web yang sudah masuk; alur semua sheet menjadi rute utama dan unduhan dokumen dapat dipilih berdasarkan unit dan moda. Analisis Kinerja DJPb dapat dilihat publik, termasuk Guest; Super Admin dan God User dapat mengunggah atau menyesuaikan data. Beberapa triwulan disimpan terpisah, dengan penggantian per triwulan dan perbandingan terhadap periode sebelumnya. Bahan Pendukung MPK telah diimplementasikan sebagai pustaka tautan OneDrive ber-versi pada web **1.6.0**; menu terpisah placeholder **Simulasi Mutasi** telah dihapus dan digantikan oleh integrasi penuh di **Insight Hub → Standardisasi Unit**, sedangkan tab **Download Data** dibatasi untuk Level 2–4.
- Template Studio adalah fitur Admin/Super Admin untuk mengelola versi template Word dan PowerPoint. Fitur ini memeriksa placeholder split-run serta struktur OOXML, menyimpan versi yang belum dihapus dengan nomor versi per-slot yang monoton, menggunakan template kustom aktif dengan fallback template bawaan, dan menyediakan aktivasi, rollback, reset, pratinjau, unduh, serta hapus lembut.

## Gambaran Umum

- **Tujuan**: Platform pengelolaan data untuk pembersihan dataset PBN dan analitik. Backend menggunakan FastAPI (Python), sedangkan frontend menggunakan React 19, Vite, dan React Router (TypeScript).
- **Arsitektur & Guardrails**: Routing modular berbasis React Router v7. Seluruh kode baru dan refactoring wajib mematuhi [docs/CLAUDE.md](./docs/CLAUDE.md) dan [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md): jaga `frontend/src/pages/*` tetap sebagai thin route shell, batasi setiap file `.tsx` maksimal **250 baris**, simpan logika fitur di `frontend/src/features/<domain>/` (`components/`, `hooks/`, `utils/`, `__tests__/`), tambahkan endpoint HTTP baru di modul domain `frontend/src/services/api/` (bukan di monolit lama `services/api.ts`), dan sertakan pengujian Vitest + React Testing Library.

## Mulai Cepat (Lokal)

- Penyiapan Windows pertama kali:
  - Pasang XAMPP dan jalankan layanan MySQL lokal. Siapkan dump skema/data referensi `pbncleaner` terbaru yang memiliki definisi tabel `fetch_pbnopen` dan `dt_employee` tanpa baris pegawai, tabel referensi yang sudah terisi, serta kolom `ref_unit_kerja.city` / `prov`. Dump disediakan terpisah dan tidak disimpan di repositori.
  - Jalankan `setup-developer.bat` satu kali. Skrip memeriksa/memasang Python 3.12 dan Node.js 22.12+, memasang dependensi backend/frontend, membangun frontend, meminta konfirmasi sebelum mengimpor ke database lokal `pbncleaner`, dan membuat `backend/.env` yang diabaikan Git.
  - Skrip tidak memasang XAMPP atau membuat akun Admin. Setelah setup, jalankan `run-app.bat` dan buat akun `salmanmfa` sebagai Super Admin; startup akan menaikkan akun tersebut ke Level 4. Pemeliharaan database tersedia bagi akun Level 4. Hanya administrator Level 4 yang dapat memberikan atau mengelola peran Level 4. Impor dapat mengganti isi database lokal; jangan arahkan ke produksi.
- Backend:
  - Buat dan aktifkan Python virtual environment di `backend/`.
  - Pasang dependensi: `pip install -r requirements.txt`.
  - Jalankan server pengembangan: `python run_server.py` (mendeteksi port kosong secara otomatis).
  - Health check: `GET http://localhost:8000/health`.
- Frontend:
  - Dari `frontend/`, jalankan `npm install`, kemudian `npm run dev` untuk pengembangan atau `npm run build` untuk build produksi.
  - Rute mencakup `http://localhost:5173/`, `/pbn-analytics`, `/insights`, `/insights-beta`, `/analisis-kinerja`, `/analisis-mutasi`, `/penyusunan-kandidat`, `/manajemen-plt-plh`, `/undangan-pelantikan`, `/summary-pdf-groq`, `/bahan-pendukung-mpk`, `/admin`, dan `/login`. Rute lama `/undangan-pelantikan-experimental` diarahkan ke alur utama.
- Menjalankan aplikasi lokal dengan satu klik:
  - Klik dua kali `run-app-testing.bat` dari direktori utama proyek untuk menjalankan backend lokal dan frontend Vite di port terpisah.
  - Backend pengembangan memakai database dan penyimpanan dataset yang sama dengan aplikasi LAN sesuai konfigurasi. Perubahan data dan migrasi skema saat startup akan berlaku untuk aplikasi aktif; berhati-hatilah saat menguji perubahan.
- Menjalankan aplikasi di jaringan dengan satu klik:
  - Klik dua kali `run-app.bat` dari direktori utama proyek. Dengan `host: "auto"`, launcher mendeteksi IPv4 Wi-Fi/LAN saat ini, membangun URL API frontend, dan mengatur origin CORS yang sesuai.
  - Isi `host` di `config.json` dengan hostname atau alamat reservasi untuk mengganti deteksi otomatis.
  - Jika diperlukan, sajikan frontend hasil build dengan `serve-frontend.ps1`; rute aplikasi seperti `/login` dapat dibuka dan dimuat ulang secara langsung.

## Struktur Repositori (File Penting)

- `backend/` — aplikasi FastAPI
  - `app/api/templates.py` — endpoint Template Studio untuk daftar/detail slot, inspeksi OOXML, unggah/aktivasi/unduh/hapus versi, reset, dan pratinjau.
  - `app/models/template_version.py` — model persistence versi dan audit Template Studio.
  - `app/services/template_studio/` — registry slot, keamanan/inspeksi OOXML, penyimpanan lokal aman dan fallback, lifecycle versi, serta preview.
  - `frontend/src/features/templates/` — komponen tab, hook, tipe API, dan pengujian Vitest Template Studio.
  - `TEMPLATE_STORAGE_ROOT` — root penyimpanan template eksternal opsional; template unggahan harus berada di luar direktori `backend/templates/` yang dilacak Git.
  - `app/api/flight_estimate.py`, `app/models/flight_estimate.py`, `app/schemas/flight_estimate.py`, `app/services/flight_estimate/` (`airport_resolver.py`, `pricing_engine.py`, `cache_and_history.py`, `links.py`, `constants.py`), dan `backend/data-source/indonesia_airports.json` — Tab ke-5 Insight Hub (**Estimasi Biaya Mutasi**) pada `/insights/pbn/database/flight-estimate`: resolusi koordinat unit ke bandara terdekat (12 KP/BLU Jakarta + 217 `ref_abk_unit`), pemilihan moda otomatis (`car`/`train`/`flight`), tarif SerpApi Google Flights cache-first (`SERPAPI_API_KEY`, 250/bulan, tanpa auto-kedaluwarsa dengan peringatan `> 7 hari`), riwayat sesi (`flight_estimate_history`), serta pengaturan formula darat/SBM kustom.
  - `frontend/src/features/flight_estimate/` & `frontend/src/services/api/flightEstimate.ts` — Peta rute interaktif `d3-zoom`, pengali 1-Way/2-Way & pax, viewer cache tersimpan, pemulihan riwayat sesi, dan panel formula darat/SBM. Lihat [docs/flight_price_analysis.md](./docs/flight_price_analysis.md).
  - `main.py` — entry point aplikasi dan pendaftaran router.
  - `run_server.py` — launcher Uvicorn dengan deteksi port dinamis (mencari port kosong mulai dari 8000).
  - `app/api/cleaning.py` — endpoint pembersihan (auto-clean, hapus kolom, ganti nama, hapus duplikat, hapus baris, dan pengaturan header).
  - `app/services/cleaning_recommendation_service.py` — membandingkan sheet yang diunggah dengan workbook verifikasi dan memberikan rekomendasi tanpa mengubah dataset.
  - `templates/verification/` — workbook format sumber yang digunakan untuk rekomendasi metode pembersihan.
  - `app/api/insights.py` — endpoint dashboard PBN; permintaan filter menghitung ulang agregat dari seluruh dataset.
  - `app/api/insights_beta.py` — endpoint Insight Hub berbasis database untuk `pbncleaner.fetch_pbnopen`; rute kanonik frontend berada di `/insights/pbn/database` dan alias lama `/insights-beta` dipertahankan.
  - `app/api/plt_plh.py` — API monitoring Plt./Plh., termasuk pencarian pegawai PBN Open khusus Admin.
  - `app/api/pelantikan_agenda.py` — API agenda milik pengguna, unggah/pencocokan roster, pilihan peserta, dan pembuatan ZIP.
  - `app/api/performance_kinerja.py` — dashboard/data/ekspor kinerja publik, endpoint edit manual Nilai Koreksi dan log/undo khusus Admin, serta endpoint unggah dataset/pemeriksaan dan sinkronisasi koreksi EPRIDE khusus Super Admin.
  - `app/api/auth.py` — endpoint login, pendaftaran, sesi, preferensi pengguna, dan administrasi akun.
  - `app/api/mpk_documents.py` — CRUD, version control, open/refresh, archive/restore, hapus, dan hapus permanen Bahan Pendukung MPK.
  - Router Admin di `auth.py` menyediakan endpoint pratinjau/terapkan/sinkronisasi database dengan allowlist khusus Level 4; hanya administrator Level 4 yang dapat memberikan Level 4 melalui manajemen akun.
  - `app/api/chat.py` — endpoint chat pengguna terautentikasi; kredensial penyedia tetap di backend.
  - `app/services/chat_service.py` — mengirim ringkasan kemampuan aplikasi yang ringkas dan dikelola di kode ke Groq pada setiap permintaan; README dan dokumentasi developer tidak dibaca ulang saat runtime. Selaraskan ringkasan tersebut dengan perilaku aplikasi yang telah diverifikasi ketika fitur berubah.
  - `app/services/dataset_service.py` — logika DataFrame utama. Mengarahkan proses ke cleaner programatis atau membaca file aturan teks lama.
  - `app/repositories/pbn_dashboard_repository.py` — memisahkan pembacaan dari tabel sumber pegawai bersama.
  - `app/services/pbn_dashboard_service.py` — memvalidasi kolom dashboard, menerapkan filter, serta menghitung jumlah pegawai dan distribusi grafik melalui repository.
  - Insight Hub menggunakan ulang perhitungan dan skema respons dashboard yang sama; data dibaca dari `pbncleaner.fetch_pbnopen` melalui engine SQLAlchemy dan menyediakan tab Overview, Proyeksi Pensiun, Standardisasi Unit (dengan Zona Unit & Simulasi Mutasi SDM), Estimasi Biaya Mutasi, serta Download Data (Level 2+).
  - `app/services/kinerja/` — alur kerja kinerja yang dipisah ke perhitungan bersama, unggahan, koreksi, dashboard/cache, data pegawai, query, dan ekspor. Pertahankan `__init__.py` tetap ringan; pemanggil API/auth mengimpor modul yang dibutuhkan secara langsung.
  - `app/models/performance_kinerja.py` dan `app/schemas/performance_kinerja.py` — model data kinerja tersimpan dan tipe API.
  - `app/services/pbnopen_import_service.py` menangani penggantian sumber yang diizinkan, pemeliharaan tabel referensi dengan ID stabil, dan sinkronisasi pegawai berdasarkan NIP; perubahan dipratinjau dan diterapkan secara transaksional.
  - `app/services/auth_service.py` — siklus akun/sesi, aturan peran, dan preferensi tampilan tersimpan.
  - `app/history_db.py` — migrasi startup yang menaikkan akun `salmanmfa` ke Level 4 dan memperbarui constraint peran umum 1–4; migrasi SQLite mempertahankan sesi/preferensi.
  - `app/cleaners/` — modul cleaner programatis:
    - `pbn.py`, `pbn_edu.py`, `pbn_edu_hb.py`, `sitasi_esiii.py`, `sitasi_esiv.py` — masing-masing mengembalikan konfigurasi pembersihan.
  - `app/storage/dataset_store.py` — penyimpanan dataset dalam memori (UUID -> sheets). Data bersifat sementara dan akan hilang saat server dimulai ulang.
  - `app/history_db.py` — engine dan sesi SQLAlchemy bersama untuk MySQL/MariaDB, registrasi model, serta migrasi skema saat startup.
  - `app/models/auth.py` — model akun, sesi, dan preferensi pengguna.
  - `app/models/cleaning_history.py` — model SQLAlchemy untuk tabel riwayat pembersihan.
  - `app/models/plt_plh.py` dan `app/services/plt_plh_service.py` — record monitoring, masa kerja/status, ekspor Excel, dan lookup pejabat pengganti.
  - `app/models/pelantikan_agenda.py` dan `app/services/pelantikan_agenda/` — snapshot agenda/peserta persisten serta alur roster, dokumen, dan ekspor yang modular.
  - `app/models/mpk_document.py`, `app/schemas/mpk_document.py`, `app/services/mpk_document_service.py`, dan `app/services/mpk_security.py` — record versi MPK, password hash Argon2, enkripsi tautan Fernet, dan otorisasi mutasi backend.
  - `app/utils/employee_formatting.py` — pemformatan jabatan definitif bersama untuk alur berbasis pegawai.
  - `app/schemas/pbn_dashboard.py` — skema permintaan filter dashboard.
  - `app/services/history_service.py` — helper pencatatan dan pengambilan riwayat pembersihan.
  - `Cleaning Logic/` — direktori file aturan teks (fallback lama; utamakan cleaner programatis).
  - `sql/001_create_cleaning_history.sql` — skrip inisialisasi MySQL untuk database dan tabel.
  - `sql/002_create_plt_plh_monitoring.sql` — skema monitoring Plt./Plh., termasuk snapshot NIP opsional.
  - `sql/003_create_users_and_sessions.sql` — skema akun web, sesi, dan preferensi tampilan pengguna.
  - `sql/004_populate_ref_unit_kerja.sql` — data referensi `ref_unit_kerja`.
  - `sql/005_create_pelantikan_agendas.sql` — skema agenda Pelantikan dan snapshot peserta.
  - `sql/006_create_performance_kinerja.sql` — skema dataset, record, insight, dan log edit Analisis Kinerja.
  - `sql/007_create_user_feedback.sql` — tabel masukan pengguna dan referensi pengirim.
  - `sql/008_add_unit_is_active.sql` — menambahkan flag `is_active` pada `ref_unit_kerja` dan `ref_abk_unit`.
  - `sql/009_create_template_studio.sql` — skema versi dan audit log Template Studio.
  - `sql/010_add_unit_zona.sql` — menambahkan kolom `zona` pada `ref_abk_unit`.
  - `sql/011_create_flight_estimate_tables.sql` — tabel `ref_airports`, `flight_price_cache`, dan `flight_api_monthly_usage`.
  - `sql/012_create_flight_estimate_history.sql` — tabel `flight_estimate_history` untuk riwayat sesi dan pemulihan instan.

- `frontend/` — aplikasi React + Vite dengan React Router
  - `src/pages/` — komponen rute (halaman yang sudah direfaktor berupa thin shell; monolit yang tersisa dipecah bertahap sesuai `docs/ARCHITECTURE.md`):
    - `LandingPage.tsx` — thin route shell (rute `/`) yang mendelegasikan ke `src/features/landing/`.
    - `PerformanceAnalysisPage.tsx` — thin route shell (rute `/analisis-kinerja`) yang mendelegasikan ke `src/features/performance/`.
    - `PelantikanAgendaPage.tsx` — thin route shell (rute `/undangan-pelantikan` & `/:agendaId`) yang mendelegasikan ke `src/features/pelantikan/`.
    - `AnalyticsPage.tsx` — antarmuka pembersihan dataset PBN (rute `/pbn-analytics`).
    - `InsightHubPage.tsx` — dashboard interaktif PBN Open + Edu + HB (rute `/insights`).
    - `LoginPage.tsx` / `AdminPage.tsx` — login web, inbox feedback, workspace akun Super Admin, tab Template Studio, dan dialog pemeliharaan database God User.
    - `PltPlhManagementPage.tsx` — UI monitoring khusus web (`/manajemen-plt-plh`).
    - `CandidatePreparationPage.tsx` — workspace kandidat dan ekspor PPTX (`/penyusunan-kandidat`).
    - `MutationAnalysisPage.tsx` — Analisis Mutasi/Promosi & Talent Finder (`/analisis-mutasi`).
    - `FragmentPetikanPage.tsx` / `PdfSummaryPage.tsx` — pemotongan PDF (`/fragment-petikan`) dan ringkasan PDF Groq (`/summary-pdf-groq`).
    - `MpkDocumentPage.tsx` — pilihan Dokumen Baru/Version Control, tabel versi, dialog password mutasi, arsip/pulihkan, dan refresh per baris (`/bahan-pendukung-mpk`).
  - `src/features/pelantikan/` — modul Agenda Pelantikan hasil refactoring (`PelantikanWorkspace.tsx`, `types.ts`, `utils/`, 6 hook di `hooks/`, 15 komponen ≤ 250 baris di `components/`, dan 5 suite pengujian Vitest di `__tests__/`). Lihat [docs/agenda_pelantikan_refactor.md](./docs/agenda_pelantikan_refactor.md).
  - `src/features/performance/` — modul Analisis Kinerja DJPb (`PerformanceAnalysisFeature.tsx`, `api/performanceApi.ts`, `components/`, `hooks/`, `utils/`, dan `__tests__/`).
  - `src/features/landing/` — modul halaman utama (`landingData.ts`, `useLandingState.ts`, `components/`, dan `__tests__/`).
  - `src/App.tsx` — rute, gerbang sesi/peran, dan pemasangan toolbar/chat/feedback bersama.
  - `frontend/index.html` — judul dokumen browser (`MPK Workspace`).
  - `src/contexts/AuthContext.tsx` & `src/contexts/MenuAccessContext.tsx` — autentikasi, mode Guest, status sesi, dan kebijakan View/Edit per menu.
  - `src/components/AppToolbar.tsx` — jam yang dapat digeser, utilitas yang dapat disembunyikan, menu tema, dan dialog toolbar. Konten Patch Notes dalam aplikasi serta versi default dikelola di `PATCH_NOTES` dan `selectedPatchVersion` pada file ini.
  - `src/components/ChatWidget.tsx` — UI Groq chat terautentikasi dan tampilan Markdown.
  - `src/components/FeedbackWidget.tsx` — formulir masukan ringkas bertag menu di samping Chat AI.
  - `src/main.tsx` — entry point frontend yang membungkus App dengan `<BrowserRouter>`.
  - `src/hooks/useDataset.ts` — aksi dataset tingkat tinggi dan panggilan API untuk pembersihan dataset.
  - `src/services/api/` — modul HTTP per domain yang berbagi `client.ts` (instance Axios & interceptor auth) dan `download.ts` (`downloadBlob`): `pelantikan.ts`, `templates.ts`, `flightEstimate.ts`, serta barrel `index.ts`.
  - `src/services/api.ts` — monolit API lama (tidak digunakan untuk endpoint baru; mengekspor ulang modul domain untuk kompatibilitas mundur).
  - `src/features/cleaning/DataTable.tsx` — komponen tabel untuk halaman; menangani pagination, filter, dan pengurutan.

- `config.json` — konfigurasi deployment terpusat; `host: "auto"` mengaktifkan deteksi alamat LAN dinamis, sedangkan port dan origin CORS loopback tetap dapat diatur.
- `resolve-network-config.ps1` — resolver host bersama untuk launcher/deployment jaringan; mengutamakan Wi-Fi aktif dan menghitung origin CORS frontend.

## Pemeliharaan Database Admin (Web)

- Popup database Admin yang sudah ada tetap digunakan. Super Admin level 3 dapat membukanya, tetapi akan melihat `You have no authority to view this page.`; endpoint API juga mewajibkan Level 4 untuk operasi database. Hak Super Admin lainnya tetap tersedia bagi Level 3.
- Level 4 adalah peran, bukan batasan username. `init_history_db()` menaikkan akun `salmanmfa` dan memperbarui constraint database saat startup. Level 4 mencakup kemampuan Super Admin serta pemeliharaan database; hanya administrator Level 4 yang dapat memberikan atau mengelola akun Level 4. Cadangkan MySQL/MariaDB bersama dan uji migrasi pada salinan sebelum deployment.
- Kebijakan menu web menyimpan level minimum View/Edit. Semua kartu menu tetap terlihat, sementara route guard bersama dan dependensi API menegakkan akses; hanya God User (Level 4) yang dapat mengubah kebijakan. Default Admin adalah Super Admin (Level 3), dan Level 2 ditampilkan sebagai Special User. Pemeriksaan peran untuk operasi sensitif tetap berlaku.
- Dialog **Set Auth Menu** khusus God User dirender pada level halaman Admin secara independen dari dialog Database Management.
- Katalog backend menggunakan allowlist: penggantian `fetch_pbnopen` atau `fetch_pbnopen_q2_2026`; sinkronisasi `dt_employee` hanya dari `fetch_pbnopen` atau `dt_employee_q2_2026` hanya dari `fetch_pbnopen_q2_2026`; pembaruan lima tabel `ref_*` bersama berdasarkan primary ID. Browser tidak mengirim nama skema/tabel mentah.
- Pratinjau CSV memvalidasi seluruh kolom dan melaporkan jumlah baris sebelum diterapkan. Penggantian sumber dan pembaruan referensi berjalan dalam transaksi. ID referensi tetap stabil; ID yang masih dipakai salah satu tabel pegawai tidak dapat dihapus. Sinkronisasi memetakan label melalui referensi bersama, mempertahankan `employee_id` untuk NIP yang cocok, menambah NIP baru, dan menghapus pegawai yang tidak lagi ada di sumber. Sumber kosong ditolak agar tabel tidak terhapus tanpa sengaja.
- Pemeriksaan terfokus: dari `backend/`, jalankan `python -m unittest discover -s tests -p 'test_pbnopen_import.py'`, `python -m unittest discover -s tests -p 'test_auth_service.py'`, dan `python -m unittest discover -s tests -p 'test_auth_migration.py'`. Tes migrasi mencakup SQLite; migrasi MySQL/MariaDB tetap perlu diuji pada salinan database.

## Aturan Auto-Clean: Cara Kerja dan Penambahan Mode

- File aturan berada di `backend/Cleaning Logic/`. Setiap file berisi deskripsi teks sederhana. Parser mendukung direktif berikut:
  - `Skiprows : N` — menghapus N baris pertama sebelum pemrosesan.
  - `Delete Column : 1,2,5-10` — kolom yang dihapus berdasarkan posisi mulai dari 1; rentang dengan `-` dan daftar dengan koma didukung.
  - `Rows to be Deletd  : if Null in Column X` — menghapus baris jika kolom X bernilai null.
  - `Col <N> -> New Name` — petunjuk penggantian nama kolom berdasarkan posisi jika pembacaan header bermasalah.

- Untuk menambahkan mode auto-clean (disarankan menggunakan cleaner programatis):
  1. Buat modul baru di `backend/app/cleaners/mymode.py` (salin struktur dari `pbn.py`). Kembalikan dictionary dengan kunci `skiprows`, `delete_positions`, dan `rename_columns`.
  2. Impor dan daftarkan modul di `backend/app/cleaners/__init__.py` dalam mapping `CLEANER_MODULES`.
  3. Mode tersebut akan tersedia otomatis di routing backend melalui `dataset_service.py`.
  4. Tambahkan nama mode ke dropdown di `frontend/src/pages/AnalyticsPage.tsx` (cari `<select>` pada bagian "Auto Clean").
  5. Uji dengan mengunggah file dan memilih mode baru dari dropdown.

  **Pilihan file teks lama:** Jika memilih aturan teks, tambahkan file di `backend/Cleaning Logic/` dan petakan melalui `_load_auto_clean_rules()` di `backend/app/services/dataset_service.py`. Cleaner programatis lebih disarankan karena lebih jelas dan efisien.

- Sitasi Es.III menerapkan `_to_proper_case` pada `Keterangan` setelah menghapus enam karakter awal. Sitasi Es.IV menerapkan helper yang sama pada `Pertimbangan` setelah kolom sumber ditemukan/diganti nama. Helper tidak mengubah nilai non-teks dan nilai kosong.

**Rekomendasi metode pembersihan**
- `GET /clean/recommend-method/{dataset_id}?sheet_name=...` membandingkan sheet dengan workbook yang tersedia di `backend/templates/verification/`.
- Workbook PBN menggunakan header yang sama, sehingga recommender juga membandingkan pola isi pada kolom tambahan Homebase/Pendidikan. Template Sitasi dibedakan melalui posisi header tabel.
- Recommender hanya menyarankan metode dan tidak menjalankan pembersihan. PBN Open + Edu belum memiliki workbook verifikasi tersendiri sehingga tidak disarankan otomatis.

## Template Ekspor PowerPoint

- Pembuatan PPT ditangani oleh `backend/app/services/powerpoint_service.py`.
- File template berada di `backend/templates/`:
  - `template.pptx` — tata letak Sitasi Es.III
  - `template_es4.pptx` — tata letak Sitasi Es.IV
- Layanan memilih template berdasarkan `mode` yang dipilih dan menyusun ulang baris berdasarkan struktur tabel dalam template.
- Template Es.IV dirancang untuk 6 baris data per slide ditambah satu baris header. Menggunakan struktur Es.III sebelumnya akan membuat hasil ekspor tidak sesuai.
- Jika template diubah, pastikan jumlah kolom dan rumus jumlah baris di exporter tetap sesuai desain.

## Pemetaan Ekspor Es.IV

- `No` -> `index`
- `Nama/NIP` -> `Nama/NIP`
- `Usia` -> `Usia`
- `Gol` -> `Pangkat/Gol/TMT`
- `Jabatan Saat Ini` -> `Jabatan Lama`
- `TMT (Lama Jab)` -> `TMT Jabatan Lama`
- `Usul Jabatan Baru` -> `Jabatan Baru`
- `Homebase, Tour of Area` -> `Tour of Area`
- Tabel slide mengharapkan 8 kolom dan 7 baris total (header + 6 profil).

## Perilaku Parser dan Titik Ekstensi

- Parser di `dataset_service.py` mengembalikan dictionary berisi `skiprows`, `delete_positions` (daftar integer), `delete_rows_null_columns` (daftar posisi kolom), dan `rename_columns` (posisi -> nama). Layanan kemudian:
  - Menerapkan `skiprows` dengan memotong DataFrame.
  - Menghapus baris yang memiliki nilai null pada kolom yang ditentukan.
  - Mengganti nama kolom berdasarkan posisinya.
  - Menghapus kolom berdasarkan posisinya.
- Untuk menambahkan direktif (misalnya memangkas spasi atau mengubah tipe data), perluas `_load_auto_clean_rules` untuk membaca direktif baru, lalu perbarui `apply_auto_clean` agar menerapkannya.

## Database Riwayat Pembersihan

- Setiap aksi pembersihan dicatat ke MySQL oleh `backend/app/api/cleaning.py`.
- Metadata yang disimpan mencakup ID dataset, aksi, status, jumlah baris dan kolom sebelum dan sesudah proses, serta detail permintaan.
- Endpoint riwayat: `GET /clean/history/{dataset_id}?limit=100`.
- Konfigurasikan MySQL melalui `backend/.env` (template: `backend/.env.example`).

## Dashboard PBN Open + Edu + HB

- Di PBN Analytics, terapkan metode pembersihan `PBN Open + Edu + HB`, lalu pilih **Open Dashboard**. Tautan meneruskan ID dataset aktif dan nama sheet terpilih ke `/insights`.
- `POST /insights/pbn/dashboard/{dataset_id}?sheet_name=...` menerima filter opsional `age_min`, `age_max`, `tenure_min`, `tenure_max`, `eselon`, `education`, `region`, `unit`, dan `rumpun`. Daftar kategori kosong berarti “semua”.
- `POST /insights/pbn/dashboard/{dataset_id}/people?sheet_name=...` menerapkan filter yang sama dan mengembalikan baris pegawai yang sesuai untuk popup **View table**.
- Layanan dashboard menghitung agregat dari seluruh DataFrame dalam memori (bukan hanya pratinjau 500 baris) setiap kali filter berubah. Daftar Eselon atau pendidikan yang kosong berarti “semua”.
- Kolom keluaran yang diperlukan adalah `Sex`, `Usia (th.)`, `TMT Jabatan`, `Eselon`, `Pendidikan Terakhir (Short)`, `Rumpun Pdd Terakhir`, `Region Homebase`, `Unit Eselon II`, dan `Agama`. Pencocokan header mengabaikan kapitalisasi dan tanda baca.
- Cleaner mempertahankan nilai `TMT Jabatan` apa adanya. Dashboard mem-parsing nilai (termasuk teks tanggal dengan apostrof di depan) untuk menghitung masa jabatan tanpa mengubah data hasil pembersihan. Masa jabatan dihitung dalam tahun kalender penuh hingga tanggal saat ini. Baris dengan usia/TMT kosong tetap disertakan pada tampilan rentang penuh dan dikecualikan jika rentang terkait dipersempit.
- Popup menampilkan `index`, `Nama`, `Eselon`, `Jabatan`, `Pendidikan Terakhir (Th.)`, `Jurusan`, dan `Universitas/Sekolah Tinggi`; `Pendidikan Terakhir (Short)` digunakan jika header pendidikan yang diminta tidak tersedia.
- Pembacaan database dipisahkan ke `app/repositories/pbn_dashboard_repository.py`; akses SQL/sumber data tetap di repository, sedangkan filter/agregasi dashboard berada di `pbn_dashboard_service.py`. Versi dataset dan database Insight Hub berbagi perilaku layanan tersebut.

## Bahan Pendukung MPK

- Halaman terpasang pada `/bahan-pendukung-mpk`; kunci menu adalah `progress-bahan`.
- `MpkDocumentPage.tsx` menyediakan Dokumen Baru, Version Control, pencarian, filter cluster/status, pagination, edit, refresh per baris, arsip/pulihkan, hapus versi, dan hapus permanen.
- Row `MpkDocument` menggunakan `base_document_id` dan `version_number`. Root `v1` tidak memiliki base ID; versi berikutnya mengacu ke root.
- Dokumen baru dimulai dari `v1`. Pembuatan versi menyalin Nama, Deskripsi, Cluster/custom cluster, mode keamanan, dan password hash lalu menyimpan tautan serta Last Updates baru.
- Hapus versi menata ulang nomor versi aktif. Hapus record `v1` mempromosikan versi aktif tertua menjadi record dasar dan mengikat ulang versi lain.
- Mode normal menyimpan tautan apa adanya. High Security menyimpan password hash Argon2 dan tautan terenkripsi Fernet. `/mpk-documents/{id}/open` mengembalikan tautan hanya setelah password terverifikasi.
- Edit, pembuatan versi, refresh, hapus, arsip, pulihkan, dan hapus permanen yang terlindungi menerima serta memverifikasi password saat ini. Otorisasi ditegakkan pada service backend, bukan hanya pada dialog React.
- Atur `MPK_DOCUMENT_ENCRYPTION_KEY` di `backend/.env` pada secret stabil yang dicadangkan terpisah. Key ini terpisah dari password dokumen dan kredensial database. Kehilangan atau perubahan key membuat tautan keamanan tinggi lama tidak dapat didekripsi.
- Password dokumen yang terlupakan tidak dapat dipulihkan atau ditampilkan. Record terlindungi harus dihapus dan dibuat ulang.

## Analisis Kinerja DJPb

- Setiap record kinerja menyimpan `NKP Perhitungan` (70% NKP Awal + 30% NKO saat NKP Awal >= NKO; selain itu 90% + 10%) dan `Status NKP Perhitungan`, memakai lima ambang kategori yang sudah ada (>=115, >=110, >=100, >=90, dan di bawah 90) setelah skor dibulatkan ke dua angka desimal yang ditampilkan. Unggah penuh menghitung kedua nilai ini, migrasi startup mengisi skor lama dan memperbarui status tersimpan, dan keduanya tampil di Daftar Pegawai Lite View serta ekspor. Jika input tidak tersedia, skor bernilai null dan statusnya `Tidak tersedia`.
- Pemilih periode tingkat atas terpisah dari tiga tab analisis (Overview, Unit Eselon II, dan Daftar Pegawai). Triwulan terbaru dipilih secara default; dashboard, data, filter, dan ekspor mengikuti periode terpilih.
- Setiap periode disimpan sebagai dataset terpisah. Unggah ulang triwulan yang sama hanya mengganti triwulan tersebut; periode lain tetap tersedia. Identitas record adalah `(dataset_id, nip)`, dan setiap periode unik di `performance_kinerja_datasets`.
- Super Admin dapat menghapus periode dari pemilih periode setelah konfirmasi. Penghapusan secara atomik menghapus dataset, baris pegawai, dan log edit koreksi terkait; periode terpilih beralih ke dataset tersisa yang terbaru. Pergantian periode, ekspor workbook, dan penyimpanan koreksi manual menampilkan spinner selama request berlangsung.
- Perbandingan Unit Eselon II hanya menggunakan triwulan kalender yang tepat sebelumnya, termasuk pergantian tahun Q4 ke Q1. Jika periode tersebut tidak tersedia, perbandingan tidak ditampilkan. Detail dibuka dari baris unit atau tombol perbandingan seluruh dataset dan mencakup nilai saat ini/sebelumnya, delta, perubahan persentase jika relevan, serta distribusi status NKP Perhitungan dan NKP Akhir. Perubahan persentase ditampilkan tebal, merah untuk nilai negatif, dan hijau untuk nilai positif. Ikon cetak membuka tampilan cetak khusus laporan yang dapat disimpan sebagai PDF.
- Urutan awal unit mengikuti `unit_kerja_id` dari kecil ke besar; ID yang tidak tersedia ditempatkan di bawah. Header metrik numerik dapat mengurutkan naik/turun, diterapkan terpisah pada tingkat Eselon II, III, dan IV; nilai numerik kosong tetap di bawah.
- Tabel unit dapat dibuka bertingkat dari Unit Eselon II ke III dan IV; perbandingan tersedia pada setiap tingkat. Pencarian mencocokkan nama di semua tingkat hierarki, mempertahankan jalur induk, dan membuka baris leluhur secara otomatis. Lite View menampilkan Unit, Pegawai, Rata-rata NPK, Koreksi (+/−), Pemberian Koreksi (%), Rata-rata NKP Akhir, NKP Akhir Sangat Istimewa, dan Bandingkan. Pemberian Koreksi (%) dihitung dari jumlah pegawai dengan koreksi bukan nol dibagi jumlah pegawai unit. Metrik numerik dapat diurutkan; lebar kolom menyesuaikan ruang yang tersedia, dapat diubah dengan pointer atau keyboard, dan disimpan di local storage browser. Aksi unit dan pegawai memakai toolbar ikon ringkas dengan tooltip.
- Unggah kinerja menyimpan snapshot nama pegawai, Eselon, unit, dan `unit_kerja_id` dari referensi terpilih (`fetch_pbnopen` sebagai default atau `dt_employee_q2_2026` untuk Q2-2026). Untuk `fetch_pbnopen`, label Unit Kerja dipetakan melalui `ref_unit_kerja`; tabel historis menyimpan ID secara langsung. Eselon ID historis dipetakan melalui `ref_eselon`. `Unit Eselon IV` tersedia sebagai filter dropdown di Daftar Pegawai dan disertakan dalam ekspor. Migrasi startup menambahkan kolom snapshot yang belum ada; record lama tanpa ID unit berada di bagian bawah urutan default.
- Nilai CSV tetap menjadi sumber utama sampai Super Admin secara eksplisit menyinkronkan koreksi. Admin memilih dataset tujuan serta tahun/TW sumber EPRIDE secara terpisah; periode sumber yang tersedia mencakup form terkirim (`status='kirim'`) dengan setidaknya satu `idUnit` tepat 13 digit. Nilai koreksi dibaca dari `dt_nkp_detil.nip`/`nilai_koreksi`, dengan join ke `dt_nkp_form` melalui `nkp_form_id = id`. Koreksi NULL menjadi nol; nilai di luar -20 sampai 20 membatalkan seluruh sinkronisasi. NIP duplikat dengan satu nilai nonzero berbeda memakai nilai tersebut (termasuk pasangan nol/nonzero). Nilai nonzero berbeda ditampilkan beserta metadata form dan memerlukan satu pilihan per NIP untuk sinkronisasi tersebut; saat sinkronisasi, sumber dibaca ulang dan pilihan yang tidak lagi cocok ditolak. NIP dataset yang tidak ditemukan di sumber yang lolos filter diatur ke nol; sumber tanpa baris yang lolos ditolak tanpa mengubah dataset. Sinkronisasi yang berhasil menghitung ulang NKP Akhir dari `basis penyesuaian = NKP Awal - abs(Nilai Hukuman Disiplin) - abs(Nilai Dampak Pelanggaran Disiplin) + Nilai Koreksi`. Jika basis penyesuaian lebih besar dari NKO, NKP Akhir adalah `70% × basis penyesuaian + 30% × NKO`; jika tidak, `90% × basis penyesuaian + 10% × NKO`. Nilai Dampak Perilaku tidak disertakan dan NKP Awal dari sumber tetap tidak berubah.
- Admin dan Super Admin dapat mengedit `Nilai Koreksi` dari sel Daftar Pegawai; nilai manual harus berada antara -5 dan 5, termasuk kedua batas. Setiap edit menyimpan nilai lama/baru, periode, NIP, editor, dan waktu, lalu menghitung ulang NKP Akhir dengan formula yang sama. **Koreksi Edit Log** dapat membatalkan edit terpilih: nilai sebelumnya dipulihkan dan edit tersebut beserta edit berikutnya untuk NIP dan periode yang sama dihapus. Unggah penuh atau sinkronisasi EPRIDE yang berhasil menghapus seluruh log lintas periode dalam transaksi yang sama; operasi gagal mempertahankan log.
- Admin dan Super Admin dapat mengubah koreksi secara batch dari template `.xlsx` dengan tepat kolom `nip` dan `nilai_koreksi`. NIP harus berupa teks (awalan apostrof/backtick dinormalisasi); rentang koreksi inklusif -5 sampai 5. Server memvalidasi seluruh file dan menolak NIP duplikat/tidak dikenal, nilai tidak valid, serta file di atas 5.000 baris/5 MB, lalu mengubah record dan membuat log per pegawai secara atomik. Proses berjalan sinkron dalam satu request, bukan background job; beberapa ratus baris diproses dalam satu transaksi database yang singkat.
- Hasil query pegawai disimpan di IndexedDB per pengguna dan langsung dipulihkan saat halaman dimuat ulang sambil memeriksa server. Tab, periode, filter, pencarian, pengurutan, halaman, dan Lite View disimpan di local storage browser. Log koreksi tersimpan di cache akan diverifikasi ulang ke server sebelum Undo diaktifkan.
- Lebar kolom Daftar Pegawai dapat diubah dengan menarik tepi header atau memfokuskan tepi dan memakai tombol panah kiri/kanan. Lebar disimpan per pengguna di local storage browser, dapat diatur ulang ke nilai awal, dan otomatis disesuaikan dengan lebar tabel saat Lite View diaktifkan.
- Lite View Daftar Pegawai hanya menampilkan Nama, Unit Eselon II, Eselon, NKP Awal, Nilai Koreksi, NKO, Nilai Perhitungan, Status NKP perhitungan, NKP Akhir, dan Status; ekspor tetap menyertakan seluruh kolom.
- Grafik status Overview menampilkan jumlah dan persentase dari kedua triwulan; perbandingan status memakai perubahan poin persentase proporsi tiap status, bukan perubahan jumlah mentah. Filter pegawai memakai nilai yang tersedia di dataset terpilih, dengan rentang numerik untuk metrik terkait. Kontrol unggah dan sinkronisasi EPRIDE Super Admin berada di balik tombol/dialog pengelolaan data yang ringkas. Atur `EPRIDE_DB_HOST`, `EPRIDE_DB_PORT`, `EPRIDE_DB_USER`, `EPRIDE_DB_PASSWORD`, dan `EPRIDE_DB_NAME` di lingkungan backend; jangan simpan kredensial dalam file sumber.
- Pilihan dropdown Overview diperbarui berdasarkan record yang cocok dengan filter unit/Eselon aktif lainnya. Tab Overview menyediakan toggle `Compare` yang menampilkan perbandingan triwulan kalender sebelumnya langsung di kartu dan grafik yang ada, beserta delta dan perubahan persentase. Filter Unit Eselon II, III, IV, dan Eselon berlaku untuk kedua triwulan; jika triwulan sebelumnya tidak tersedia, tampilan periode aktif tetap muncul dengan pemberitahuan.
- Pilihan dropdown Daftar Pegawai diperbarui berdasarkan record yang cocok dengan filter kolom lain, rentang numerik, dan pencarian nama/NIP; pilihan dropdown itu sendiri dikecualikan saat menghitung alternatifnya.
- Perhitungan dashboard dan metadata filter disimpan dalam cache per dataset terpilih hingga lima menit. Unggah dan sinkronisasi EPRIDE yang berhasil membatalkan cache agar permintaan berikutnya memakai data terbaru.
- `init_history_db()` memutakhirkan skema dataset aktif tunggal sebelumnya tanpa menghilangkan datanya dari periode yang tercatat dan membuat tabel log edit koreksi saat startup. Cadangkan database MySQL/MariaDB bersama sebelum startup pertama setelah perubahan skema diterapkan. Launcher pengembangan juga memakai database yang dikonfigurasi, sehingga unggahan dan migrasi startup tidak terisolasi dari aplikasi LAN.
- Tes migrasi skema lama memakai SQLite; migrasi belum dijalankan pada database MySQL/MariaDB aktif. Uji pada salinan database dan simpan cadangan sebelum menerapkannya pada instalasi bersama.
- `backend/sql/006_create_performance_kinerja.sql` menjelaskan skema instalasi baru. Instalasi lama dimutakhirkan melalui migrasi startup; `CREATE TABLE IF NOT EXISTS` saja tidak memutakhirkan tabel yang sudah ada.
- Pengujian backend terfokus: dari `backend/`, jalankan `python -m unittest discover -s tests -p 'test_performance_kinerja.py'`. Pemeriksaan frontend: dari `frontend/`, jalankan `npm run build` dan `npm run lint`.

## Lookup Pegawai Plt./Plh.

- Record monitoring disimpan di `plt_plh_monitoring_records`; skema instalasi baru tersedia di `backend/sql/002_create_plt_plh_monitoring.sql`.
- `GET /plt-plh/employees?q=...` hanya untuk Admin/Super Admin dan mencari nama atau NIP di tabel `pbncleaner.fetch_pbnopen` yang sudah ada. Query memerlukan minimal dua karakter dan mengembalikan maksimal 20 opsi.
- Saat pegawai dipilih, nama dan jabatan definitif berformat diisikan otomatis serta NIP disimpan sebagai snapshot pada record monitoring. Kolom monitoring lainnya tetap diisi manual.
- `format_job_with_unit` di `app/utils/employee_formatting.py` juga digunakan oleh pembuatan dokumen Pelantikan. Unit Eselon II yang telah diformalkan hanya ditambahkan jika Eselon diketahui dan bukan II.
- `init_history_db()` menambahkan kolom nullable `pejabat_pengganti_nip` pada tabel monitoring lama. Jangan membuat tabel pegawai kedua atau migrasi skema lookup terpisah.

## Alur Agenda Pelantikan

- `/undangan-pelantikan` adalah alur semua sheet terstandar (cabang UI satu sheet lama telah dihapus dan digantikan oleh pemilih 4 strategi); `/undangan-pelantikan/:agendaId` membuka kembali agenda yang tersimpan. URL lama `/undangan-pelantikan-experimental` diarahkan ke `/undangan-pelantikan`. Impor mendukung gabung semua sheet (`all_sheets`), gabung sheet terpilih (`selected_sheets`), pisahkan sheet (`isolated_sheets`), atau proses satu sheet (`single_sheet`) melalui `uploadPelantikanExcelWithStrategy`. Setiap API agenda memerlukan pengguna yang sudah masuk dan memeriksa kepemilikan agenda.
- Implementasi frontend berada di `frontend/src/features/pelantikan/` (thin route shell di `frontend/src/pages/PelantikanAgendaPage.tsx`) dan memanggil `frontend/src/services/api/pelantikan.ts` (diekspor ulang oleh `services/api/index.ts` dan `services/api.ts`).
- Agenda dan snapshot peserta disimpan di `pelantikan_agendas` dan `pelantikan_agenda_people`. Gunakan `backend/sql/005_create_pelantikan_agendas.sql` untuk instalasi baru; startup menambahkan kolom mode alur, strategi impor, dan provenance yang belum ada pada instalasi lama.
- Pilihan level jabatan adalah Administrator dan Tinggi Pratama. Pilihan dresscode adalah Wastra Nusantara, PSL Lengkap, atau nilai khusus dari pengguna. Hitung mundur kartu menggunakan tanggal Jakarta dan menampilkan Berakhir untuk tanggal lampau.
- Unggah roster menerima `.xlsx` dan `.xls` hingga 50 MB. Impor melewati sheet kosong/non-roster dengan pemberitahuan, menyimpan nama sheet/baris sumber, dan menyelesaikan duplikat NIP menurut urutan tab/baris workbook; kemunculan pertama dapat dipilih.
- Impor gabungan menyatukan Unit Eselon II yang sama dari sheet berbeda tetapi tetap memisahkan moda Daring/Luring; tombol alih moda sekali klik mempercepat pergantian. Pegawai yang dipetakan ke DKI Jakarta melalui `ref_unit_kerja.prov` secara default mendapat Luring; pegawai lain mendapat Daring. Mode terpisah juga menjaga sheet sumber sebagai grup pratinjau/dokumen tersendiri. Roster dokumen memakai `Jabatan` saat ini dari database; usulan jabatan baru di workbook hanya menjadi referensi pratinjau dan tidak disalin.
- Kemunculan NIP duplikat tetap terlihat dan dapat dipilih secara individual, tetapi kemunculan kedua tidak dapat disimpan/dibuatkan dokumen; Pilih Semua hanya memilih maksimal satu baris per NIP. Backend menerapkan aturan unik yang sama.
- Roster mendukung Lite View berisi Pilih, No, Nama/NIP, Jabatan Saat ini/Grade, Usul Jabatan Baru/Grade, Kota, Pencocokan, dan Pelantikan, serta lebar kolom yang dapat diatur dan tersimpan di browser. Kartu pratinjau menampilkan kota hasil pencocokan dan dapat difilter berdasarkan status pencocokan atau moda. Dokumen dapat dipilih berdasarkan unit dan moda (serta sheet sumber untuk impor terpisah). Satu dokumen terpilih diunduh sebagai DOCX; beberapa dokumen terpilih diunduh bersama sebagai ZIP. Backend memvalidasi kelengkapan setiap grup dokumen.
- Pratinjau juga dapat membuat satu DOCX lampiran ND Pengantar dari peserta terpilih. Baris diurutkan Luring sebelum Daring, lalu berdasarkan ID unit; template berada di `backend/templates/undangan_pelantikan/template_lampiran_pengantar.docx`.
- Monitoring Pelantikan menyediakan ekspor Excel dengan empat kolom dan jumlah per unit.
- Workbook sumber dan dokumen yang dihasilkan tidak disimpan. Agenda dan snapshot peserta tetap tersimpan agar pemilik dapat melanjutkan proses; unggahan ulang mengganti snapshot peserta pada agenda tersebut.
- Jaga konsistensi penulisan penerima serta aturan jabatan pada `pelantikan_agenda/common.py` dan `employee_formatting.py`.

## Arsitektur Frontend untuk Pengembang Pemula

- Aplikasi menggunakan **React Router v7** dengan setiap halaman sebagai komponen rute terpisah di `src/pages/`.
- Pratinjau tabel di `AnalyticsPage` menggunakan `@tanstack/react-table`. Hal penting:
  - `pageIndex` dan `pageSize` harus dicatat dalam state komponen dan disinkronkan dengan tabel melalui `onPaginationChange` agar nilainya tidak ter-reset.
  - Pratinjau tabel hanya memuat N baris pertama (server menggunakan `PREVIEW_LIMIT` = 500) agar antarmuka tetap responsif.
- **Navigasi:** Gunakan hook `useNavigate()` dari React Router untuk berpindah rute. Contoh:
  ```tsx
  const navigate = useNavigate();
  navigate('/pbn-analytics');
  ```
- **State, Modul Fitur, dan API (lihat `docs/CLAUDE.md`):**
  - Jaga `src/pages/*` sebagai thin route shell (hanya membaca parameter rute dan memasang komponen workspace fitur).
  - Tempatkan komponen domain (maksimal **250 baris** per file `.tsx`), custom hook (`hooks/`), helper murni (`utils/`), dan tes Vitest + React Testing Library (`__tests__/`) di dalam `src/features/<domain>/`.
  - Tambahkan fungsi API baru pada modul domain di `src/services/api/<domain>.ts` yang berbagi `src/services/api/client.ts` (**jangan** menambah endpoint baru ke monolit lama `src/services/api.ts`). `useDataset.ts` khusus untuk state pembersihan PBN Analytics.

## Tips Pengujian dan Debugging

- Reproduksi permintaan API secara lokal menggunakan curl/Postman atau UI. Endpoint utama:
  - `POST /upload` — unggah file (form multipart `file`).
  - `POST /clean/apply-auto-clean` — body: `{"dataset_id": "...", "mode": "Sitasi Es.IV", "sheet_name": "Sheet1"}`.
  - `GET /dataset/{dataset_id}` — mengambil pratinjau.
  - `GET /health` — health check.
- Jika perubahan pada layanan backend menyebabkan error, FastAPI akan mengembalikan status 422/500 beserta pesan `detail`. Frontend menampilkan pesan tersebut sebagai banner error.

## Catatan Persistensi dan Produksi

- Saat ini `DatasetStore` berjalan di memori; data akan hilang ketika server dimulai ulang. Untuk produksi, ganti `DatasetStore` dengan penyimpanan persisten (S3, database, atau disk lokal).

## Lokasi Perubahan untuk Tugas Umum

- **Menambahkan modul/fitur baru:**
  1. Buat folder fitur di `frontend/src/features/<domain>/` (`components/`, `hooks/`, `utils/`, `__tests__/`, `index.ts`) dengan batas maksimal 250 baris per file `.tsx`.
  2. Buat thin route shell di `frontend/src/pages/YourFeaturePage.tsx` dan daftarkan rutenya di `frontend/src/App.tsx` di dalam `<Routes>`.
  3. Hubungkan halaman melalui `frontend/src/features/landing/landingData.ts` menggunakan `useNavigate()`.
  4. Buat endpoint backend di `backend/app/api/` dan logika bisnis di `backend/app/services/` bila diperlukan.
  5. Tambahkan fungsi API di modul domain `frontend/src/services/api/<domain>.ts` (ekspor ulang di `services/api/index.ts`).
  6. Sertakan pengujian Vitest + React Testing Library di `frontend/src/features/<domain>/__tests__/` dan pengujian backend `pytest` di `backend/tests/`.

- **Menambah/mengubah aturan auto-clean:**
  - Untuk aturan sederhana: tambahkan file teks di `backend/Cleaning Logic/` dan petakan di `backend/app/services/dataset_service.py`.
  - Untuk logika kompleks: buat modul di `backend/app/cleaners/` (ikuti pola `pbn.py`), daftarkan di `backend/app/cleaners/__init__.py`, lalu petakan di `backend/app/services/dataset_service.py`.

- **Mengubah perilaku API:**
  - Handler: `backend/app/api/cleaning.py` (logika endpoint).
  - Logika bisnis: `backend/app/services/dataset_service.py` (operasi DataFrame dan routing mode).

- **Mengubah routing atau navigasi:**
  - Rute: `frontend/src/App.tsx`.
  - Landing/beranda: `frontend/src/pages/LandingPage.tsx` (ubah kartu fitur atau tambahkan tautan).
  - Navigasi dalam halaman: gunakan hook `useNavigate()`.

- **Mengubah tampilan tabel/pagination:**
  - `frontend/src/features/cleaning/DataTable.tsx` (mengatur tabel TanStack Table, pagination, filter, dan pengurutan).

## Perintah Cepat

- Server backend (dengan deteksi port otomatis):
```
cd backend
python -m venv .venv
\.venv\Scripts\activate    # Windows
pip install -r requirements.txt
python run_server.py       # Auto-finds free port starting from 8000
```
- Server frontend pengembangan (dengan HMR dan auto-reload):
```
cd frontend
npm install
npm run dev                # Opens at http://localhost:5173
```
- Deployment jaringan (mendeteksi host LAN aktif dan membaca port dari config.json):
```
run-app-testing.bat        # Local dev (backend with --reload)
run-app.bat                # Deployment jaringan (deteksi host otomatis; config.json tetap bisa dioverride)
```
- Pemeriksaan build:
```
cd frontend
npm run build              # TypeScript check + Vite build to dist/
```
- Pengujian backend keamanan MPK yang terfokus:
```
cd backend
.venv\Scripts\python.exe -m pytest tests/test_mpk_documents.py tests/test_chat_service.py tests/test_auth_migration.py tests/test_main.py -q
```
- Pemeriksaan CI frontend (typecheck, lint, tes, dan build):
```
cd frontend
npx tsc --noEmit
npm run lint
npm run test
npm run build
```

## Jika Mengalami Kendala

- Periksa log `backend` untuk stack trace FastAPI (error muncul di terminal tempat `python run_server.py` dijalankan).
- Gunakan network devtools browser untuk melihat request dan response yang tepat (DevTools > Network).
- Periksa state dan props komponen menggunakan React DevTools (pasang ekstensi React DevTools).
- Cari informasi tentang:
  - Rute aktif (lihat `frontend/src/App.tsx`).
  - Mode auto-clean yang tersedia di dropdown (lihat `frontend/src/pages/AnalyticsPage.tsx`).
  - Detail endpoint API (lihat handler di `backend/app/api/` dan fungsi pembungkus di `frontend/src/services/api.ts`).

---

## Cakupan Saat Ini dan Milestone Berikutnya

- **Web 1.6.0:** Mengimplementasikan Bahan Pendukung MPK sebagai pustaka tautan eksternal ber-versi dengan perlindungan password Argon2 dan tautan terenkripsi, termasuk mutasi terlindungi serta refresh Last Updates per baris.
- **Web 1.4.1:** Menambahkan akses View/Edit per menu yang dapat dikonfigurasi, penegakan pada route/API, dan editor kebijakan khusus God User; lihat [catatan pembaruan 1.4.1](./Update%20Notes/Update%20Notes%201.4.1%20Web.md) untuk semua perubahan.
- **Web 1.4.2 (direncanakan):** Berfokus pada refactoring dan peningkatan performa yang terukur. Layanan Kinerja mulai dimodularisasi; peningkatan runtime hanya akan diklaim setelah profiling dan perbandingan dengan baseline. Lihat [rencana catatan 1.4.2](./Update%20Notes/Update%20Notes%201.4.2%20Web.md).
- **Web 1.4.0:** Mencakup seluruh fitur web 1.3.0, alur Generate ND terkini beserta peningkatannya, riwayat/perbandingan/cache multi-triwulan Analisis Kinerja, dan kontrol dashboard terkait yang dijelaskan di atas.
- **Batas persistensi data:** Dataset pembersihan yang diunggah tetap berada dalam memori dan hilang saat backend dimulai ulang; periode kinerja, agenda, record monitoring, versi dokumen MPK, akun, dan feedback memakai database MySQL/MariaDB yang dikonfigurasi.
- **Bahan Pendukung MPK:** Web 1.6.0 menyimpan nama dokumen, deskripsi, cluster, tautan eksternal, mode High Security Encryption opsional, password dokumen yang di-hash Argon2, tautan dokumen terenkripsi, tanggal Last Updates manual, nomor versi, status, metadata pembuat/editor, dan baris v1/v2/v3. Operasi edit, pembuatan versi, refresh, hapus, arsip, pulihkan, dan hapus permanen pada dokumen terlindungi memerlukan password saat ini dan ditegakkan oleh backend.
- **Simulasi Mutasi SDM:** Terintegrasi penuh pada tab **Insight Hub → Standardisasi Unit** dengan persistensi database (`abk_mutation_simulations`), staging manual/Excel, dan peta Before/After; menu placeholder terpisah telah dihapus.
- **Desktop:** Menu navigasi utamanya hanya PBN Analytics dan Insight Hub; tidak ada login desktop, workspace Admin, atau menu placeholder web.

Jika diperlukan, pengujian unit untuk `dataset_service._load_auto_clean_rules` dapat ditambahkan untuk memastikan perilaku parser, begitu pula panduan kontribusi yang mencakup alur kerja Git tim.
