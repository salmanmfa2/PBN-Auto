import type { DragEvent, RefObject } from 'react';
import { Spinner } from '../../../components/Spinner';
import type { LegacyDatabaseUploadPreview } from '../../../types';
import { formatFileSize } from '../utils/adminFormatters';
import { AdminLegacyPreviewCard } from './AdminLegacyPreviewCard';

interface AdminLegacyUploadCardProps {
  legacyYear: string;
  legacyQuarter: string;
  legacyFile: File | null;
  legacyFileInputRef: RefObject<HTMLInputElement | null>;
  isDraggingLegacyFile: boolean;
  legacyPreview: LegacyDatabaseUploadPreview | null;
  legacyBusy: boolean;
  legacyError: string | null;
  onChangeYear: (year: string) => void;
  onChangeQuarter: (quarter: string) => void;
  onSelectFile: (file: File | null) => void;
  onClearFile: () => void;
  onSetDragging: (dragging: boolean) => void;
  onDropFile: (event: DragEvent<HTMLDivElement>) => void;
  onClearPreview: () => void;
  onPreview: () => void;
  onCreate: () => void;
}

export function AdminLegacyUploadCard({
  legacyYear,
  legacyQuarter,
  legacyFile,
  legacyFileInputRef,
  isDraggingLegacyFile,
  legacyPreview,
  legacyBusy,
  legacyError,
  onChangeYear,
  onChangeQuarter,
  onSelectFile,
  onClearFile,
  onSetDragging,
  onDropFile,
  onClearPreview,
  onPreview,
  onCreate,
}: AdminLegacyUploadCardProps) {
  return (
    <section className="admin-card card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-700/80 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold">Legacy Database Upload (Arsip Triwulanan)</h2>
            <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
              Snapshot Historis
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Buat pasangan tabel PBN legacy dan pegawai untuk satu tahun serta triwulan. Tabel yang sudah ada akan diganti setelah pratinjau dikonfirmasi.
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <div className="admin-subpanel flex flex-col justify-between rounded-xl border border-slate-700/80 bg-slate-950/40 p-5 lg:col-span-6">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                1. Tahun
                <input
                  type="number"
                  min={2000}
                  max={2100}
                  value={legacyYear}
                  disabled={legacyBusy}
                  onChange={(event) => onChangeYear(event.target.value)}
                  className="input mt-1.5 normal-case"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
                2. Triwulan
                <select
                  value={legacyQuarter}
                  disabled={legacyBusy}
                  onChange={(event) => onChangeQuarter(event.target.value)}
                  className="input mt-1.5 normal-case"
                >
                  <option value="Q1">Triwulan I (Q1)</option>
                  <option value="Q2">Triwulan II (Q2)</option>
                  <option value="Q3">Triwulan III (Q3)</option>
                  <option value="Q4">Triwulan IV (Q4)</option>
                </select>
              </label>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                3. File PBN Open (.csv / .xlsx / .xls)
              </p>
              <input
                ref={legacyFileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,text/csv"
                className="sr-only"
                aria-label="Pilih file PBN legacy"
                onChange={(event) => {
                  onSelectFile(event.currentTarget.files?.[0] ?? null);
                  event.currentTarget.value = '';
                }}
              />

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!legacyBusy) onSetDragging(true);
                }}
                onDragLeave={() => onSetDragging(false)}
                onDrop={onDropFile}
                className={`mt-2 rounded-xl border border-dashed p-4 transition ${
                  isDraggingLegacyFile ? 'border-sky-400 bg-sky-500/10' : 'border-slate-600 bg-slate-950/60 hover:border-slate-500'
                }`}
              >
                {legacyFile ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-100">{legacyFile.name}</p>
                      <p className="mt-0.5 text-xs text-slate-400">Ukuran: {formatFileSize(legacyFile.size)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" onClick={() => legacyFileInputRef.current?.click()} disabled={legacyBusy} className="btn-secondary px-3 py-1.5 text-xs">
                        Ganti
                      </button>
                      <button type="button" onClick={onClearFile} disabled={legacyBusy} className="btn-danger px-2.5 py-1.5 text-xs" aria-label="Hapus file legacy terpilih">
                        ✕
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-3 text-center">
                    <p className="text-sm text-slate-300">Seret & lepas file PBN Open di sini, atau</p>
                    <button type="button" onClick={() => legacyFileInputRef.current?.click()} disabled={legacyBusy} className="btn-secondary mt-2.5 text-xs">
                      Pilih File dari Komputer
                    </button>
                  </div>
                )}
              </div>
            </div>

            {legacyError && (
              <p role="alert" className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-2.5 text-sm text-rose-200">
                {legacyError}
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-slate-800 pt-4">
            {legacyPreview && (
              <button type="button" onClick={onClearPreview} disabled={legacyBusy} className="btn-secondary">
                Batal Pratinjau
              </button>
            )}
            {legacyPreview ? (
              <button type="button" onClick={onCreate} disabled={legacyBusy} className="btn-danger disabled:opacity-50">
                {legacyBusy ? <Spinner size="sm" label="Membuat tabel…" /> : 'Konfirmasi & Buat Tabel'}
              </button>
            ) : (
              <button type="button" onClick={onPreview} disabled={legacyBusy || !legacyFile} className="btn-primary disabled:opacity-50">
                {legacyBusy ? <Spinner size="sm" label="Memvalidasi…" /> : 'Validasi & Pratinjau'}
              </button>
            )}
          </div>
        </div>

        <AdminLegacyPreviewCard legacyPreview={legacyPreview} />
      </div>
    </section>
  );
}
