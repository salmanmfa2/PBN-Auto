import type { PltPlhMonitoringRecord } from '../../../types';
import type { StatusFilter } from '../utils/pltPlhHelpers';

interface PltPlhKpiAndBannerProps {
  totalCount: number;
  aktifCount: number;
  mendekatiCount: number;
  lebihCount: number;
  inaktifCount: number;
  statusFilter: StatusFilter;
  notifications: PltPlhMonitoringRecord[];
  loadError: string | null;
  actionError: string | null;
  onSelectStatus: (status: StatusFilter) => void;
  onRetryLoad: () => void;
}

/** Displays Plt./Plh. status KPI cards, attention alerts banner, and error banners. */
export function PltPlhKpiAndBanner({
  totalCount,
  aktifCount,
  mendekatiCount,
  lebihCount,
  inaktifCount,
  statusFilter,
  notifications,
  loadError,
  actionError,
  onSelectStatus,
  onRetryLoad,
}: PltPlhKpiAndBannerProps) {
  return (
    <>
      <section aria-label="Ringkasan status Plt./Plh." className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onSelectStatus('ALL')}
          className={`plt-kpi-card rounded-2xl border p-4 text-left transition ${
            statusFilter === 'ALL'
              ? 'border-sky-500/50 bg-sky-500/10 ring-1 ring-sky-500/30'
              : 'border-slate-700/80 bg-slate-900/75 hover:border-slate-600'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Total Penugasan</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-slate-100">{totalCount}</p>
          <p className="mt-1 text-xs text-slate-400">{inaktifCount} record nonaktif</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectStatus(statusFilter === 'Aktif' ? 'ALL' : 'Aktif')}
          className={`plt-kpi-card rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Aktif'
              ? 'border-emerald-500/50 bg-emerald-500/10 ring-1 ring-emerald-500/30'
              : 'border-slate-700/80 bg-slate-900/75 hover:border-slate-600'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Aktif Normal</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-emerald-300">{aktifCount}</p>
          <p className="mt-1 text-xs text-slate-400">Masa tugas &lt; 5 bulan</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectStatus(statusFilter === 'Mendekati 6 Bulan' ? 'ALL' : 'Mendekati 6 Bulan')}
          className={`plt-kpi-card rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Mendekati 6 Bulan'
              ? 'border-amber-500/50 bg-amber-500/10 ring-1 ring-amber-500/30'
              : 'border-slate-700/80 bg-slate-900/75 hover:border-slate-600'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Mendekati 6 Bulan</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-300">{mendekatiCount}</p>
          <p className="mt-1 text-xs text-slate-400">Perlu evaluasi perpanjangan</p>
        </button>

        <button
          type="button"
          onClick={() => onSelectStatus(statusFilter === 'Lebih dari 6 Bulan' ? 'ALL' : 'Lebih dari 6 Bulan')}
          className={`plt-kpi-card rounded-2xl border p-4 text-left transition ${
            statusFilter === 'Lebih dari 6 Bulan'
              ? 'border-rose-500/50 bg-rose-500/10 ring-1 ring-rose-500/30'
              : 'border-slate-700/80 bg-slate-900/75 hover:border-slate-600'
          }`}
        >
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Lebih dari 6 Bulan</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-300">{lebihCount}</p>
          <p className="mt-1 text-xs text-slate-400">Melewati batas 6 bulan</p>
        </button>
      </section>

      {notifications.length > 0 && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 sm:p-5" aria-live="polite">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v4m0 4h.01M10.3 3.95L2.8 17a2 2 0 001.73 3h14.94a2 2 0 001.73-3l-7.5-13.05a2 2 0 00-3.4 0z" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-sm font-semibold text-amber-200">
                Perlu Perhatian ({notifications.length} penugasan)
              </h2>
              <ul className="mt-2 grid gap-1.5 text-xs text-amber-100/90 md:grid-cols-2">
                {notifications.map((record) => (
                  <li
                    key={record.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/20 bg-slate-950/25 px-3 py-1.5"
                  >
                    <span className="truncate font-medium">
                      {record.pejabat_pengganti} — <span className="font-normal opacity-90">{record.jabatan_kosong}</span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] font-semibold">
                      {record.masa_kerja}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {loadError && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200">
          <span>Gagal memuat data: {loadError}</span>
          <button type="button" onClick={onRetryLoad} className="btn-secondary">Coba lagi</button>
        </div>
      )}
      {actionError && (
        <div role="alert" className="rounded-xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200">
          {actionError}
        </div>
      )}
    </>
  );
}
