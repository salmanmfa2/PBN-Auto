import type { TemplatePreviewSummaryResponse } from '../types';

interface PreviewSummaryModalProps {
  open: boolean;
  summary: TemplatePreviewSummaryResponse | null;
  isLoading: boolean;
  error: string | null;
  onClose: () => void;
  onDownload: () => void;
}

export function PreviewSummaryModal({
  open,
  summary,
  isLoading,
  error,
  onClose,
  onDownload,
}: PreviewSummaryModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau template"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100">Pratinjau</h2>
            <p className="mt-1 text-xs text-slate-400">
              Ringkasan hasil render dan status validasi template.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            aria-label="Tutup pratinjau"
          >
            ✕
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-auto p-5">
          {isLoading ? (
            <p className="py-10 text-center text-xs text-slate-400">Memuat ringkasan pratinjau…</p>
          ) : error ? (
            <p className="rounded-xl border border-rose-700/50 bg-rose-900/20 px-4 py-3 text-xs text-rose-200" role="alert">
              {error}
            </p>
          ) : summary ? (
            <pre className="max-h-[60vh] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-300">
              {JSON.stringify(summary, null, 2)}
            </pre>
          ) : (
            <p className="py-10 text-center text-xs text-slate-500">
              Pilih slot atau versi untuk menampilkan ringkasan.
            </p>
          )}
        </div>

        <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-800 px-5 py-4">
          <button type="button" onClick={onClose} className="btn-secondary !rounded-xl !px-3 !py-2 text-xs">
            Tutup
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={onDownload}
            className="btn-primary !rounded-xl !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
          >
            Unduh Contoh Hasil
          </button>
        </footer>
      </section>
    </div>
  );
}
