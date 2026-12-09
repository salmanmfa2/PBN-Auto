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
