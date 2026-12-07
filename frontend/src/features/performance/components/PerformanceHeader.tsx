import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

interface PerformanceHeaderProps {
  onOpenGuide: () => void;
  children?: ReactNode;
}

export function PerformanceHeader({
  onOpenGuide,
  children,
}: PerformanceHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <Link
          to="/"
          className="mt-1 inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
        >
          <span aria-hidden="true">←</span>
          <span>Menu utama</span>
        </Link>
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/15 text-sky-300">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 19V5m0 14h16" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="m7 15 4-4 3 2 5-6" />
          </svg>
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Analisis Kinerja DJPb</h1>
            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="Buka Panduan Modul Analisis Kinerja"
              title="Panduan Modul Analisis Kinerja"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/10 text-sky-300 transition hover:border-sky-400/60 hover:bg-sky-500/20 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" />
                <path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5A2.5 2.5 0 0 1 20 21.5v-16Z" />
                <path d="M8 7h1m6 0h1" />
              </svg>
            </button>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Evaluasi distribusi NPK, penyesuaian koreksi triwulanan, dan capaian unit kerja aktif.
          </p>
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}
