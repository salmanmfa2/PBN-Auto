import type { PerformanceDashboardResponse } from '../../api/performanceTypes';

type PerformanceTabId = 'overview' | 'units' | 'employees' | 'mining-skep-nkp';

interface MobilePerformanceHeaderProps {
  analysis: PerformanceDashboardResponse | null;
  selectedPeriod: string | null;
  isPeriodLoading: boolean;
  isSuperAdmin: boolean;
  activeTab: PerformanceTabId;
  tabs: ReadonlyArray<{ id: PerformanceTabId; label: string }>;
  onSelectPeriod: (period: string) => void;
  onOpenDataManagement: () => void;
  onOpenReport: () => void;
  onOpenGuide: () => void;
  onSelectTab: (tab: PerformanceTabId) => void;
}

export function MobilePerformanceHeader({
  analysis,
  selectedPeriod,
  isPeriodLoading,
  isSuperAdmin,
  activeTab,
  tabs,
  onSelectPeriod,
  onOpenDataManagement,
  onOpenReport,
  onOpenGuide,
  onSelectTab,
}: MobilePerformanceHeaderProps) {
  const currentPeriod = selectedPeriod ?? analysis?.dataset?.period ?? '';
  const periods = analysis?.available_periods ?? [];

  return (
    <div className="space-y-2.5">
      <header className="perf-header-card space-y-2.5 rounded-2xl border border-slate-800 bg-slate-900/85 p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate text-base font-bold tracking-tight">Analisis Kinerja DJPb</h1>
              <button
                type="button"
                onClick={onOpenGuide}
                aria-label="Buka Panduan Modul Analisis Kinerja"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-500/35 bg-sky-500/10 text-sky-300"
              >
                ?
              </button>
            </div>
            {analysis?.dataset && (
              <p className="truncate text-[11px] text-slate-400">
                {analysis.dataset.row_count.toLocaleString('id-ID')} pegawai aktif
              </p>
            )}
          </div>

          {analysis?.dataset && (
            <button
              type="button"
              onClick={onOpenReport}
              className="min-h-[40px] shrink-0 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200"
            >
              Laporan
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {periods.length > 0 && (
            <select
              aria-label="Pilih periode dataset kinerja"
              value={currentPeriod}
              disabled={isPeriodLoading}
              onChange={(event) => onSelectPeriod(event.target.value)}
              className="input min-h-[42px] flex-1 py-1.5 text-xs font-semibold"
            >
              {periods.map((item) => (
                <option key={item.period} value={item.period}>
                  {item.period} ({item.row_count.toLocaleString('id-ID')} peg)
                </option>
              ))}
            </select>
          )}

          {isSuperAdmin && (
            <button
              type="button"
              onClick={onOpenDataManagement}
              className="min-h-[42px] shrink-0 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200"
            >
              Kelola Dataset
            </button>
          )}
        </div>
      </header>

      <nav
        role="tablist"
        aria-label="Analisis kinerja"
        className="perf-panel no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/75 p-1.5"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`performance-tab-${tab.id}`}
            aria-selected={activeTab === tab.id}
            aria-controls={`performance-panel-${tab.id}`}
            onClick={() => onSelectTab(tab.id)}
            className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-sky-500 text-white shadow-xs'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
