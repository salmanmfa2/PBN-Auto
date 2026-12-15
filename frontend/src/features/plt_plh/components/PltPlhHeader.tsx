import type { RefObject } from 'react';
import { Spinner } from '../../../components/Spinner';

interface PltPlhHeaderProps {
  recordCount: number;
  canManageRecords: boolean;
  isExporting: boolean;
  isNdMenuOpen: boolean;
  ndMenuRef: RefObject<HTMLDivElement | null>;
  onNavigateHome: () => void;
  onToggleNdMenu: () => void;
  onSelectNdOption: () => void;
  onExport: () => void;
  onOpenCreate: () => void;
}

/** Top navigation and command bar for the Plt./Plh. monitoring page. */
export function PltPlhHeader({
  recordCount,
  canManageRecords,
  isExporting,
  isNdMenuOpen,
  ndMenuRef,
  onNavigateHome,
  onToggleNdMenu,
  onSelectNdOption,
  onExport,
  onOpenCreate,
}: PltPlhHeaderProps) {
  return (
    <header className="plt-header border-b border-surface-700/80 bg-surface-900/85 px-4 pb-5 pt-4 backdrop-blur-sm md:px-5 md:pt-[4.5rem] xl:pr-[420px] xl:pt-5">
      <div className="mx-auto flex max-w-screen-2xl flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={onNavigateHome}
            className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 md:inline-flex"
          >
            <span aria-hidden="true">←</span>
            <span>Menu</span>
          </button>

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/15 text-sky-300">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M16 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="10" cy="7" r="4" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M20 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
            </svg>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold tracking-tight sm:text-xl">Manajemen Plt./Plh.</h1>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300">
                {recordCount} penugasan
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Pemantauan masa tugas pejabat pelaksana tugas dan pelaksana harian DJPb
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative" ref={ndMenuRef}>
            <button
              type="button"
              onClick={onToggleNdMenu}
              aria-haspopup="menu"
              aria-expanded={isNdMenuOpen}
              className="btn-secondary rounded-xl"
            >
              <svg className="h-4 w-4 text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3.75h7l4.25 4.5v12A.75.75 0 0117.5 21h-10a.75.75 0 01-.75-.75v-16A.75.75 0 017.5 3.5h6.25M14 3.75v4.5h4.25M9 12h6m-6 3.5h6" />
              </svg>
              <span>Susun ND Plt.</span>
              <svg className={`h-3.5 w-3.5 transition-transform ${isNdMenuOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {isNdMenuOpen && (
              <div
                role="menu"
                aria-label="Pilihan Susun ND Plt."
                className="plt-modal absolute right-0 z-30 mt-2 min-w-52 overflow-hidden rounded-xl border border-slate-700 bg-slate-900 p-1.5 shadow-2xl"
              >
                {['Mekanisme Plt.', 'PRIN Plt'].map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="menuitem"
                    onClick={onSelectNdOption}
                    className="flex w-full items-center justify-between rounded-lg px-3.5 py-2 text-left text-sm text-slate-200 transition hover:bg-slate-800 focus:bg-slate-800 focus:outline-none"
                  >
                    <span>{option}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">v2.0</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            title={isExporting ? 'Mengekspor Excel…' : 'Export Excel'}
            aria-label={isExporting ? 'Mengekspor Excel' : 'Export Excel'}
            aria-busy={isExporting}
            onClick={onExport}
            disabled={isExporting}
            className="btn-secondary rounded-xl"
          >
            {isExporting ? (
              <Spinner size="sm" label="Mengekspor…" />
            ) : (
              <>
                <svg className="h-4 w-4 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 3.75h7l4.25 4.5v5.25M14 3.75v4.5h4.25M8 12H5.75A1.75 1.75 0 004 13.75v5.5C4 20.216 4.784 21 5.75 21h7.5A1.75 1.75 0 0015 19.25V17m-3-3l3 3 3-3m-3 3V9" />
                </svg>
                <span className="hidden sm:inline">Export Excel</span>
              </>
            )}
          </button>

          {canManageRecords && (
            <button
              type="button"
              title="Tambah Monitoring"
              aria-label="Tambah Monitoring"
              onClick={onOpenCreate}
              className="btn-primary rounded-xl"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v14m-7-7h14" />
              </svg>
              <span>Tambah Monitoring</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
