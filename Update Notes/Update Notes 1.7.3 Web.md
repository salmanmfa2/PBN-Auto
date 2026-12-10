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
