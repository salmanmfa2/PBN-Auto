# Update Notes 2.x

Consolidated release notes for 2.x Web releases.

---

<!-- Source: Update Notes 2.0 Web.md -->

# Update Notes: Web 2.0

> Catatan ini mencakup pembaruan utama **2.0** setelah **1.7.3** untuk modul **Insight Hub**, pengendalian akses **Download Data**, klasifikasi **Zona Unit**, tab baru **Estimasi Biaya Mutasi**, serta penghapusan menu placeholder **Simulasi Mutasi**. Dokumen **1.7.1** tidak diubah.

## 1. Penghapusan Menu Placeholder `Simulasi Mutasi`

- Menu placeholder terpisah **Simulasi Mutasi** telah dihapus dari daftar menu utama karena seluruh fitur **Simulasi Mutasi SDM** (skenario bersama berbasis database, staging manual, upload Excel, ringkasan dampak, dan peta sebelum-sesudah) kini terintegrasi penuh di dalam **Insight Hub → Standardisasi Unit**.

## 2. Pembatasan Akses `Download Data` (Insight Hub)

- **Frontend (`InsightHubPage.tsx`)**: Tab dan panel **Download Data** kini hanya ditampilkan untuk pengguna dengan level akses **2, 3, dan 4**, serta disembunyikan untuk akun **Guest**, **Level 1**, dan **Visitor (Level 5)**. Ekspor gambar peta **Download PNG** pada tab Standardisasi Unit tetap tersedia.
- **Backend (`insights_beta.py`)**: Endpoint `POST /insights/pbn/database/download/columns` dan `POST /insights/pbn/database/download` kini dilindungi guard `_require_download_data_access` yang mengembalikan `403 Forbidden` bagi Guest, Level 1, dan Visitor.

## 3. Klasifikasi `Zona Unit` pada `Standardisasi Unit`

