import { createPortal } from 'react-dom';

const PERFORMANCE_GUIDE_PDF_URL = new URL(
  '../../../assets/Panduan_Modul_Analisis_Kinerja_DJPb_v2.pdf',
  import.meta.url,
).href;

interface PerformanceGuideModalProps {
  onClose: () => void;
}

export function PerformanceGuideModal({ onClose }: PerformanceGuideModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-5"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="performance-guide-title"
        className="perf-modal flex h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 px-4 py-3.5 sm:px-5">
          <div>
            <h2 id="performance-guide-title" className="text-lg font-bold text-slate-100">
              Panduan Modul Analisis Kinerja
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Panduan penggunaan operasional, aturan data, dan semua tombol pada modul.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={PERFORMANCE_GUIDE_PDF_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-3 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/20"
            >
              Buka tab baru
            </a>
            <a
              href={PERFORMANCE_GUIDE_PDF_URL}
              download="Panduan_Modul_Analisis_Kinerja_DJPb_v2.pdf"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/20"
            >
              Unduh PDF
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panduan Modul Analisis Kinerja"
              className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              ×
            </button>
          </div>
        </header>
        <div className="min-h-0 flex-1 bg-slate-950 p-2 sm:p-3">
          <iframe
            title="Panduan Modul Analisis Kinerja DJPb"
            src={`${PERFORMANCE_GUIDE_PDF_URL}#toolbar=1&navpanes=1&view=FitH`}
            className="h-full w-full rounded-xl border border-slate-800 bg-white"
          />
        </div>
      </section>
    </div>,
    document.body,
  );
}
