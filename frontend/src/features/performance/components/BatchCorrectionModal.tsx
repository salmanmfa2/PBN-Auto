import type { RefObject } from 'react';
import { createPortal } from 'react-dom';

interface BatchCorrectionModalProps {
  targetPeriod: string | undefined;
  file: File | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  busy: boolean;
  templateBusy: boolean;
  error: string | null;
  onSelectFile: (file: File | null) => void;
  onDownloadTemplate: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function BatchCorrectionModal({
  targetPeriod,
  file,
  fileInputRef,
  busy,
  templateBusy,
  error,
  onSelectFile,
  onDownloadTemplate,
  onSubmit,
  onClose,
}: BatchCorrectionModalProps) {
  const locked = busy || templateBusy;

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !locked) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="batch-correction-title"
        className="perf-modal w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 id="batch-correction-title" className="text-lg font-bold text-slate-100">
              Batch Input Koreksi
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Dataset tujuan: <span className="font-mono font-semibold text-sky-300">{targetPeriod ?? '—'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            aria-label="Tutup batch input koreksi"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            ×
          </button>
        </div>
        <div className="mt-5 space-y-4">
          <div className="perf-subpanel rounded-xl border border-slate-700 bg-slate-950/50 p-4 text-xs leading-relaxed text-slate-300">
            <p>
              Unduh template Excel dengan dua kolom: <code className="font-mono text-sky-300">nip</code> dan <code className="font-mono text-sky-300">nilai_koreksi</code>.
              Isi NIP sebagai teks agar digitnya tetap akurat. NIP dengan awalan apostrof atau backtick juga diterima.
            </p>
            <p className="mt-2 text-slate-400">
              Semua baris divalidasi sebelum disimpan. Jika ada NIP tidak dikenal, NIP duplikat, atau nilai di luar rentang -5 sampai 5 (eksklusif), tidak ada perubahan yang diterapkan. Setiap koreksi yang berubah masuk ke Koreksi Edit Log.
            </p>
            <button
              type="button"
              onClick={onDownloadTemplate}
              disabled={locked}
              className="mt-3 rounded-xl border border-sky-500/35 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-wait disabled:opacity-50"
            >
              {templateBusy ? 'Mengunduh template…' : 'Unduh Template Excel'}
            </button>
          </div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
            File Excel (.xlsx)
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={(event) => onSelectFile(event.target.files?.[0] ?? null)}
              disabled={busy}
              className="input mt-2 w-full normal-case file:mr-3 file:rounded-lg file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-slate-200"
            />
          </label>
          {file && (
            <p className="font-mono text-xs text-slate-400">
              Dipilih: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
            </p>
          )}
          {error && (
            <p role="alert" className="whitespace-pre-line text-sm text-rose-300">
              {error}
            </p>
          )}
        </div>
        <div className="mt-6 flex justify-end gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={locked}
            className="btn-secondary px-4 py-2 disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!file || locked}
            className="btn-primary px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Memproses batch…' : 'Validasi dan Terapkan'}
          </button>
        </div>
      </section>
    </div>,
    document.body,
  );
}
