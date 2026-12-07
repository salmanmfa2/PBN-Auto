import type {
  PerformanceMetricComparison,
  PerformanceUnitMetrics,
} from '../../features/performance/api/performanceTypes';

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

function formatNumber(value: number | null): string {
  return value === null ? '—' : numberFormatter.format(value);
}

function formatSignedNumber(value: number | null): string {
  if (value === null) return '—';
  return `${value > 0 ? '+' : ''}${numberFormatter.format(value)}`;
}

function unitCorrectionPercentage(metrics: PerformanceUnitMetrics): number {
  if (metrics.employee_count === 0) return 0;
  return (metrics.correction.count / metrics.employee_count) * 100;
}

export function UnitMetricCells({
  metrics,
  liteView,
}: {
  metrics: PerformanceUnitMetrics;
  liteView: boolean;
}) {
  const statusGapBadge =
    metrics.status_gap_count > 0
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : metrics.status_gap_count < 0
        ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
        : 'border-slate-700/70 bg-slate-800/40 text-slate-400';

  const statusGapCell = (
    <td
      className="px-3 py-3 font-mono tabular-nums"
      title="NKP Akhir Sangat Istimewa dikurangi NKP Perhitungan Sangat Istimewa"
    >
      <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${statusGapBadge}`}>
        {metrics.status_gap_count > 0 ? `+${numberFormatter.format(metrics.status_gap_count)}` : numberFormatter.format(metrics.status_gap_count)}
      </span>
    </td>
  );
  const npkMaximalCountCell = (
    <td
      className="px-3 py-3 font-mono tabular-nums"
      title="Jumlah pegawai dengan NPK tepat 120"
    >
      {numberFormatter.format(metrics.npk_maksimal_count)}
    </td>
  );
  const npkMaximalPercentageCell = (
    <td
      className="px-3 py-3 font-mono tabular-nums"
      title="Persentase pegawai dengan NPK tepat 120 dari jumlah pegawai unit"
    >
      {formatNumber(metrics.npk_maksimal_percentage)}%
    </td>
  );

  if (liteView) {
    return (
      <>
        <td className="px-3 py-3 font-mono tabular-nums">{numberFormatter.format(metrics.employee_count)}</td>
        <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_npk)}</td>
        {npkMaximalPercentageCell}
        <td className="px-3 py-3 font-mono tabular-nums">
          <span className="font-semibold text-slate-100">{numberFormatter.format(metrics.correction.count)}</span>
          <span className="ml-1.5 text-[11px] text-slate-400">
            (<span className="text-emerald-400">+{numberFormatter.format(metrics.correction.positive_count)}</span> /{' '}
            <span className="text-rose-400">−{numberFormatter.format(metrics.correction.negative_count)}</span>)
          </span>
        </td>
        <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(unitCorrectionPercentage(metrics))}%</td>
        <td className="px-3 py-3 font-mono tabular-nums">
          <span>{numberFormatter.format(metrics.nkp_akhir_sangat_istimewa_count)}</span>
          <span className="ml-1 text-[11px] text-slate-400">
            ({formatNumber(metrics.nkp_akhir_sangat_istimewa_percentage)}%)
          </span>
        </td>
        {statusGapCell}
      </>
    );
  }

  return (
    <>
      <td className="px-3 py-3 font-mono tabular-nums">{numberFormatter.format(metrics.employee_count)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_npk)}</td>
      {npkMaximalCountCell}
      {npkMaximalPercentageCell}
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_nhk)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_nkp_awal)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_nko)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.average_nkp_perhitungan)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">
        <span>{numberFormatter.format(metrics.nkp_perhitungan_sangat_istimewa_count)}</span>
        <span className="ml-1 text-[11px] text-slate-400">
          ({formatNumber(metrics.nkp_perhitungan_sangat_istimewa_percentage)}%)
        </span>
      </td>
      <td className="px-3 py-3 font-mono tabular-nums">{numberFormatter.format(metrics.hukdis_count)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{numberFormatter.format(metrics.dampak_pelanggaran_count)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{numberFormatter.format(metrics.dampak_perilaku_count)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">
        <span className="font-semibold text-slate-100">{numberFormatter.format(metrics.correction.count)}</span>
        <span className="ml-1.5 text-[11px] text-slate-400">
          (<span className="text-emerald-400">+{numberFormatter.format(metrics.correction.positive_count)}</span> /{' '}
          <span className="text-rose-400">−{numberFormatter.format(metrics.correction.negative_count)}</span>)
        </span>
      </td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(unitCorrectionPercentage(metrics))}%</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.correction.average)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.correction.maximum)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">{formatNumber(metrics.correction.minimum)}</td>
      <td className="px-3 py-3 font-mono font-semibold tabular-nums text-sky-300">{formatNumber(metrics.average_nkp_akhir)}</td>
      <td className="px-3 py-3 font-mono tabular-nums">
        <span>{numberFormatter.format(metrics.nkp_akhir_sangat_istimewa_count)}</span>
        <span className="ml-1 text-[11px] text-slate-400">
          ({formatNumber(metrics.nkp_akhir_sangat_istimewa_percentage)}%)
        </span>
      </td>
      {statusGapCell}
    </>
  );
}

export function OverviewComparisonDetail({
  comparison,
  previousPeriod,
  label,
  formatValue = formatNumber,
}: {
  comparison?: PerformanceMetricComparison;
  previousPeriod: string;
  label?: string;
  formatValue?: (value: number | null) => string;
}) {
  if (!comparison) return null;
  const isPositive = comparison.delta !== null && comparison.delta > 0;
  const isNegative = comparison.delta !== null && comparison.delta < 0;
  const changeColor = isPositive
    ? 'text-emerald-400'
    : isNegative
      ? 'text-rose-400'
      : 'text-slate-400';
  const arrow = isPositive ? '▲' : isNegative ? '▼' : '•';
  const percentage = comparison.percentage_change === null
    ? ' (—%)'
    : ` (${formatSignedNumber(comparison.percentage_change)}%)`;

  return (
    <p className="mt-1.5 flex flex-wrap items-center gap-1 text-xs text-slate-400">
      <span>
        {label ? `${label} · ` : ''}
        {previousPeriod}: <span className="font-mono text-slate-300">{formatValue(comparison.previous)}</span>
      </span>
      <span className={`inline-flex items-center gap-0.5 font-mono font-semibold ${changeColor}`}>
        <span aria-hidden="true" className="text-[10px]">{arrow}</span>
        <span>Δ {formatSignedNumber(comparison.delta)}{percentage}</span>
      </span>
    </p>
  );
}

export function UnitComparisonButton({
  unit,
  disabled,
  onClick,
}: {
  unit: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`Bandingkan metrik ${unit} dengan periode sebelumnya`}
      title={disabled ? 'Periode sebelumnya tidak tersedia' : 'Bandingkan dengan periode sebelumnya'}
      className="inline-flex size-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-300 transition hover:bg-sky-500/20 hover:text-sky-200 disabled:cursor-not-allowed disabled:opacity-35"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
        <path d="M4 19V5m0 14h16" />
        <path d="M8 15v-3m4 3V7m4 8v-5" />
      </svg>
    </button>
  );
}
