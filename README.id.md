# PBN Cleaner

Aplikasi web full-stack untuk pembersihan dataset PBN dan analitik.

Nama aplikasi web pada tab browser adalah **MPK Workspace**; PBN Cleaner tetap menjadi nama proyek dan repositori.

## Catatan Rilis

Pembaruan web saat ini adalah **2.0**: [Catatan pembaruan 2.x](./Update%20Notes/Update%20Notes%202.x.md). Seluruh rilis Web dan Desktop 1.x sebelumnya (1.1.0–1.7.3) terdokumentasi di [Catatan pembaruan 1.x](./Update%20Notes/Update%20Notes%201.x.md). Status rilis desktop didokumentasikan terpisah; pembaruan ini tidak menyatakan adanya build desktop yang terkait.

Navigasi utama aplikasi desktop hanya berisi **PBN Analytics** dan **Insight Hub**, tanpa sistem login. Modul web mencakup akun, monitoring Plt./Plh., pelantikan, Analisis Kinerja, Penyusunan Kandidat, dokumen MPK, Summary PDF by Groq, serta Template Studio. Fitur **Simulasi Mutasi SDM** kini terintegrasi penuh di dalam **Insight Hub → Standardisasi Unit**, dan menu terpisah placeholder **Simulasi Mutasi** telah dihapus.

## Fitur

| Fitur | Status | Deskripsi |
|---|---|---|
| **PBN Analytics** | ✅ Aktif | Mengunggah, membersihkan, dan mengekspor dataset PBN dengan beberapa metode pembersihan |
| **Penghapusan Duplikat** | ✅ Aktif | Memilih kolom sebagai kunci unik serta menghapus duplikat dengan statistik hasil |
| **Pengelolaan Kolom** | ✅ Aktif | Menyembunyikan atau menghapus kolom serta mengganti nama kolom secara langsung dengan pratinjau tabel |
| **Ekspor** | ✅ Aktif | Mengunduh data dalam format `.csv` atau `.xlsx` |
| **Insight Hub** | ✅ Aktif | Analitik PBN Open + Edu + HB & database PBN Open dengan tab Overview, Proyeksi Pensiun, **Standardisasi Unit** (peta ABK & **Zona Unit** 38 provinsi + **Simulasi Mutasi SDM** terintegrasi), **Estimasi Biaya Mutasi** (estimator unit-ke-unit berbasis koordinat & bandara terdekat dengan peta rute interaktif, cache-first SerpApi + peringatan `>7 hari`, viewer cache & riwayat sesi, serta formula darat/SBM kustom), dan **Download Data** (Level 2+) |
| **Analisis Kinerja DJPb (web)** | ✅ Aktif | Riwayat beberapa triwulan, perbandingan Unit Eselon II dengan triwulan sebelumnya, filter dan ekspor per periode; Super Admin dan God User dapat mengunggah atau menyesuaikan data |
| **Manajemen Plt./Plh.** | ✅ Aktif | Memantau penugasan, menghitung masa kerja/status, menampilkan notifikasi, memilih pejabat pengganti dari PBN Open, dan mengekspor data |
| **Generate ND Undangan Pelantikan (web)** | ✅ Aktif | Alur utama semua sheet, Lite View dan lebar kolom tersimpan, toggle Daring/Luring, pilihan unduhan dokumen per Unit/moda, serta lampiran ND Pengantar |
| **Analisis Mutasi/Promosi (Eksperimental)** | ✅ Aktif | Workspace Administrator/Pengawas, unggah dataset persisten, pencocokan NIP, pengayaan kategori, dan Talent Finder |
| **Fragment Petikan (Eksperimental)** | ✅ Aktif | Membagi PDF teks menjadi fragmen bernama dan mengunduhnya sebagai ZIP |
| **Bahan Pendukung MPK** | ✅ Aktif | Pustaka tautan dokumen ber-versi, cluster tetap/kustom, arsip/pulihkan, refresh tanggal, dan enkripsi keamanan tinggi |
| **Penyusunan Kandidat** | ✅ Aktif | Workspace kandidat, pertimbangan tersimpan, pilihan pegawai, dan pembuatan profil PPTX |
| **Summary PDF by Groq** | ✅ Aktif | Ekstraksi teks PDF yang dapat dipilih dan ringkasan Markdown melalui Groq |
| **Akun dan peran web** | ✅ Aktif | Guest, User, Admin, Super Admin, serta God User Level 4 berbasis peran; sesi pengguna berlaku dua jam |
| **Workspace Admin** | ✅ Aktif | Pengelolaan akun oleh Super Admin; pemeliharaan tabel database hanya oleh God User |
| **Feedback pengguna (web)** | ✅ Aktif | Mengirim masukan untuk menu tertentu atau keseluruhan aplikasi; Admin dan Super Admin dapat melihat, menghapus satu masukan, atau menghapus semuanya |
| **Template Studio** | ✅ Aktif | Pengelolaan slot template DOCX/PPTX, inspeksi OOXML, unggah/aktivasi/rollback versi, pratinjau/unduh, dan reset ke bawaan |
| **Tampilan** | ✅ Aktif | Tema Default, Dark, dan Light; pilihan pengguna yang login tersimpan pada akunnya |
| **Toolbar Aplikasi** | ✅ Aktif | Jam WIB, posisi dapat digeser dan menempel ke tepi layar terdekat, utilitas dapat disembunyikan, diagnostik API, dan Snake |
| **Chat AI** | ✅ Aktif | Chat web untuk pengguna login dengan Markdown, tombol hapus percakapan, dan panduan kemampuan aplikasi ringkas; memakai Groq dari backend tanpa membaca ulang dokumentasi setiap permintaan |

