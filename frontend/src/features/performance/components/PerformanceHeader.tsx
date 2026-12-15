import { Link } from 'react-router-dom';

interface PerformanceHeaderProps {
  isDatasetSidebarOpen: boolean;
  contentColumnClass: string;
  onToggleSidebar: () => void;
  onOpenGuide: () => void;
}

export function PerformanceHeader({
  isDatasetSidebarOpen,
  contentColumnClass,
  onToggleSidebar,
  onOpenGuide,
}: PerformanceHeaderProps) {
  return (
    <header className={`flex flex-wrap items-center justify-between gap-3 ${contentColumnClass}`}>
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
        >
          <span aria-hidden="true">←</span>
          <span>Menu utama</span>
        </Link>

        <button
          type="button"
          onClick={onToggleSidebar}
          aria-expanded={isDatasetSidebarOpen}
          aria-controls="performance-dataset-sidebar"
          title={isDatasetSidebarOpen ? 'Sembunyikan sidebar dataset' : 'Tampilkan sidebar dataset'}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
            isDatasetSidebarOpen
              ? 'border-sky-500/40 bg-sky-500/15 text-sky-200 hover:bg-sky-500/25'
              : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M9 4v16" />
          </svg>
          <span>Panel Dataset</span>
        </button>

        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-300">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 19V5m0 14h16" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="m7 15 4-4 3 2 5-6" />
          </svg>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">Analisis Kinerja DJPb</h1>
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Buka Panduan Modul Analisis Kinerja"
              title="Panduan Modul Analisis Kinerja"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/10 text-sky-300 transition hover:border-sky-400/60 hover:bg-sky-500/20 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
                <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5A2.5 2.5 0 0 1 20 21.5v-16Z" />
                <path d="M8 7h1m6 0h1" />
              </svg>
            </button>
          </div>
          <p className="text-xs text-slate-400">
            Evaluasi distribusi NPK, penyesuaian koreksi triwulanan, dan capaian unit kerja aktif.
          </p>
        </div>
      </div>
    </header>
  );
}
