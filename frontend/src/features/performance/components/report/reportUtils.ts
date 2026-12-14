import type {
  PerformanceMetricComparison,
  PerformanceReportSummaryResponse,
} from '../../api/performanceTypes';

const idNumberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

const idOneDecimalFormatter = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function formatReportNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return idNumberFormatter.format(value);
}

export function formatReportPercent(
  value: number | null | undefined,
  decimals = 1,
): string {
  if (value === null || value === undefined) return '—';
  const formatter = decimals === 1 ? idOneDecimalFormatter : idNumberFormatter;
  return `${formatter.format(value)}%`;
}

export function formatSignedDelta(
  value: number | null | undefined,
  suffix = '',
): { text: string; tone: 'positive' | 'negative' | 'neutral' } {
  if (value === null || value === undefined) {
    return { text: '', tone: 'neutral' };
  }
  if (value === 0) {
    return { text: `0${suffix} vs Q-1`, tone: 'neutral' };
  }
  const sign = value > 0 ? '+' : '−';
  const tone = value > 0 ? 'positive' : 'negative';
  return {
    text: `${sign}${idNumberFormatter.format(Math.abs(value))}${suffix} vs Q-1`,
    tone,
  };
}

export function formatKpiDelta(
  metric: PerformanceMetricComparison | undefined,
  usePercentageChange = false,
): { text: string; tone: 'positive' | 'negative' | 'neutral' } {
  if (!metric) return { text: '', tone: 'neutral' };
  if (usePercentageChange && metric.percentage_change !== null) {
    return formatSignedDelta(metric.percentage_change, '%');
  }
  return formatSignedDelta(metric.delta);
}

export function formatCompactGovernanceDelta(delta: number | null): string {
  if (delta === null) return '';
  if (delta === 0) return ' (0)';
  const sign = delta > 0 ? '+' : '−';
  return ` (${sign}${idNumberFormatter.format(Math.abs(delta))})`;
}

export function deltaToneClass(tone: 'positive' | 'negative' | 'neutral'): string {
  if (tone === 'positive') return 'text-emerald-700';
  if (tone === 'negative') return 'text-rose-700';
  return 'text-slate-500';
}

export interface ReportSlidePlan {
  overflowUnitChart: boolean;
  hasCustomUnits: boolean;
  totalSlides: number;
  unitChartSlideNumber: number;
  customUnitsSlideNumber: number | null;
}

export function getReportSlidePlan(
  summary: PerformanceReportSummaryResponse,
): ReportSlidePlan {
  const overflowUnitChart = summary.unit_sangat_istimewa.length > 24;
  const hasCustomUnits = summary.has_custom_units;
  const totalSlides = 2 + (overflowUnitChart ? 1 : 0) + (hasCustomUnits ? 1 : 0);
  const unitChartSlideNumber = overflowUnitChart ? 3 : 2;
  const customUnitsSlideNumber = hasCustomUnits ? totalSlides : null;
  return {
    overflowUnitChart,
    hasCustomUnits,
    totalSlides,
    unitChartSlideNumber,
    customUnitsSlideNumber,
  };
}
