import type { ThemeName } from '../../../types';

export const THEME_STORAGE_KEY = 'pbn.theme.guest';
export const TOOLBAR_HIDDEN_STORAGE_KEY = 'pbn.toolbar.hidden';

export const THEME_OPTIONS: Array<{
  value: ThemeName;
  label: string;
  desc: string;
  swatchClass: string;
}> = [
  {
    value: 'default',
    label: 'Default',
    desc: 'Slate Navy',
    swatchClass: 'bg-slate-800 border-sky-400/60',
  },
  {
    value: 'dark',
    label: 'Dark',
    desc: 'Midnight',
    swatchClass: 'bg-slate-950 border-slate-600',
  },
  {
    value: 'light',
    label: 'Light',
    desc: 'Daylight',
    swatchClass: 'bg-slate-100 border-slate-400',
  },
];

export const PATCH_NOTES = [
  {
    version: '2.0',
    label: '2.0',
    items: [
      'Insight Hub — Tab baru Estimasi Biaya Mutasi: simulasi estimasi perjalanan unit-ke-unit berbasis koordinat unit & referensi bandara Indonesia, pemilihan moda otomatis (Darat/Kereta Jawa/Pesawat), peta rute D3 interaktif (pan/zoom, garis feeder, panah lengkung penerbangan, tautan Google Maps & Google Flights), tarif SerpApi cache-first tanpa kedaluwarsa otomatis dengan peringatan > 7 hari, viewer Cache Tarif Tersimpan, Riwayat Sesi & pemulihan instan, serta pengaturan Formula Darat & Plafon SBM kustom.',
      'Insight Hub — Klasifikasi Zona Unit (Perintis, Berkembang, Mapan, Strategis) pada Peta Standardisasi Unit, modal Standar Unit, filter global sidebar, Download PNG Zona, serta pembatasan tab Download Data khusus akun Level 2–4.',
      'Menghapus menu terpisah placeholder Simulasi Mutasi karena alur Simulasi Mutasi SDM telah terintegrasi penuh di dalam Insight Hub → Standardisasi Unit.',
      'Mobile View & Responsiveness (< 768px): menambahkan shell mobile terpadu (MobileTopBar & MobileAccountDrawer) tanpa elemen melayang, AI Chat & Feedback dalam sheet penuh/bawah, tampilan default Mobile Summary Card dengan toggle Kartu | Tabel di seluruh modul operasional, TouchMapGuard pada peta D3, pengerjaan ulang Simulasi Mutasi mobile (bilah aksi sticky, sheet Tambah Manual, Unit Picker dengan status ABK, peta flip Sebelum/Sesudah), serta peringatan optimal desktop pada PBN Analytics.',
    ],
  },
  {
    version: '1.7.3',
    label: '1.7.3',
    items: [
      'Insight Hub — Simulasi Mutasi SDM (Standardisasi Unit): skenario bersama berbasis database dengan alur Draft, Finalisasi, dan Kembalikan ke Finalisasi Terakhir, antarmuka 4 tab (Daftar Mutasi, Ringkasan Dampak, Peta Sebelum & Sesudah, Info Skenario), popup Tambah Manual (pencarian multi-kata kunci Nama Gelar/NIP/Unit dengan tombol Cari, dropdown Unit Tujuan searchable, dan Antrean Mutasi multi-pegawai), serta popup Upload Excel (template + impor Append/Replace).',
      'Peta Standardisasi Unit: filter wilayah (Indonesia, Sumatera, Jawa, Kalimantan, Sulawesi, Bali & Nusra, Maluku & Papua) kini otomatis menyaring seluruh 5 kartu ringkasan, penanda peta, dan tabel daftar unit, serta menambahkan tombol Download PNG dengan pilihan Mode Gelap (Dark) atau Mode Terang (Light) sesuai filter aktif.',
      'Penyempurnaan Light Mode: memperbaiki kontras tombol, header kolom tabel, dan panel di Insight Hub (termasuk Simulasi Mutasi), backdrop dan kartu pada Landing Page, serta tabel dan tombol filter pada Analisis Kinerja (Unit Eselon II & Daftar Pegawai).',
    ],
  },
  {
    version: '1.7.2',
    label: '1.7.2',
    items: [
      'No-Code Template Studio: menambahkan pengelolaan slot template DOCX/PPTX, inspeksi OOXML, unggah dan aktifkan versi, rollback, reset ke template bawaan, unduh, hapus lembut, serta ringkasan pratinjau.',
      'Template Studio: menambahkan tab Admin, pemilihan slot dikelompokkan berdasarkan modul, badge Custom vN/Default Bawaan, drag-and-drop inspeksi, status placeholder cocok/hilang/peringatan, dan konfirmasi untuk aktivasi atau rollback versi berstatus warning.',
      'Keamanan & Riwayat Template: menolak file ekstensi/header/ZIP/manifest OOXML yang tidak valid serta macro, ActiveX, XML berbahaya, dan relasi eksternal berbahaya; menyimpan nomor versi monoton per slot dan menyediakan fallback resolve_template ke bundled default.',
      'Pengujian Template Studio: menambahkan pengujian backend lifecycle dan split-run DOCX/PPTX serta pengujian frontend untuk slot, pemblokiran validasi, dan konfirmasi rollback.',
    ],
  },
  {
    version: '1.7.1',
    label: '1.7.1',
    items: [
      'Insight Hub — Tab Download Data: unduh dataset aktif fetch_pbnopen (.xlsx/.csv) sesuai filter aktif atau seluruh database, dengan default seluruh kolom utama serta pilihan opsional kolom referensi lokasi/standar ABK dan kunci referensi (pangkat_id, eselon_id, pendidikan_id, unit_kerja_id, rumpun_id).',
      'Insight Hub — Standardisasi Unit: perbaikan hitungan bezetting Staf (Es. 5, 7, 8, 9, 10) melalui penghubungan ke ref_eselon/dt_employee, serta tombol Aktifkan/Nonaktifkan Unit (is_active) pada Peta ABK dan modal Standar Unit yang tersinkron ke ref_unit_kerja.',
      'Analisis Kinerja: tombol Resync Skor manual, filter Eselon checkbox multi-pilih pada tab Unit Eselon II, grafik persentase NKP Akhir Sangat Istimewa per Unit (dengan perbandingan NKP Perhitungan) dan KPI Jumlah NPK 120 pada Overview, serta header ringkas dengan sidebar Dataset Kinerja yang dapat disembunyikan.',
      'AppToolbar: menambahkan mode sembunyi penuh ke tepi kanan layar selain tombol sembunyi parsial alat tambahan.',
    ],
  },
  {
    version: '1.7.0',
    label: '1.7.0',
    items: [
      'Pemutakhiran Insight Hub — Proyeksi Mutasi: menambahkan panel Proyeksi Gelombang Pensiun (3 bulan hingga 5 tahun) per Eselon & Unit Eselon II terdampak, tabel popup daftar pegawai mendekati pensiun (dengan Eselon & Tanggal Pensiun), kartu Perlu Evaluasi Rotasi (masa jabatan >= 4 tahun), dan grafik Distribusi Masa Jabatan.',
      'Pemutakhiran Insight Hub — Analisis Standardisasi: menambahkan Peta Pemenuhan Standar Pegawai (Bezetting vs. ABK) interaktif di seluruh Indonesia dengan pemisahan Total Standar dan Standar Staf (Eselon ID 5, 7, 8, 9, 10) serta simulasi Proyeksi -1 Tahun Pensiun.',
      'Pengaturan Standar Unit (ABK) dipindahkan ke tab Standardisasi Unit pada Insight Hub dan dibuka melalui popup untuk Super Admin/God User, dengan edit langsung serta template/impor Excel dan referensi koordinat dari Referensi_lokasi.xlsx.',
    ],
  },
  {
    version: '1.6.0',
    label: '1.6.0',
    items: [
      'Bahan Pendukung MPK menjadi pustaka tautan dokumen dengan dokumen baru, version control v1/v2/v3, cluster Mutasi, Kinerja, Grading, Research, IT, atau nama kustom.',
      'Setiap versi memiliki tautan dan tanggal Last Updates independen; edit versi hanya memperbarui versi yang dipilih.',
      'Dokumen dapat dicari, difilter berdasarkan cluster/status, diarsipkan beserta seluruh versinya, dipulihkan, atau dihapus permanen.',
      'Mode High Security Encryption membutuhkan Password dan Konfirmasi Password. Password disimpan sebagai hash Argon2 dan tautan dienkripsi. Edit, Refresh Last Updates, Version Control, hapus, arsip, pulihkan, dan hapus permanen juga memerlukan password saat ini; password lupa tidak dapat dipulihkan atau ditampilkan kembali.',
      'Penghapusan versi menghapus baris terpilih lalu menata ulang nomor versi aktif.',
    ],
  },
  {
    version: '1.5.3',
    label: '1.5.3',
    items: [
      'Daftar Pegawai menambahkan Formula Used per record dengan pilihan 70:30, 90:10, dan 50:50; bobot terpilih dipakai bersama untuk NKP Perhitungan dan NKP Akhir. Eselon II.A/III.A memakai default 50:50 jika NKO < NKP Awal, atau 90:10 jika NKO > NKP Awal; pilihan tetap dapat diubah.',
      'Filter Overview Analisis Kinerja menggunakan dropdown checkbox untuk memilih beberapa Unit Eselon II, III, IV, dan Eselon sekaligus.',
      'Daftar Pegawai menyesuaikan lebar filter dan slider dengan lebar kolom. Unit Eselon II menampilkan jumlah serta persentase pegawai dengan NPK tepat 120.',
      'Lite View Daftar Pegawai menampilkan NPK. Unit Eselon II menampilkan NPK Maksimal (jumlah) di Full View dan NPK Maksimal (%) di Lite View; keduanya diurutkan berdasarkan nilai pada kolom.',
      'Pegawai dapat ditambahkan dari sumber referensi yang tersimpan pada dataset periode atau diinput manual, serta diedit sebagai snapshot independen per periode.',
      'Pilihan kategori memakai opsi yang sudah ada pada periode terkait dan tetap menerima nilai kustom. NIP duplikat dalam satu periode ditolak.',
      'Perubahan record dan pemulihan formula dicatat bersama pengguna, waktu, serta nilai lama dan baru. Pemulihan formula hanya berlaku pada periode yang dipilih.',
      'Migrasi mempertahankan skor unggahan yang ada; skor turunan dihitung ulang saat record diedit atau formula periode dipulihkan.',
    ],
  },
  {
    version: '1.5.2',
    label: '1.5.2 (Planned)',
    items: [
      'Legacy Database Upload direncanakan untuk God User dengan pemilihan tahun/triwulan, unggah CSV/XLS/XLSX, validasi referensi, dan pembuatan pasangan tabel fetch_pbnopen_q#_YYYY/dt_employee_q#_YYYY.',
      'Analisis Kinerja module performance improvement direncanakan melalui snapshot per periode, lazy loading tab Daftar Pegawai, paging/filter SQL untuk daftar pegawai, revalidasi dashboard cache, dan invalidasi berbasis revisi.',
      'Perubahan koreksi atau penyesuaian data hanya memperbarui periode terkait dan perbandingan periode yang bergantung, tanpa menghapus cache periode lain.',
      'Peningkatan kinerja akan diukur terhadap baseline; angka dan klaim kecepatan belum diumumkan sebelum pengujian selesai.',
      'Tab Mining PDF SKEP NKP ditambahkan pada Analisis Kinerja sebagai tampilan Coming Soon.',
      'Summary PDF by Groq ditambahkan sebagai modul operasional untuk mengekstrak teks PDF, merangkum melalui Groq, menyalin, atau mengunduh ringkasan Markdown.',
    ],
  },
  {
    version: '1.5.1',
    label: '1.5.1',
    items: [
      'Analisis Kinerja menambahkan filter Eselon khusus pada tab Unit Eselon II. Rata-rata Nilai Koreksi pada Overview sekarang dihitung dari jumlah koreksi dibagi hanya oleh koreksi yang bukan nol.',
      'Wildcard Compare pada Daftar Pegawai membandingkan CSV Kinerja lengkap dengan baris yang aktif difilter dan menampilkan serta mengekspor hanya baris yang berbeda.',
      'Sesi pengguna yang masuk diperpanjang dari satu jam menjadi dua jam.',
      'Penyusunan Kandidat menambahkan workspace, pemilihan kandidat, Pertimbangan, staging data yang dapat diedit, dan ekspor Single/Batch ke PPTX.',
      'Ekspor Single menggunakan satu slide per kandidat. Ekspor Batch menggunakan dua profil per slide.',
      'Kolom Masa Kerja pada Batch dihitung dari TMT Jabatan; Tour of Duty pada format Single diambil dari tiga riwayat Jabatan pertama.',
      'Insight Hub mendukung pencarian nama, pemilihan kolom tabel, ekspor kolom pilihan, dan kartu Employee Nearing Retirement sebagai pengganti Pendidikan Dominan.',
      'Set Auth Menu kini mendukung Minimum Edit Guest/Level 0 untuk seluruh kebijakan menu, selama tidak lebih rendah dari Minimum View.',
    ],
  },
  {
    version: '1.5.0',
    label: '1.5.0',
    items: [
      'Analisis Mutasi/Promosi menyediakan workspace Administrator/Pengawas, alur unggah dan pembersihan data, klasifikasi yang dapat dikoreksi, serta penyimpanan dan pemulihan dataset.',
      'Talent Finder mencari pegawai berdasarkan Eselon, Rumpun, atau nama; hasil dimuat bertahap dengan pengurutan di server.',
      'Fragment Petikan mendukung jumlah halaman per fragmen yang ditentukan pengguna, pengabaian halaman, penanda nama yang dapat diatur, dan peringatan untuk sisa halaman.',
      'Toolbar menyediakan pilihan Legacy UI. Preferensi tersimpan untuk pengguna masuk; pilihan guest berlaku untuk sesi browser saat ini.',
      'Akun baru dan akun yang dikelola Admin menolak username yang mengandung whitespace. Toolbar menampilkan hitung mundur sesi dan menyediakan refresh token tanpa memasukkan ulang password.',
      'UI seluruh modul disempurnakan untuk memberikan pengalaman yang lebih konsisten.',
      'Menu Insight Hub lama dihapus; Insight Hub database tetap tersedia.',
      'Perbandingan Unit Eselon II menampilkan Pemberian Koreksi (%). Sinkronisasi pegawai juga mengenali nama Kanwil panjang dan memakai ID referensi kanonis yang sudah ada.',
      'Prototipe tab Jabatan tetap direncanakan dan tidak diaktifkan sampai pemetaan pegawai, unit, dan aturan periode dikonfirmasi.',
      'Layanan backend Kinerja dan Pelantikan dirapikan menjadi modul berdasarkan alur kerja.',
    ],
  },
  {
    version: '1.4.1',
    label: '1.4.1',
    items: [
      'Super Admin dapat menyinkronkan koreksi langsung dari EPRIDE, memilih tahun/TW sumber, melihat pratinjau, dan menangani konflik per NIP. Daftar periode diperbarui saat dialog Kelola Dataset dibuka.',
      'NKP Perhitungan disimpan per pegawai dengan bobot 70/30 atau 90/10. Status mengikuti skor yang dibulatkan ke dua desimal tampilan; migrasi startup mengisi skor lama dan memperbarui status tersimpan.',
      'Skor dan status NKP Perhitungan tersedia di Daftar Pegawai, Lite View, dan ekspor. Perbandingan unit kini menampilkan distribusi status NKP Perhitungan dan NKP Akhir.',
      'Gap Status menghitung jumlah NKP Akhir Sangat Istimewa dikurangi NKP Perhitungan Sangat Istimewa. Nilai positif berwarna hijau, nol memakai warna teks bawaan, dan nilai negatif merah; Gap Status tersedia di Lite View.',
      'Tabel Unit Eselon II dan Daftar Pegawai memiliki area gulir dengan tinggi terbatas dan header beku. Baris filter Daftar Pegawai tetap terlihat, di Full View maupun Lite View.',
      'Tombol Compare pada Overview kini menggunakan ikon timbangan.',
      'Akses View/Edit dapat diatur per menu oleh God User. Semua kartu menu tetap terlihat; akses tanpa izin menampilkan dialog No Auth dan tetap dibatasi pada route serta API. Admin Page memerlukan Super Admin secara default, dan Auth Level 2 ditampilkan sebagai Special User.',
    ],
  },
  {
    version: '1.4.0',
    label: '1.4.0',
    items: [
      'Generate ND menjadikan alur semua sheet sebagai menu utama, dengan impor gabungan/terpilih/terpisah, Lite View, lebar kolom tersimpan, dan tombol alih Daring/Luring. Pilihan moda awal mengikuti pemetaan unit.',
      'Pratinjau menampilkan kota serta filter pencocokan/moda; pilihan peserta mencegah NIP ganda. Tersedia ekspor monitoring Pelantikan ke Excel.',
      'Pratinjau Generate ND dapat memilih dokumen per Unit dan moda; satu dokumen diunduh sebagai DOCX, beberapa dokumen sebagai ZIP. Tersedia juga pembuatan lampiran ND Pengantar.',
      'Analisis Kinerja menyimpan beberapa triwulan dalam tab periode terpisah. Unggah ulang hanya mengganti triwulan yang sama, sementara periode lainnya tetap tersedia.',
      'Unit Eselon II dapat membandingkan metrik dan status NKP dengan triwulan kalender sebelumnya; Overview menampilkan persentase distribusi status.',
      'Filter pegawai menggunakan nilai yang tersedia di data dan rentang numerik. Form unggah/penyesuaian dipindahkan ke dialog ringkas; hasil dashboard di-cache dan diperbarui saat data berubah.',
      'Admin mendapat peran God User Level 4 untuk pratinjau dan pemeliharaan tabel sumber/referensi serta sinkronisasi pegawai; hanya Level 4 yang dapat memberikan peran ini, dan Super Admin Level 3 tidak mendapat akses database.',
    ],
  },
  {
    version: '1.3.0',
    label: '1.3.0',
    items: [
      'Analisis Kinerja DJPb kini dapat dilihat Guest dengan tab Overview, Unit Eselon II, dan Daftar Pegawai, termasuk drilldown Unit Eselon III dan ekspor Excel.',
      'Unggah/penyesuaian data kinerja dibatasi untuk Super Admin; NIP yang tidak cocok tetap disimpan sebagai Unidentified.',
      'Generate ND Undangan Pelantikan Experimental mendukung impor semua sheet, sheet terpilih, satu sheet, atau pengelompokan terpisah; menu standar tetap tersedia.',
      'Employee Data Source mencatat waktu/pelaku penggantian sumber dan menyediakan sinkronisasi terpisah ke dt_employee.',
      'Sesi kedaluwarsa mengarahkan pengguna ke login. Sitasi Es.III (Lite) dihapus; Sitasi Es.III standar tetap tersedia.',
    ],
  },
  {
    version: '1.2.1',
    label: '1.2.1',
    items: [
      'Generate ND Undangan Pelantikan dengan agenda tersimpan, pencocokan pegawai, pratinjau peserta, dan pembuatan dokumen.',
      'Manajemen Plt./Plh. dapat memilih pejabat pengganti dari PBN Open dan menyimpan NIP sebagai snapshot.',
      'Toolbar jam dapat menempel ke tepi layar terdekat setelah digeser.',
      'Launcher deployment jaringan mendeteksi alamat Wi-Fi/LAN secara otomatis dan menyesuaikan URL API serta CORS.',
    ],
  },
  {
    version: '1.2',
    label: '1.2.0',
    items: [
      'Generate Bahan Baperjakat menggabungkan template 4 orang untuk kategori Mutasi dan template 3 orang untuk kategori Promosi.',
      'Akun web dengan peran Guest, User, Admin, dan Super Admin; sesi login berlaku satu jam dan workspace Admin menyediakan pengelolaan akun.',
      'Manajemen Plt./Plh. web dengan monitoring, status masa kerja, notifikasi, dan ekspor Excel yang dibatasi berdasarkan peran.',
      'Menu Simulasi Mutasi masih berstatus On development.',
      'Toolbar memiliki jam WIB yang dapat digeser, pilihan tema Default/Dark/Light tersimpan per pengguna, serta kontrol tampil/sembunyikan untuk tombol utilitas.',
      'Groq chat web dengan format Markdown, tombol hapus percakapan, dan instruksi agar tidak mengarang fitur yang belum dikonfirmasi.',
      'Fitur akun, monitoring, menu tambahan, preferensi pengguna, dan chat ini khusus web; desktop tetap hanya memiliki menu PBN Analytics dan Insight Hub tanpa login.',
    ],
  },
  {
    version: '1.1.0',
    label: '1.1.0',
    items: [
      'Pilihan template PowerPoint 3 baris dan 4 baris untuk Sitasi Es.III.',
      'Staging dan penggabungan PPTX Sitasi Es.III/Es.IV sesuai urutan dengan layout template masing-masing.',
      'Perataan kolom PowerPoint, penyempurnaan pembersihan Sitasi Es.III, dan tombol ekspor yang lebih ringkas.',
      'Pemeriksaan update desktop dan pengunduhan runtime backend secara terpisah.',
    ],
  },
] as const;

export type PatchNoteVersion = (typeof PATCH_NOTES)[number]['version'];
