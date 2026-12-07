import type { PerformanceDashboardResponse } from '../api/performanceTypes';

interface PerformanceSummaryCardsProps {
  analysis: PerformanceDashboardResponse;
  onViewRecords: () => void;
  employeeCount: number;
}

export function PerformanceSummaryCards({
  analysis,
  onViewRecords,
  employeeCount,
}: PerformanceSummaryCardsProps) {
  const genderCounts = analysis.overview.status_counts;
  const topUnit = [...analysis.units].sort(
    (left, right) => right.employee_count - left.employee_count,
  )[0];

  return (
    <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
      <div className="rounded-2xl border border-sky-500/35 bg-gradient-to-br from-sky-500/15 via-sky-500/10 to-slate-900/75 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
          Jumlah Pegawai
        </p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">
          {employeeCount.toLocaleString()}
        </p>
        <button
          type="button"
          onClick={onViewRecords}
          disabled={employeeCount === 0}
          className="mt-3 rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Lihat tabel
        </button>
      </div>
      <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Status Kinerja
        </p>
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-300">
          {Object.entries(genderCounts).map(([label, count]) => (
            <span key={label}>
              {label}: <strong className="font-mono text-slate-100">{count}</strong>
            </span>
          ))}
        </div>
      </div>
      <div className="ih-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Unit Eselon II Terbesar
        </p>
        {topUnit ? (
          <>
            <p className="mt-2 line-clamp-1 text-sm font-bold text-slate-100" title={topUnit.label}>
              {topUnit.label}
            </p>
            <p className="mt-1.5 font-mono text-xs text-emerald-300">
              {topUnit.employee_count.toLocaleString()} pegawai
            </p>
          </>
        ) : (
          <p className="mt-3 text-xs text-slate-500">Tidak ada data</p>
        )}
      </div>
    </section>
  );
}
