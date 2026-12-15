import { Spinner } from '../../../components/Spinner';
import type { DatasetPreview } from '../../../types';

interface AnalyticsHeaderProps {
  hasData: boolean;
  preview: DatasetPreview | null;
  activeAutoCleanMode: string | null;
  copiedDatasetId: boolean;
  isBusy: boolean;
  isMobileSidebarOpen: boolean;
  onNavigateHome: () => void;
  onToggleMobileSidebar: () => void;
  onOpenGuide: (guide: 'pbn' | 'sitasi') => void;
  onCopyDatasetId: () => void;
}

export function AnalyticsHeader({
  hasData,
  preview,
  activeAutoCleanMode,
  copiedDatasetId,
  isBusy,
  isMobileSidebarOpen,
  onNavigateHome,
  onToggleMobileSidebar,
  onOpenGuide,
  onCopyDatasetId,
}: AnalyticsHeaderProps) {
  return (
    <header className="ana-header shrink-0 border-b border-slate-800 bg-slate-900/95 px-3 pb-3 pt-4 backdrop-blur-xs md:px-6 md:pt-[4.5rem] xl:pr-[360px] xl:pt-3.5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNavigateHome}
            aria-label="Kembali ke menu utama"
            className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-brand-300 transition hover:bg-slate-800 hover:text-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 md:inline-flex"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
              <path d="M19 12H5m0 0 6 6m-6-6 6-6" />
            </svg>
            <span>Menu utama</span>
          </button>

          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-expanded={isMobileSidebarOpen}
            aria-label="Toggle panel alat"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 lg:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-3.5">
              <path d="M4 6h16M4 12h10M4 18h14" />
            </svg>
            <span>{isMobileSidebarOpen ? 'Sembunyikan Panel' : 'Panel Alat'}</span>
          </button>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-500/30 bg-brand-500/15 text-brand-300">
            <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
            </svg>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight">PBN Analytics</h1>
              <span className="hidden rounded-full border border-brand-500/30 bg-brand-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-300 sm:inline-block">
                Cleaner &amp; PPTX Studio
              </span>
            </div>
            <p className="hidden text-xs text-slate-400 sm:block">
              Upload · Clean · Export · Visualize · Analysis
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!hasData && (
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => onOpenGuide('pbn')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-500/50 hover:text-brand-200"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-brand-400">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M9.5 9a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7M12 17h.01" />
                </svg>
                <span>Panduan PBN Open</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenGuide('sitasi')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-brand-500/50 hover:text-brand-200"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-sky-400">
                  <path d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
                  <path d="M15 3v5h5M9 13h6M9 17h4" />
                </svg>
                <span>Panduan PPT SITASI</span>
              </button>
            </div>
          )}

          {hasData && preview && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {activeAutoCleanMode && (
                <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200">
                  {activeAutoCleanMode}
                </span>
              )}
              <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-slate-300">
                <strong className="font-mono text-slate-100">{preview.row_count.toLocaleString()}</strong> rows
              </span>
              <span className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-slate-300">
                <strong className="font-mono text-slate-100">{preview.column_count}</strong> cols
              </span>
              <button
                type="button"
                onClick={onCopyDatasetId}
                title="Salin Dataset ID"
                className="hidden items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] text-slate-400 transition hover:border-slate-700 hover:text-slate-200 md:inline-flex"
              >
                <span>{copiedDatasetId ? 'Disalin!' : `${preview.dataset_id.slice(0, 8)}…`}</span>
              </button>
              {isBusy && <Spinner size="sm" label="Processing…" />}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