- **Skema & Migrasi Database**:
  - Menambahkan kolom `zona VARCHAR(32) NULL` pada tabel `ref_abk_unit` ([010_add_unit_zona.sql](file:///d:/Laboratorium/Project%20PBNCleaner/backend/sql/010_add_unit_zona.sql)) beserta migrasi otomatis di `init_history_db()`.
  - Nilai yang diizinkan: `Perintis` (Merah `#ef4444`), `Berkembang` (Kuning `#eab308`), `Mapan` (Hijau `#10b981`), `Strategis` (Biru `#3b82f6`), dan kosong/`Belum Diatur` (Abu-abu `#64748b`).
- **Toggle Skema Ketiga (`Zona Unit`)**:
  - Toggle pada **Standardisasi Unit** kini memiliki 3 pilihan: **Ideal (75–125%)**, **Tepat Standar (100%)**, dan **Zona Unit**.
  - Saat mode **Zona Unit** aktif, poligon 38 provinsi tampil netral, pin peta dan badge tabel diwarnai sesuai Zona, dan 5 kartu ringkasan interaktif (**Perintis**, **Berkembang**, **Mapan**, **Strategis**, **Belum Diatur**) dapat diklik untuk menyaring unit kerja.
  - Ekspor **Download PNG** (`abkMapExport.ts`) otomatis menyesuaikan judul, metadata filter, 5 kartu Zona, dan nama file (`peta-zona-*.png`) saat mode **Zona Unit** aktif.
- **Pengelolaan & Ekspor**:
  - **Kelola Standar Unit** (`UnitStandardsTab.tsx`) dilengkapi kolom dropdown **Zona** yang dapat diedit, filter **Zona**, serta dukungan kolom `Zona` pada unduh template dan impor Excel/CSV.
  - **Download Data** (`pbn_download_service.py`) menyertakan kolom opsional `ref_abk:zona` (`Ref Lokasi · Zona Unit`).

## 4. Filter `Zona Unit` (Global Sidebar & `Standardisasi Unit`)

- **Sidebar Global (`Filter Parameter`)**: Menambahkan filter checkbox **Zona Unit** (`Perintis`, `Berkembang`, `Mapan`, `Strategis`, `Belum Diatur`) beserta chip filter aktif di `InsightHubPage.tsx` dan `useInsightHub.ts` yang menyaring data **Overview**, **Proyeksi Pensiun**, **Standardisasi Unit**, dan **Download Data**.
- **Toolbar Peta (`Standardisasi Unit`)**: Menambahkan dropdown **Zona** di samping filter **Tipe** yang berfungsi di ketiga mode (**Ideal**, **Tepat Standar**, dan **Zona Unit**) dan tersinkronisasi dengan kartu ringkasan Zona.

## 5. `Estimasi Biaya Mutasi` (Tab ke-5 Insight Hub)

- **Workspace Terpisah dari `Standardisasi Unit`**:
  - Menambahkan tab **`Estimasi Biaya Mutasi`** pada `InsightHubPage.tsx` (`FlightEstimateTab.tsx`) dengan tata letak penuh (sidebar filter demografi disembunyikan saat tab aktif).
- **Resolusi Bandara & Moda Perjalanan Otomatis (`airport_resolver.py`)**:
  - Memetakan **12 unit Kantor Pusat/BLU DKI Jakarta** dan **217 unit vertikal** (`ref_abk_unit`) berbasis koordinat `latitude`/`longitude` ke referensi bandara komersial Indonesia ([indonesia_airports.json](file:///d:/Laboratorium/Project%20PBNCleaner/backend/data-source/indonesia_airports.json) / tabel `ref_airports`), memprioritaskan bandara hub `large` dalam radius 45 km (misalnya Jabodetabek → `CGK`) serta pengecualian kepulauan/lintas provinsi (Masohi → `AMQ`, Kutacane → `KNO`, Tanjung Selor/Nunukan → `TRK`, dll.).
  - Memilih moda otomatis: **Darat/Mobil** (bandara sama atau satu pulau `< 200 km` non-Papua), **Kereta Api Jawa** (`Jawa ↔ Jawa`, dengan tombol **Bandingkan dengan Pesawat** untuk rute `≥ 450 km`), atau **Pesawat** (feeder darat asal + penerbangan + feeder darat tujuan).
- **Mesin Tarif Cache-First, Peringatan > 7 Hari & Formula Darat Kustom (`pricing_engine.py`)**:
  - Integrasi **SerpApi Google Flights** (`type=2` satu arah, IDR, kuota gratis 250/bulan dilacak pada `flight_api_monthly_usage`) yang dikombinasikan dengan **cache MySQL (`flight_price_cache`)**. Tarif tersimpan **tidak pernah kedaluwarsa otomatis** untuk mencegah pemakaian kuota tanpa izin—perhitungan 2 Arah (`2×`) maupun `1–6` pax dihitung langsung di sisi klien dengan **0 kuota**, serta dilengkapi fallback berbasis jarak dan tautan langsung **Google Maps** & **Google Flights**.
  - Menambahkan penanda & tombol peringatan **`Perbarui Harga`** saat cache berumur **`> 7 hari`**, sub-tab **`Cache Tarif Tersimpan`** (`GET/POST refresh/DELETE /cache`), serta sub-tab **`Riwayat Sesi`** (`flight_estimate_history` + `localStorage`) dengan tombol **`Pulihkan`** instan tanpa memakai kuota API.
  - Menambahkan panel **`Formula Darat & Plafon SBM`** (`LandFormulaPanel.tsx`) agar pengguna dapat mengatur jarak dasar, tarif dasar, tarif/km, faktor kelok jalan, serta batas maksimum (**Plafon SBM**) untuk mobil dan kereta secara kustom dan tersimpan di browser.

## 6. Pengujian & Verifikasi

- **Backend**: Menambahkan pengujian pada `test_menu_access.py` (403 untuk Guest/Level 1/Visitor dan 200 untuk Level 2–3), `test_unit_standards.py` (validasi Zona, preserve/clear, template roundtrip, dan filter ABK map), `test_pbn_dashboard.py` (filter global `zona` dan kolom `ref_abk:zona`), serta `test_flight_estimate.py` (seeding 12 KP + 217 unit, formula mobil/kereta/SBM cap, override kepulauan, cache `> 7 hari` tanpa pemakaian kuota otomatis, dan riwayat sesi). Seluruh **306** test backend (`pytest`) lulus.
- **Frontend**: Menambahkan `InsightHubPage.test.tsx`, `UnitStandardsTab.test.tsx`, `FlightEstimateTab.test.tsx`, dan memperluas `AbkMapPanel.test.tsx`. Seluruh **48** test Vitest (15 file), `tsc --noEmit`, `oxlint`, dan `vite build` lulus tanpa error.

