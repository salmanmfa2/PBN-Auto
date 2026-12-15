import { Spinner } from '../../../components/Spinner';
import type { PerformanceDashboardResponse } from '../api/performanceTypes';
import { formatUploadDate, numberFormatter } from '../utils/performanceFormatters';

interface PerformanceDatasetSidebarProps {
  analysis: PerformanceDashboardResponse | null;
  isSuperAdmin: boolean;
  selectedPeriod: string | undefined;
  isPeriodLoading: boolean;
  datasetDeleteBusyPeriod: string | null;
  datasetDeleteError: string | null;
  datasetDeleteNotice: string | null;
  onToggleSidebar: () => void;
  onOpenDataManagement: () => void;
  onSelectPeriod: (period: string) => void;
  onDeletePeriod: (period: string) => void;
}

export function PerformanceDatasetSidebar({
  analysis,
  isSuperAdmin,
  selectedPeriod,
  isPeriodLoading,
  datasetDeleteBusyPeriod,
  datasetDeleteError,
  datasetDeleteNotice,
  onToggleSidebar,
  onOpenDataManagement,
  onSelectPeriod,
  onDeletePeriod,
}: PerformanceDatasetSidebarProps) {
  return (
    <aside
      id="performance-dataset-sidebar"
      aria-label="Panel periode dan pengelolaan dataset"
      className="perf-panel space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-4 lg:sticky lg:top-0 lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:h-[calc(100dvh-2.5rem)] lg:overflow-y-auto lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:bg-slate-900/40"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
          Dataset Kinerja
        </h2>
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Sembunyikan sidebar dataset"
          title="Sembunyikan panel sidebar"
          className="inline-flex size-7 items-center justify-center rounded-lg border border-slate-700/80 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="m15 18-6-6 6-6" />
          </svg>
        </button>
      </div>

      {analysis?.dataset && (
        <div className="perf-subpanel rounded-xl border border-slate-800 bg-slate-950/55 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Periode Aktif
            </span>
            <span className="rounded-full border border-sky-500/30 bg-sky-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-300">
              {analysis.dataset.period} · {numberFormatter.format(analysis.dataset.row_count)} peg
            </span>
          </div>
          <p className="mt-2 text-slate-300">
            Diunggah oleh <span className="font-medium">{analysis.dataset.uploaded_by_name}</span>{' '}
            <span className="text-slate-400">({analysis.dataset.uploaded_by_user})</span>
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400">
            {formatUploadDate(analysis.dataset.uploaded_at)}
          </p>
        </div>
      )}

      {isSuperAdmin && (
        <button
          type="button"
          onClick={onOpenDataManagement}
          aria-label="Kelola dataset dan sinkronkan koreksi"
          title="Kelola dataset dan sinkronkan koreksi"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
            <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
            <path d="M5 16v4h14v-4" />
          </svg>
          <span>Kelola Dataset</span>
        </button>
      )}

      {Boolean(analysis?.available_periods.length) && (
        <section className="space-y-2.5 border-t border-slate-800 pt-3.5">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Periode Dataset
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Pilih triwulan untuk meninjau analisis agregat dan rincian data pegawai.
            </p>
          </div>
          <div role="group" aria-label="Pilih periode dataset kinerja" className="space-y-1.5">
            {analysis?.available_periods.map((item) => {
              const active = (selectedPeriod ?? analysis?.dataset?.period) === item.period;
              return (
                <div
                  key={item.period}
                  className={`flex items-stretch overflow-hidden rounded-xl border transition ${
                    active
                      ? 'border-sky-400 bg-sky-500/15 shadow-xs'
                      : 'border-slate-700 bg-slate-800/60 hover:border-slate-600'
                  }`}
                >
                  <button
                    type="button"
                    aria-pressed={active}
                    disabled={isPeriodLoading || datasetDeleteBusyPeriod !== null}
                    onClick={() => onSelectPeriod(item.period)}
                    className={`flex flex-1 items-center justify-between gap-2 px-3 py-2 text-left text-xs font-semibold transition disabled:cursor-wait disabled:opacity-60 ${
                      active ? 'text-sky-200' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <span>{item.period}</span>
                    <span className="rounded-md bg-slate-950/35 px-1.5 py-0.5 font-mono text-[11px] font-normal text-slate-400">
                      {numberFormatter.format(item.row_count)}
                    </span>
                  </button>
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => onDeletePeriod(item.period)}
                      disabled={datasetDeleteBusyPeriod !== null}
                      aria-label={
                        datasetDeleteBusyPeriod === item.period
                          ? `Menghapus dataset periode ${item.period}`
                          : `Hapus dataset periode ${item.period}`
                      }
                      title={
                        datasetDeleteBusyPeriod === item.period
                          ? 'Menghapus dataset…'
                          : `Hapus dataset ${item.period}`
                      }
                      className="inline-flex w-8 shrink-0 items-center justify-center border-l border-slate-700/70 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-wait disabled:opacity-50"
                    >
                      {datasetDeleteBusyPeriod === item.period ? (
                        <Spinner size="sm" />
                      ) : (
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
                          <path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" />
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          {isPeriodLoading && selectedPeriod && (
            <div role="status" aria-live="polite" className="pt-1">
              <Spinner size="sm" label={`Memuat data periode ${selectedPeriod}…`} />
            </div>
          )}
        </section>
      )}

      {datasetDeleteError && (
        <p role="alert" className="text-xs text-rose-300">
          {datasetDeleteError}
        </p>
      )}
      {datasetDeleteNotice && (
        <p role="status" className="text-xs text-emerald-300">
          {datasetDeleteNotice}
        </p>
      )}
    </aside>
  );
}
