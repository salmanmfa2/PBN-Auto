import { OverviewComparisonDetail } from '../../../../components/performance/PerformanceComparisons';
import type { PerformanceDashboardResponse } from '../../api/performanceTypes';
import { formatCount, numberFormatter } from '../../utils/performanceFormatters';

interface OverviewKpiCardsProps {
  analysis: PerformanceDashboardResponse;
  isCompareMode: boolean;
  isDashboardRefreshing: boolean;
  onOpenNpkMaksimalRanking: () => void;
}

export function OverviewKpiCards({
  analysis,
  isCompareMode,
  isDashboardRefreshing,
  onOpenNpkMaksimalRanking,
}: OverviewKpiCardsProps) {
  return (
    <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="perf-kpi-card rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Jumlah Pegawai</p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-100">
          {numberFormatter.format(analysis.overview.employee_count)}
        </p>
        {isCompareMode && analysis.previous_period && (
          <OverviewComparisonDetail
            comparison={analysis.overview_comparison.employee_count}
            previousPeriod={analysis.previous_period}
            formatValue={formatCount}
          />
        )}
      </div>

      <div className="perf-kpi-card rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Jumlah Koreksi (≠ 0)</p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-sky-300">
          {numberFormatter.format(analysis.overview.correction.count)}
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          <span className="font-mono font-semibold text-emerald-400">
            +{numberFormatter.format(analysis.overview.correction.positive_count)}
          </span>{' '}
          penambahan ·{' '}
          <span className="font-mono font-semibold text-rose-400">
            −{numberFormatter.format(analysis.overview.correction.negative_count)}
          </span>{' '}
          pengurangan
        </p>
        {isCompareMode && analysis.previous_period && (
          <div className="mt-1 border-t border-slate-800/80 pt-1">
            <OverviewComparisonDetail
              comparison={analysis.overview_comparison['correction.count']}
              previousPeriod={analysis.previous_period}
              label="Jumlah"
              formatValue={formatCount}
            />
            <OverviewComparisonDetail
              comparison={analysis.overview_comparison['correction.positive_count']}
              previousPeriod={analysis.previous_period}
              label="Penambahan"
              formatValue={formatCount}
            />
            <OverviewComparisonDetail
              comparison={analysis.overview_comparison['correction.negative_count']}
              previousPeriod={analysis.previous_period}
              label="Pengurangan"
              formatValue={formatCount}
            />
          </div>
        )}
      </div>

      <div className="perf-kpi-card rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Jumlah NPK 120</p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-slate-100">
          {numberFormatter.format(analysis.overview.npk_maksimal_count ?? 0)}
        </p>
        <p className="mt-1.5 text-xs text-slate-400">
          <span className="font-mono font-semibold text-sky-300">
            {numberFormatter.format(analysis.overview.npk_maksimal_percentage ?? 0)}%
          </span>{' '}
          dari total pegawai
        </p>
        {isCompareMode && analysis.previous_period && (
          <div className="mt-1 border-t border-slate-800/80 pt-1">
            <OverviewComparisonDetail
              comparison={analysis.overview_comparison.npk_maksimal_count}
              previousPeriod={analysis.previous_period}
              label="Jumlah"
              formatValue={formatCount}
            />
            <OverviewComparisonDetail
              comparison={analysis.overview_comparison.npk_maksimal_percentage}
              previousPeriod={analysis.previous_period}
              label="Persentase"
              formatValue={(value) => (value === null ? '—' : `${numberFormatter.format(value)}%`)}
            />
          </div>
        )}
        <button
          type="button"
          onClick={onOpenNpkMaksimalRanking}
          disabled={
            isDashboardRefreshing
            || !(analysis.overview_unit_npk_maksimal?.length)
          }
          aria-haspopup="dialog"
          aria-label="Tampilkan Top 5 dan Lowest 5 unit berdasarkan NPK Maksimal"
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3.5">
            <path d="M4 19V5m0 14h16" />
            <path d="M8 15v-3m4 3V7m4 8v-5" />
          </svg>
          Top 5 / Lowest 5 Unit
        </button>
      </div>

      <div className="perf-kpi-card rounded-2xl border border-slate-700/80 bg-slate-950/45 p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Jumlah Penambahan</p>
        <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-emerald-300">
          {numberFormatter.format(analysis.overview.correction.positive_count)}
        </p>
        {isCompareMode && analysis.previous_period && (
          <OverviewComparisonDetail
            comparison={analysis.overview_comparison['correction.positive_count']}
            previousPeriod={analysis.previous_period}
            formatValue={formatCount}
          />
        )}
      </div>
    </div>
  );
}
