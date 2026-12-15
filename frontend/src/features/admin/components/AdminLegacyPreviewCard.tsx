import type { LegacyDatabaseUploadPreview } from '../../../types';

export function AdminLegacyPreviewCard({
  legacyPreview,
}: {
  legacyPreview: LegacyDatabaseUploadPreview | null;
}) {
  return (
    <div className="admin-subpanel rounded-xl border border-slate-700/80 bg-slate-950/40 p-5 lg:col-span-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Pratinjau Target Database
        </p>
        {legacyPreview && (
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
            Siap Diproses
          </span>
        )}
      </div>

      {legacyPreview ? (
        <div className="mt-3 space-y-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3.5 py-2.5">
            <span className="font-semibold text-slate-100">Periode {legacyPreview.period}</span>
            <span className="rounded-md bg-sky-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300">
              {legacyPreview.row_count.toLocaleString()} baris valid
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Sumber PBN Open</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${legacyPreview.source_table_exists ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                  {legacyPreview.source_table_exists ? 'Timpa Tabel' : 'Tabel Baru'}
                </span>
              </div>
              <code className="mt-1.5 block break-all text-xs text-sky-300">{legacyPreview.source_table}</code>
              <p className="mt-1.5 text-xs text-slate-400">
                {legacyPreview.source_table_exists ? 'Tabel lama pada periode ini akan diganti.' : 'Tabel baru akan dibuat otomatis.'}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] uppercase tracking-wider text-slate-400">Tabel Pegawai Legacy</p>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${legacyPreview.employee_table_exists ? 'bg-amber-500/15 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                  {legacyPreview.employee_table_exists ? 'Sinkron Ulang' : 'Tabel Baru'}
                </span>
              </div>
              <code className="mt-1.5 block break-all text-xs text-emerald-300">{legacyPreview.employee_table}</code>
              <p className="mt-1.5 text-xs text-slate-400">
                {legacyPreview.employee_table_exists ? 'Data pegawai lama akan disinkronkan ulang.' : 'Tabel pegawai baru akan dibuat.'}
              </p>
            </div>
          </div>

          {(legacyPreview.source_table_exists || legacyPreview.employee_table_exists) && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Perhatian: Salah satu atau kedua tabel untuk periode {legacyPreview.period} sudah ada dan akan ditimpa saat Anda menekan tombol konfirmasi.
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-col justify-center rounded-xl border border-slate-800/80 bg-slate-900/30 p-5 text-sm text-slate-400">
          <p className="font-medium text-slate-300">Belum ada pratinjau aktif</p>
          <p className="mt-1 text-xs leading-relaxed">
            Pilih tahun, triwulan, dan unggah file PBN Open lalu klik{' '}
            <span className="font-semibold text-slate-200">Validasi & Pratinjau</span> untuk memeriksa skema kolom, NIP, pemetaan referensi, serta target nama tabel sebelum menulis ke database.
          </p>
        </div>
      )}
    </div>
  );
}
