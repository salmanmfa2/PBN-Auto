import type { DragEvent, RefObject } from 'react';
import { Spinner } from '../../../components/Spinner';
import type { DatabaseMaintenancePreview, DatabaseMaintenanceTarget } from '../../../types';
import { formatFileSize } from '../utils/adminFormatters';

interface AdminDatabaseModalProps {
  canManageAdmin: boolean;
  isLoadingDatabaseTargets: boolean;
  databaseTargets: DatabaseMaintenanceTarget[];
  selectedDatabaseTarget: string;
  databaseFile: File | null;
  databaseFileInputRef: RefObject<HTMLInputElement | null>;
  isDraggingDatabaseCsv: boolean;
  databasePreview: DatabaseMaintenancePreview | null;
  isPreviewingDatabaseChange: boolean;
  isApplyingDatabaseChange: boolean;
  databaseApplyFailed: boolean;
  databaseDialogError: string | null;
  onSelectTarget: (targetKey: string) => void;
  onRefreshTargets: () => void;
  onSelectFile: (file: File | null) => void;
  onSetDragging: (dragging: boolean) => void;
  onDropFile: (event: DragEvent<HTMLDivElement>) => void;
  onPreview: () => void;
  onApply: () => void;
  onClose: () => void;
}

export function AdminDatabaseModal({
  canManageAdmin,
  isLoadingDatabaseTargets,
  databaseTargets,
  selectedDatabaseTarget,
  databaseFile,
  databaseFileInputRef,
  isDraggingDatabaseCsv,
  databasePreview,
  isPreviewingDatabaseChange,
  isApplyingDatabaseChange,
  databaseApplyFailed,
  databaseDialogError,
  onSelectTarget,
  onRefreshTargets,
  onSelectFile,
  onSetDragging,
  onDropFile,
  onPreview,
  onApply,
  onClose,
}: AdminDatabaseModalProps) {
  const currentTarget = databaseTargets.find((item) => item.key === selectedDatabaseTarget);
  const busy = isPreviewingDatabaseChange || isApplyingDatabaseChange;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="admin-modal w-full max-w-xl rounded-2xl border border-sky-500/40 bg-slate-900 p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="database-management-title"
      >
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <h2 id="database-management-title" className="text-lg font-semibold text-sky-200">Database Management</h2>
          <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
            Super Admin & God User
          </span>
        </div>

        {!canManageAdmin ? (
          <p role="alert" className="mt-4 rounded-xl border border-rose-700/50 bg-rose-900/20 p-3.5 text-sm text-rose-200">
            You have no authority to view this page.
          </p>
        ) : isLoadingDatabaseTargets ? (
          <div className="flex justify-center py-10"><Spinner label="Memuat tabel database…" /></div>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="flex items-end justify-between gap-3">
              <label className="block flex-1 text-sm text-slate-300">
                Tabel database
                <select value={selectedDatabaseTarget} onChange={(e) => onSelectTarget(e.target.value)} className="input mt-1.5">
                  {databaseTargets.map((target) => (
                    <option key={target.key} value={target.key}>{target.label}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={onRefreshTargets}
                disabled={isLoadingDatabaseTargets}
                className="inline-flex h-[38px] shrink-0 items-center gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 text-sm text-sky-200 transition hover:border-sky-400/50 hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                title="Refresh/sync daftar tabel database"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                  <path d="M20 11a8 8 0 1 0-2.34 5.66" />
                  <path d="M20 4v7h-7" />
                </svg>
                Refresh
              </button>
            </div>

            {currentTarget && (
              <p className="admin-subpanel rounded-xl border border-slate-700/80 bg-slate-950/40 p-3.5 text-sm text-slate-400">
                {currentTarget.operation === 'sync'
                  ? <>Sinkronkan <code>{currentTarget.table_name}</code> dari <code>{currentTarget.source_table}</code>. NIP yang cocok mempertahankan <code>employee_id</code>; data baru ditambahkan dan data yang sudah tidak ada di sumber dihapus.</>
                  : currentTarget.operation === 'reference'
                    ? <>Unggah CSV untuk memperbarui <code>{currentTarget.table_name}</code> berdasarkan ID yang sudah ada. ID yang masih dipakai tabel pegawai tidak dapat dihapus.</>
                    : <>Unggah CSV UTF-8 untuk mengganti seluruh isi <code>pbncleaner.{currentTarget.table_name}</code>. Tabel pegawai hanya dapat diubah melalui sinkronisasi.</>}
              </p>
            )}

            {currentTarget?.operation !== 'sync' && (
              <>
                <input
                  ref={databaseFileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="sr-only"
                  aria-label="Pilih CSV untuk tabel database"
                  onChange={(event) => {
                    onSelectFile(event.currentTarget.files?.[0] ?? null);
                    event.currentTarget.value = '';
                  }}
                />
                <div
                  onDragOver={(event) => { event.preventDefault(); if (!busy) onSetDragging(true); }}
                  onDragLeave={() => onSetDragging(false)}
                  onDrop={onDropFile}
                  className={`admin-subpanel flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-3.5 transition ${
                    isDraggingDatabaseCsv ? 'border-sky-400 bg-sky-500/10' : 'border-slate-600 bg-slate-950/40'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-300">{databaseFile ? databaseFile.name : 'Seret CSV ke sini atau pilih file'}</p>
                    {databaseFile && <p className="text-xs text-slate-400">{formatFileSize(databaseFile.size)}</p>}
                  </div>
                  <button type="button" onClick={() => databaseFileInputRef.current?.click()} disabled={busy} className="btn-secondary shrink-0">
                    {databaseFile ? 'Ganti CSV' : 'Pilih CSV'}
                  </button>
                </div>
              </>
            )}

            {databasePreview && (
              <div className="admin-subpanel rounded-xl border border-slate-700 bg-slate-950/60 p-4">
                <p className="text-sm font-medium text-slate-200">
                  Pratinjau <code>{databasePreview.table_name}</code>
                  {databasePreview.filename ? ` · ${databasePreview.filename}` : ''}
                </p>
                <p className="mt-1 text-xs text-slate-400">Tidak ada perubahan yang diterapkan sampai Anda memilih tombol konfirmasi.</p>
                <div className="mt-3 grid grid-cols-2 gap-2.5 text-sm sm:grid-cols-4">
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5"><p className="text-[11px] uppercase text-slate-400">Di sumber</p><p className="mt-0.5 font-bold">{databasePreview.row_count.toLocaleString()}</p></div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5"><p className="text-[11px] uppercase text-slate-400">Ditambahkan</p><p className="mt-0.5 font-bold text-emerald-300">{databasePreview.inserted_count.toLocaleString()}</p></div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5"><p className="text-[11px] uppercase text-slate-400">Diperbarui</p><p className="mt-0.5 font-bold text-sky-300">{databasePreview.updated_count.toLocaleString()}</p></div>
                  <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5"><p className="text-[11px] uppercase text-slate-400">Dihapus</p><p className="mt-0.5 font-bold text-rose-300">{databasePreview.deleted_count.toLocaleString()}</p></div>
                </div>
                {databasePreview.operation === 'replace' && (
                  <p className="mt-3 text-sm font-medium text-rose-200">Seluruh {databasePreview.current_row_count.toLocaleString()} baris saat ini akan diganti.</p>
                )}
              </div>
            )}
          </div>
        )}

        {databaseDialogError && canManageAdmin && (
          <p role="alert" className="mt-4 rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-sm text-rose-200">{databaseDialogError}</p>
        )}

        <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
          <button type="button" onClick={onClose} disabled={busy} className="btn-secondary">Batal</button>
          {canManageAdmin && !isLoadingDatabaseTargets && databaseTargets.length > 0 && (
            databasePreview ? (
              <button type="button" onClick={onApply} disabled={isApplyingDatabaseChange || databaseApplyFailed} className="btn-danger disabled:opacity-50">
                {isApplyingDatabaseChange ? <Spinner size="sm" label="Menerapkan perubahan…" /> : databasePreview.operation === 'sync' ? 'Ya, Sinkronkan' : 'Ya, Terapkan Perubahan'}
              </button>
            ) : (
              <button type="button" onClick={onPreview} disabled={isPreviewingDatabaseChange || (currentTarget?.operation !== 'sync' && !databaseFile)} className="btn-primary disabled:opacity-50">
                {isPreviewingDatabaseChange ? <Spinner size="sm" label="Memeriksa tabel…" /> : currentTarget?.operation === 'sync' ? 'Pratinjau Sinkronisasi' : 'Pratinjau CSV'}
              </button>
            )
          )}
        </div>
      </section>
    </div>
  );
}