## Teknologi

**Frontend:** React 19 · Vite · TypeScript · Tailwind CSS v3 · React Router v7 · TanStack Table · Axios · Vitest · React Testing Library · oxlint

**Backend:** Python 3.11+ · FastAPI · SQLAlchemy · Pydantic · Pandas · openpyxl · Groq Python SDK · pwdlib/Argon2 · cryptography/Fernet · Uvicorn

**Deployment:** Skrip batch Windows · PowerShell · Hosting lokal atau intranet

## Struktur Proyek

```
Project PBNCleaner/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── upload.py          # POST /upload
│   │   │   ├── cleaning.py        # POST /clean/*
│   │   │   ├── dataset.py         # GET /dataset/:id, GET /export/*
│   │   │   ├── auth.py            # Login, sesi, preferensi, dan akun/database admin
│   │   │   ├── menu_access.py     # Kebijakan View/Edit menu berbasis peran
│   │   │   ├── insights.py        # Dashboard PBN dari dataset unggahan
│   │   │   ├── insights_beta.py   # Insight Hub berbasis database
│   │   │   ├── unit_standards.py  # Standardisasi ABK & Zona Unit
│   │   │   ├── abk_mutation_simulations.py # Simulasi Mutasi SDM
│   │   │   ├── flight_estimate.py # Estimasi Biaya Mutasi & cache tarif penerbangan
│   │   │   ├── performance_kinerja.py # Analisis Kinerja DJPb
│   │   │   ├── pelantikan_agenda.py # Agenda Pelantikan dan pembuatan dokumen
│   │   │   ├── plt_plh.py         # Monitoring Plt./Plh. dan pencarian pejabat
│   │   │   ├── mutation_analysis.py # Analisis Mutasi/Promosi & Talent Finder
│   │   │   ├── candidate_preparation.py # Penyusunan Kandidat
│   │   │   ├── fragment_petikan.py # Pemotongan PDF & ekspor ZIP
│   │   │   ├── pdf_summary.py     # Ringkasan PDF dengan Groq
│   │   │   ├── mpk_documents.py   # Pustaka dokumen dan version control MPK
│   │   │   ├── templates.py       # Template Studio admin API
│   │   │   ├── chat.py            # Endpoint Groq chat terautentikasi
│   │   │   ├── feedback.py        # Feedback pengguna & inbox Admin
│   │   │   └── stored_datasets.py # Pengelolaan dataset tersimpan
│   │   ├── cleaners/
│   │   │   ├── pbn.py             # PBN Open mode
│   │   │   ├── pbn_edu.py         # PBN Open + Edu mode
│   │   │   ├── pbn_edu_hb.py      # PBN Open + Edu + HB mode
│   │   │   ├── sitasi_esiii.py    # Sitasi Es.III mode
│   │   │   └── sitasi_esiv.py     # Sitasi Es.IV mode
│   │   ├── services/
│   │   │   ├── kinerja/           # Modul Analisis Kinerja (dashboard, koreksi, laporan, ekspor)
│   │   │   ├── pelantikan_agenda/ # Modul Agenda Pelantikan (agendas, roster, documents, exports)
│   │   │   ├── template_studio/   # Registry, inspektor OOXML, penyimpanan, lifecycle & pratinjau
│   │   │   ├── flight_estimate/   # Resolver bandara, pricing cache-first & riwayat sesi
│   │   │   └── dataset_service.py # Logika DataFrame & routing mode pembersihan
│   │   ├── schemas/
│   │   │   └── dataset.py         # Skema Pydantic (plus skema per domain)
│   │   └── storage/
│   │       └── dataset_store.py   # Penyimpanan dalam memori
│   ├── sql/                       # Skrip DDL MySQL berurutan (001_ sampai 012_)
│   ├── main.py                    # FastAPI app entry
│   ├── run_server.py              # Uvicorn launcher with port detection
│   └── requirements.txt
│
├── frontend/
│   └── src/
│       ├── pages/                 # Route shell & halaman React Router
│       │   ├── LandingPage.tsx            # / (thin shell -> features/landing/)
│       │   ├── AnalyticsPage.tsx          # /pbn-analytics
│       │   ├── InsightHubPage.tsx         # /insights
│       │   ├── PerformanceAnalysisPage.tsx # /analisis-kinerja (thin shell -> features/performance/)
│       │   ├── PelantikanAgendaPage.tsx   # /undangan-pelantikan (thin shell -> features/pelantikan/)
│       │   ├── PltPlhManagementPage.tsx   # /manajemen-plt-plh
│       │   ├── MutationAnalysisPage.tsx   # /analisis-mutasi
│       │   ├── CandidatePreparationPage.tsx # /penyusunan-kandidat
│       │   ├── FragmentPetikanPage.tsx    # /fragment-petikan
│       │   ├── PdfSummaryPage.tsx         # /summary-pdf-groq
│       │   ├── MpkDocumentPage.tsx        # /bahan-pendukung-mpk
│       │   ├── AdminPage.tsx              # /admin
│       │   └── LoginPage.tsx              # /login
│       ├── components/
│       │   ├── AppToolbar.tsx      # Jam, tema, dan toolbar utilitas
│       │   ├── ChatWidget.tsx      # Groq chat pengguna login
│       │   ├── FeedbackWidget.tsx  # Formulir masukan bertag menu
│       │   ├── ErrorBanner.tsx
│       │   └── Spinner.tsx
│       ├── contexts/
│       │   ├── AuthContext.tsx     # Status sesi dan Guest
│       │   └── MenuAccessContext.tsx # Kebijakan View/Edit per menu
│       ├── features/              # Modul domain (komponen, hook, utilitas, dan tes Vitest)
│       │   ├── landing/           # Modul halaman utama & pengujian
│       │   ├── pelantikan/        # PelantikanWorkspace, 6 hook, 15 komponen, utilitas & 5 suite tes
│       │   ├── performance/       # Modul Analisis Kinerja, API & pengujian
│       │   ├── templates/         # TemplateStudioTab, komponen, hook & pengujian
│       │   ├── flight_estimate/   # FlightEstimateTab, peta rute, hook & pengujian
│       │   ├── insight/           # Kartu mobile & Simulasi Mutasi
│       │   ├── upload/            # UploadZone & StoredRuns
│       │   └── cleaning/          # DataTable, ColumnManager, DuplicateRemover
│       ├── hooks/
│       │   ├── useDataset.ts      # State & panggilan API pembersihan dataset
│       │   ├── useInsightHub.ts   # State & caching Insight Hub
│       │   └── useViewport.ts     # Deteksi viewport mobile/desktop
│       ├── services/
│       │   ├── api/               # Klien API per domain (client, download, pelantikan, templates, flightEstimate)
│       │   └── api.ts             # Monolit lama (dipisah bertahap ke services/api/)
│       ├── types/
│       │   └── index.ts           # TypeScript interfaces
│       ├── App.tsx                # React Router setup & route guards
│       └── main.tsx               # BrowserRouter wrapper
│
├── docs/                          # Guardrails arsitektur (CLAUDE.md, ARCHITECTURE.md) & rencana domain
├── config.json                    # Mode host jaringan dan konfigurasi port terpusat
├── resolve-network-config.ps1     # Mendeteksi host LAN aktif dan origin CORS
├── run-app-testing.bat            # Local dev launcher
├── run-app.bat                    # Network deployment launcher
├── setup-developer.bat            # Penyiapan pengembang Windows satu kali
├── deploy-windows.ps1             # Environment setup
└── serve-frontend.ps1             # Frontend server for production
```

