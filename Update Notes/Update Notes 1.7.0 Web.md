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