## Mulai Cepat

### Prasyarat

- Python 3.11+ (penyiapan Windows memasang Python 3.12 jika diperlukan)
- Node.js 22.12+ (penyiapan Windows memasang rilis LTS saat ini jika diperlukan)
- XAMPP MySQL dan dump skema serta data referensi `pbncleaner` terbaru untuk pengembangan lokal

### Penyiapan pengembang Windows satu kali

Setelah meng-clone repositori, pasang XAMPP jika belum tersedia dan jalankan server MySQL-nya. Siapkan dump skema dan data referensi SQL `pbncleaner` terbaru yang berisi definisi tabel `fetch_pbnopen` dan `dt_employee`, tabel referensi pegawai yang sudah terisi, serta kolom `ref_unit_kerja.city` dan `ref_unit_kerja.prov`. Biarkan tabel sumber pegawai kosong; unggah `fetch_pbnopen` dan sinkronkan `dt_employee` dari halaman Admin. Berkas SQL di `backend/sql/` membuat tabel milik aplikasi, tetapi tidak berisi skema sumber dan data referensi tersebut.

Jalankan `setup-developer.bat` satu kali. Skrip memasang Python/Node.js bila diperlukan, menyiapkan dependensi backend dan frontend, membangun frontend, mengimpor dump setelah konfirmasi eksplisit, dan mengatur `backend/.env` yang diabaikan Git. Skrip memvalidasi skema tabel dan data referensi terisi tanpa mensyaratkan data pegawai. Setelah penyiapan berhasil, jalankan aplikasi dengan `run-app.bat`. Untuk mengunggah data pegawai, buat Super Admin lokal terlebih dahulu sesuai bagian [Akun dan peran](#akun-dan-peran); dump ini memang tidak berisi akun pengguna. Impor dump dapat mengganti data pada database lokal `pbncleaner`; jangan arahkan penyiapan ini ke database produksi.

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
python run_server.py              # Finds free port starting from 8000
```

Dokumentasi API tersedia di: http://localhost:8000/docs

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Aplikasi tersedia di `http://localhost:5173` dengan routing aktif.

### 3. Deployment Jaringan

Deployment jaringan secara bawaan mendeteksi host secara otomatis. Launcher mengutamakan alamat IPv4 Wi-Fi aktif, menggunakannya untuk URL aplikasi/API/CORS, dan memilih port backend kosong berikutnya bila diperlukan. Tidak perlu mengubah IP secara manual. Untuk memakai nama DNS stabil atau alamat reservasi manual, ganti nilai `"auto"` dengan hostname/alamat tersebut di `config.json`.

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

`resolve-network-config.ps1` mengutamakan adapter Wi-Fi aktif, lalu adapter fisik aktif dengan default route terbaik. Jika DHCP memberikan alamat berbeda, jalankan ulang launcher dan bagikan URL baru yang ditampilkan; config tidak perlu diedit. Jika alamat IPv4 yang dapat dipakai tidak ditemukan, isi `host` secara eksplisit. Launcher jaringan menambahkan origin frontend terpilih ke allowlist CORS backend saat startup. Untuk URL stabil, utamakan reservasi DHCP atau DNS internal daripada menetapkan IP statis yang belum dicadangkan.

Kemudian jalankan perintah berikut dari direktori utama proyek:

```bash
# One-click local dev
run-app-testing.bat

# One-click network deployment
run-app.bat
```

## Routing

Aplikasi menggunakan **React Router v7** untuk navigasi berbasis URL:

| Rute | Komponen | Deskripsi |
|---|---|---|
| `/` | LandingPage | Pemilih fitur dengan kartu untuk setiap modul |
| `/pbn-analytics` | AnalyticsPage | Pembersihan dataset PBN (aktif) |
| `/insights` | InsightHubPage | Dashboard analitik PBN Open dengan tab Overview, Proyeksi Pensiun, Standardisasi Unit, Estimasi Biaya Mutasi, dan Download Data |
| `/insights-beta` | Redirect | Pengalihan rute lama ke `/insights` |
| `/analisis-kinerja` | PerformanceAnalysisPage | Dashboard, perbandingan, data pegawai, koreksi, dan ekspor kinerja |
| `/analisis-mutasi` | MutationAnalysisPage | Analisis Mutasi/Promosi dan Talent Finder |
| `/fragment-petikan` | FragmentPetikanPage | Pemotongan PDF menjadi fragmen dan ZIP |
| `/manajemen-plt-plh` | PltPlhManagementPage | Tabel monitoring Plt./Plh., notifikasi, dan ekspor |
| `/undangan-pelantikan` | PelantikanAgendaPage | Alur semua sheet utama dan riwayat agenda |
| `/undangan-pelantikan/:agendaId` | PelantikanAgendaPage | Membuka kembali atau mengelola agenda pelantikan tersimpan |
| `/undangan-pelantikan-experimental` | Redirect | Rute lama diarahkan ke alur utama |
| `/penyusunan-kandidat` | CandidatePreparationPage | Workspace kandidat dan pembuatan profil PPTX |
| `/summary-pdf-groq` | PdfSummaryPage | Ringkasan PDF teks dengan Groq |
| `/bahan-pendukung-mpk` | MpkDocumentPage | Pustaka tautan dokumen MPK ber-versi |
| `/admin` | AdminPage | Workspace Admin; pengelolaan akun khusus Super Admin |
| `/login` | LoginPage | Masuk, mendaftar, atau melanjutkan sebagai Guest |

Pengguna dapat menandai rute atau membagikan URL secara langsung untuk membuka fitur tertentu.

Frontend membaca `VITE_API_URL` (nilai bawaan: `http://localhost:8000`).

Untuk mengubahnya, edit `frontend/.env` atau `frontend/.env.production`:

```env
VITE_API_URL=http://localhost:8000
```

## Referensi API

| Metode | Path | Deskripsi |
|---|---|---|
| `POST` | `/upload` | Mengunggah file CSV atau Excel |
| `POST` | `/clean/remove-columns` | Menghapus kolom yang tidak diperlukan |
| `POST` | `/clean/rename-columns` | Mengganti nama kolom |
| `POST` | `/clean/remove-duplicates` | Menghapus baris duplikat |
| `GET` | `/clean/history/{id}` | Mengambil riwayat pembersihan dataset |
| `GET` | `/clean/recommend-method/{dataset_id}?sheet_name=Sheet1` | Merekomendasikan metode pembersihan dengan membandingkan sheet unggahan terhadap template verifikasi |
| `GET` | `/dataset/{id}` | Mengambil pratinjau dataset saat ini |
| `GET` | `/export/csv/{id}` | Mengunduh data sebagai CSV |
| `GET` | `/export/excel/{id}` | Mengunduh data sebagai Excel |
| `GET` | `/plt-plh/records` | Menampilkan semua record monitoring Plt./Plh. |
| `GET` | `/plt-plh/employees?q=...` | Mencari pegawai PBN Open untuk pemilihan pejabat pengganti (Admin atau Super Admin) |
| `POST` | `/plt-plh/records` | Membuat record (memerlukan login Admin atau Super Admin) |
| `PUT` | `/plt-plh/records/{record_id}` | Mengubah record (memerlukan login Admin atau Super Admin) |
| `PATCH` | `/plt-plh/records/{record_id}/active` | Mengaktifkan atau menonaktifkan record (memerlukan login Admin atau Super Admin) |
| `DELETE` | `/plt-plh/records/{record_id}` | Menghapus record (memerlukan login Admin atau Super Admin) |
| `GET` | `/plt-plh/notifications` | Menampilkan record aktif yang mencapai ambang notifikasi enam bulan |
| `GET` | `/plt-plh/records/export` | Mengunduh seluruh record sebagai `.xlsx` |
| `POST` | `/auth/register` | Mendaftarkan akun User level 1 |
| `POST` | `/auth/login` | Masuk dan menerima bearer token |
| `GET` | `/auth/me` | Mengambil akun yang sedang masuk |
| `POST` | `/auth/logout` | Mencabut sesi saat ini |
| `GET` / `PUT` | `/auth/preferences/theme` | Membaca atau memperbarui tema akun yang sedang masuk |
| `GET` / `POST` / `PUT` / `DELETE` | `/admin/users` | Mengelola akun (khusus Super Admin) |
| `GET` | `/admin/database/tables` | Mencantumkan target tabel yang diizinkan (khusus God User) |
| `POST` | `/admin/database/{target_key}/preview` | Memvalidasi CSV dan menampilkan dampak tanpa perubahan (khusus God User) |
| `POST` | `/admin/database/{target_key}/apply` | Mengganti sumber atau memperbarui tabel referensi secara transaksional (khusus God User) |
| `POST` | `/admin/database/{target_key}/sync/preview` | Mempratinjau sinkronisasi tabel pegawai (khusus God User) |
| `POST` | `/admin/database/{target_key}/sync` | Menyinkronkan tabel pegawai dari sumber yang dipasangkan (khusus God User) |
| `POST` | `/chat` | Membuat jawaban chat Groq untuk pengguna yang sudah masuk |
| `POST` / `GET` / `DELETE` | `/feedback` | Mengirim feedback (pengguna login), atau melihat/menghapus semua feedback (Admin dan Super Admin) |
| `DELETE` | `/feedback/{feedback_id}` | Menghapus satu feedback (Admin dan Super Admin) |
| `GET` / `POST` | `/undangan-pelantikan/agendas` | Menampilkan agenda pengguna yang masuk atau membuat agenda |
| `GET` / `PUT` / `DELETE` | `/undangan-pelantikan/agendas/{agenda_id}` | Membaca, memperbarui, atau menghapus agenda milik pengguna |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/sheets` | Menampilkan nama sheet dari workbook Excel yang diunggah |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/upload` | Mengunggah roster Excel dan mencocokkan NIP dengan PBN Open |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/upload-sheets` | Mengimpor semua, sheet pilihan, sheet terpisah, atau satu sheet pada alur utama |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/upload-all-sheets` | Menggabungkan sheet roster valid, melaporkan sheet yang dilewati dan NIP duplikat, lalu mencocokkan NIP dengan PBN Open |
| `PUT` | `/undangan-pelantikan/agendas/{agenda_id}/people` | Menyimpan pilihan peserta dan moda |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/generate` | Membuat dokumen undangan berkelompok dalam ZIP |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/generate-selected` | Membuat dokumen unit/moda terpilih yang lengkap sebagai DOCX atau ZIP |
| `POST` | `/undangan-pelantikan/agendas/{agenda_id}/appendix` | Membuat DOCX lampiran ND Pengantar dari peserta terpilih |
| `GET` | `/mpk-documents` | Menampilkan dan memfilter record dokumen/versi MPK |
| `POST` | `/mpk-documents` | Membuat dokumen baru sebagai `v1` |
| `POST` | `/mpk-documents/versions` | Membuat versi berikutnya dari dokumen yang dipilih |
| `PUT` | `/mpk-documents/{document_id}` | Mengubah satu versi terpilih |
| `POST` | `/mpk-documents/{document_id}/open` | Memverifikasi password dan mengembalikan tautan terdekripsi sementara |
| `POST` | `/mpk-documents/{document_id}/refresh` | Mengubah Last Updates menjadi tanggal hari ini |
| `POST` | `/mpk-documents/{document_id}/archive` | Mengarsipkan dokumen beserta seluruh versinya |
| `POST` | `/mpk-documents/{document_id}/restore` | Memulihkan dokumen beserta seluruh versinya |
| `DELETE` | `/mpk-documents/{document_id}` | Menghapus satu versi lalu menata ulang nomor versi |
| `DELETE` | `/mpk-documents/{document_id}/permanent` | Menghapus permanen dokumen terarsip beserta seluruh versinya |

## Bahan Pendukung MPK

Bahan Pendukung MPK menyimpan tautan eksternal, bukan file dokumen yang diunggah. Dokumen baru dimulai sebagai `v1`; Version Control membuat baris `v2`, `v3`, dan seterusnya yang terhubung ke dokumen dasar yang sama.

- Pembuatan versi menyalin Nama, Deskripsi, Cluster, dan mode keamanan dari sumber.
- Pembuatan versi menerima tautan dan tanggal Last Updates manual yang baru.
- Edit hanya memperbarui versi terpilih.
- Hapus versi menghapus baris terpilih lalu menata ulang versi aktif.
- Menghapus `v1` mempromosikan versi aktif tertua menjadi record dasar.
- Arsip/Pulihkan berlaku untuk seluruh grup dokumen.
- Hapus permanen hanya tersedia setelah grup diarsipkan.
- Setiap baris memiliki tombol refresh untuk mengubah Last Updates menjadi tanggal hari ini.

Mode normal menyimpan tautan sebagai tautan biasa. Mode **High Security Encryption** menambah:

- field Password dan Konfirmasi Password yang harus sama;
- hash password Argon2 yang tidak dikembalikan atau ditampilkan sebagai teks;
- penyimpanan tautan dalam bentuk terenkripsi;
- dialog password sebelum tautan dikembalikan saat memilih **Buka**;
- verifikasi password untuk Edit, Version Control, Refresh, Hapus, Arsip, Pulihkan, dan Hapus Permanen.

Password tidak menjadi kunci enkripsi. Kunci tautan berasal dari rahasia server. Atur `MPK_DOCUMENT_ENCRYPTION_KEY` di `backend/.env` pada nilai rahasia yang panjang, stabil, dan dicadangkan terpisah. Jika key hilang atau berubah, tautan yang sudah terenkripsi tidak dapat didekripsi. Jika password dokumen terlupakan, password tidak dapat dipulihkan atau ditampilkan; Admin harus menghapus dan membuat ulang record.

### Akun dan peran

Aplikasi web mendukung Guest, User (level 1), Admin (level 2), Super Admin (level 3), dan God User (level 4). Pendaftaran publik langsung membuat akun level 1. Level 4 adalah peran umum, bukan batasan username; migrasi startup menaikkan akun `salmanmfa` ke level 4. Hanya administrator Level 4 yang dapat memberikan atau mengelola akun Level 4. Peran ini mencakup kemampuan Super Admin dan akses pemeliharaan tabel database. Super Admin level 3 yang membuka popup Database Management akan melihat `You have no authority to view this page.`; endpoint backend tetap memeriksa hak akses secara independen. Guest dan User dapat melihat data monitoring Plt./Plh.; Admin, Super Admin, dan God User dapat mengubahnya. Workspace Admin dapat diakses Admin ke atas, sedangkan pengelolaan akun tersedia untuk Super Admin dan God User. Fitur pembersihan dataset tetap tersedia untuk Guest dan User.

Toolbar menyediakan tema Default (tampilan gelap bawaan), Dark, dan Light. Pilihan terakhir pengguna yang sudah masuk disimpan di `user_preferences` dan mengikuti akunnya; pilihan Guest hanya disimpan di browser tersebut. Tombol Patch Notes, catatan yang belum diperbaiki, Snake, API Test, dan Admin dikelompokkan di balik tombol tampil/sembunyikan toolbar; tombol masuk/keluar tetap terlihat.

Super Admin pertama **tidak dibuat otomatis**. Setelah tabel akun dibuat, masukkan akun awal secara manual menggunakan contoh SQL berkomentar dalam `backend/sql/003_create_users_and_sessions.sql`. Akun `salmanmfa` akan dipromosikan ke Level 4 oleh migrasi startup; akun lain dapat diberi Level 4 melalui manajemen akun oleh administrator Level 4. Password akun disimpan sebagai hash Argon2 melalui `pwdlib`; jangan gunakan password nyata atau password yang dipakai ulang pada akun demo/internal.

Pembersihan Sitasi Es.III mengubah `Keterangan` menjadi proper case setelah enam karakter pertamanya dihapus. Pembersihan Sitasi Es.IV mengubah `Pertimbangan` menjadi proper case. Proper case menjadikan huruf pertama setiap kata sebagai huruf kapital; nilai yang kosong tetap kosong.

Untuk **PBN Open + Edu + HB**, Auto Clean menghapus karakter apostrof lurus dan backtick dari nilai sel teks, lalu mengubah nilai tanggal pada `TMT JF Keterampilan`, `TMT JF Keahlian`, `TMT JF Ahli Muda`, `TMT JF Ahli Madya`, `TMT Es4`, `TMT Es3`, `TMT Es2`, dan `TMT Jabatan` menjadi tanggal. Nilai tanggal berisi teks yang tidak dapat diuraikan tetap dipertahankan setelah dibersihkan dan ditampilkan dalam peringatan.

### Chat AI

Pengguna yang sudah masuk dapat membuka tombol chat kecil di pojok kanan bawah. Jawaban asisten dirender dengan Markdown dan tombol Clear menghapus percakapan sementara yang terlihat. Asisten diarahkan untuk tidak mengarang fitur aplikasi yang belum dikonfirmasi, tetapi jawaban tetap dapat keliru. Permintaan chat dikirim oleh backend ke Groq; API key Groq harus diatur melalui `GROQ_API_KEY` di `backend/.env`, dan `GROQ_MODEL` dapat digunakan untuk mengganti model bawaan `openai/gpt-oss-120b`. Jangan letakkan key di kode frontend atau variabel environment frontend. Pesan dan konteks percakapan yang dikirim akan diteruskan ke Groq untuk membuat jawaban; jangan masukkan password atau data pribadi sensitif.

### Rekomendasi metode pembersihan

Setelah unggahan, aplikasi membandingkan sheet terpilih dengan workbook referensi di `backend/templates/verification/` dan menyorot metode yang direkomendasikan untuk template PBN Open, PBN Open + Edu + HB, Sitasi Es.III, dan Sitasi Es.IV yang tersedia. Rekomendasi tidak menjalankan pembersihan secara otomatis. PBN Open + Edu belum memiliki template verifikasi tersendiri sehingga tidak direkomendasikan secara otomatis.

## Pengaturan MySQL (Riwayat Pembersihan)

Operasi pembersihan kini dicatat di tabel MySQL `cleaning_history`.

1. Buat file `.env` di dalam `backend/` berdasarkan `backend/.env.example`.
2. Atur salah satu pilihan berikut:
  - `CLEANING_DB_URL=******host:3306/pbncleaner`
  - atau variabel `MYSQL_*` secara terpisah.
3. Atur `MPK_DOCUMENT_ENCRYPTION_KEY` pada secret panjang, stabil, dan dicadangkan terpisah untuk deployment produksi. Secara opsional isi `SERPAPI_API_KEY` untuk tarif penerbangan Google Flights langsung pada **Insight Hub → Estimasi Biaya Mutasi** (kuota gratis 250/bulan; fallback jarak tetap berjalan otomatis tanpa kunci).
4. Jalankan skrip inisialisasi SQL:

```bash
mysql -u <user> -p < backend/sql/001_create_cleaning_history.sql
```

Modul Plt./Plh. menggunakan database yang sama. Skemanya tersedia di `backend/sql/002_create_plt_plh_monitoring.sql`.

Jalankan juga inisialisasi skemanya satu kali:

```bash
mysql -u <user> -p < backend/sql/002_create_plt_plh_monitoring.sql
```

Riwayat agenda Pelantikan dan snapshot peserta menggunakan database yang sama. Instalasi baru dapat membuat tabelnya dengan `backend/sql/005_create_pelantikan_agendas.sql`; startup aplikasi juga membuat tabel model dan menambahkan kolom snapshot yang belum tersedia. Pemilihan pejabat pengganti Plt./Plh. membaca tabel `pbncleaner.fetch_pbnopen` yang sudah ada dan menyimpan NIP terpilih pada record monitoring; tidak ada tabel lookup pegawai baru.

Buat juga tabel akun dan sesi:

```bash
mysql -u <user> -p < backend/sql/003_create_users_and_sessions.sql
```

Selanjutnya, masukkan Super Admin pertama dengan mengedit dan menjalankan contoh SQL berkomentar di dalam skrip tersebut. Tidak ada akun yang dibuat otomatis. Jalankan backend seperti biasa; tabel mapped yang belum tersedia, termasuk preferensi tema pengguna, juga dibuat saat startup.

### Contoh: Unggah

```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@data.csv"
```

Respons:
```json
{
  "dataset_id": "uuid",
  "columns": ["Name", "Email", "Notes"],
  "rows": [...],
  "row_count": 1000,
  "column_count": 3
}
```

### Contoh: Hapus Kolom

```bash
curl -X POST http://localhost:8000/clean/remove-columns \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "columns_to_keep": ["Name", "Email"]}'
```

### Contoh: Ganti Nama Kolom

```bash
curl -X POST http://localhost:8000/clean/rename-columns \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "rename_map": {"Customer Name": "customer_name"}}'
```

### Contoh: Hapus Duplikat

```bash
curl -X POST http://localhost:8000/clean/remove-duplicates \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "uuid", "columns": ["Email"]}'
```

Respons mencakup statistik berikut:
```json
{
  "original_rows": 1000,
  "removed_rows": 150,
  "remaining_rows": 850,
  "preview": {...}
}
```

## Catatan Arsitektur

### Penyimpanan Dalam Memori

Dataset cleaning umum disimpan di dictionary Python dengan UUID sebagai kunci. Riwayat cleaning, periode kinerja, agenda, record monitoring, workspace kandidat, versi dokumen MPK, akun/sesi/preferensi, dan feedback memakai persistensi MySQL/MariaDB.

Data cleaning umum akan hilang saat server backend dimulai ulang. Modul persisten memerlukan database dan environment yang dikonfigurasi. Deployment LAN/internal perlu pencadangan database, key enkripsi, dan penyimpanan file.

### Pengembangan Mendatang

Arsitektur mendukung modul baru melalui React page, router FastAPI, Pydantic schema, model/service SQLAlchemy, dan kebijakan View/Edit menu yang sudah ada.

Untuk enkripsi MPK, cadangkan `MPK_DOCUMENT_ENCRYPTION_KEY` terpisah dari database. Password akun dan password dokumen MPK memakai Argon2 melalui `pwdlib`; keduanya tidak dirancang untuk ditampilkan atau dipulihkan setelah di-hash.

## Build Produksi

```bash
# Frontend
cd frontend && npm run build        # outputs to frontend/dist/

# Backend (production server)
cd backend
python .\run_server.py
```

Untuk hosting di jaringan internal, frontend hasil build dapat disajikan dari direktori utama proyek menggunakan:

```powershell
powershell -ExecutionPolicy Bypass -File .\serve-frontend.ps1
```

Untuk containerisasi, tambahkan `Dockerfile` untuk setiap layanan dan `docker-compose.yml` di direktori utama.
