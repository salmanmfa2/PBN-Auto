import { useMemo, useState } from 'react';
import { CHART_PALETTE } from './chartConstants';
import type { PbnDashboardCount } from '../../types';

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeDonutArc(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startAngle: number,
  endAngle: number,
): string {
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  const p1 = polarToCartesian(cx, cy, outerR, startAngle);
  const p2 = polarToCartesian(cx, cy, outerR, endAngle);
  const p3 = polarToCartesian(cx, cy, innerR, endAngle);
  const p4 = polarToCartesian(cx, cy, innerR, startAngle);

  return [
    `M ${p1.x} ${p1.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

interface VerticalColumnChartProps {
  title: string;
  subtitle?: string;
  items: PbnDashboardCount[];
}

export function VerticalColumnChart({ title, subtitle, items }: VerticalColumnChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const hasData = items.length > 0 && items.some((item) => item.count > 0);
  const maxCount = Math.max(1, ...items.map((item) => item.count));

  const svgWidth = 560;
  const svgHeight = 230;
  const padLeft = 36;
  const padRight = 16;
  const padTop = 26;
  const padBottom = 42;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;
  const slotWidth = items.length > 0 ? plotWidth / items.length : plotWidth;
  const barWidth = Math.min(44, Math.max(16, slotWidth * 0.56));

  return (
    <section className="ih-panel flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-100">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>
        {hoveredIndex !== null && items[hoveredIndex] && (
          <span className="rounded-lg border border-sky-500/35 bg-sky-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-sky-200">
            {items[hoveredIndex].label}: {items[hoveredIndex].count.toLocaleString()} ({items[hoveredIndex].percentage}%)
          </span>
        )}
      </div>

      {!hasData ? (
        <p className="py-12 text-center text-sm text-slate-500">No data for the current filters.</p>
      ) : (
        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="h-60 w-full min-w-[380px] select-none"
            role="img"
            aria-label={title}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padTop + plotHeight * (1 - ratio);
              const tickVal = Math.round(maxCount * ratio);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={svgWidth - padRight}
                    y2={y}
                    stroke="currentColor"
                    strokeOpacity={0.1}
                    strokeDasharray={ratio === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3.5}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    {tickVal}
                  </text>
                </g>
              );
            })}

            {items.map((item, idx) => {
              const barHeight = Math.max(2, (item.count / maxCount) * plotHeight);
              const x = padLeft + idx * slotWidth + (slotWidth - barWidth) / 2;
              const y = padTop + plotHeight - barHeight;
              const isHovered = hoveredIndex === idx;

              return (
                <g
                  key={item.label}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barWidth}
                    height={barHeight}
                    rx={6}
                    fill={isHovered ? '#38bdf8' : '#0ea5e9'}
                    fillOpacity={isHovered ? 1 : 0.85}
                  />
                  <text
                    x={x + barWidth / 2}
                    y={y - 6}
                    textAnchor="middle"
                    className="fill-slate-300 font-mono text-[10px] font-semibold"
                  >
                    {item.count.toLocaleString()}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={padTop + plotHeight + 16}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-medium"
                  >
                    {item.label}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y={padTop + plotHeight + 29}
                    textAnchor="middle"
                    className="fill-slate-500 font-mono text-[9px]"
                  >
                    {item.percentage}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

interface DonutDistributionChartProps {
  title: string;
  subtitle?: string;
  items: PbnDashboardCount[];
}

export function DonutDistributionChart({ title, subtitle, items }: DonutDistributionChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const nonZeroItems = useMemo(() => items.filter((item) => item.count > 0), [items]);
  const totalCount = useMemo(
    () => nonZeroItems.reduce((sum, item) => sum + item.count, 0),
    [nonZeroItems],
  );

  const slices = useMemo(() => {
    let cursor = 0;
    return nonZeroItems.map((item, index) => {
      const sweep = totalCount > 0 ? (item.count / totalCount) * 360 : 0;
      const startAngle = cursor;
      const endAngle = cursor + sweep;
      cursor = endAngle;
      return {
        ...item,
        index,
        color: CHART_PALETTE[index % CHART_PALETTE.length],
        startAngle,
        endAngle,
      };
    });
  }, [nonZeroItems, totalCount]);

  const activeSlice = hoveredIndex !== null ? slices[hoveredIndex] ?? null : null;

  return (
    <section className="ih-panel flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="mb-3">
        <h2 className="text-sm font-bold text-slate-100">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
      </div>

      {slices.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500">No data for the current filters.</p>
      ) : (
        <div className="grid items-center gap-5 sm:grid-cols-[190px_minmax(0,1fr)]">
          <div className="relative mx-auto size-44">
            <svg viewBox="0 0 180 180" className="size-full overflow-visible" role="img" aria-label={title}>
              {slices.length === 1 ? (
                <circle
                  cx={90}
                  cy={90}
                  r={66}
                  fill="none"
                  stroke={slices[0].color}
                  strokeWidth={24}
                  onMouseEnter={() => setHoveredIndex(0)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                />
              ) : (
                slices.map((slice) => {
                  const isHovered = hoveredIndex === slice.index;
                  const outerR = isHovered ? 81 : 78;
                  const innerR = 52;
                  return (
                    <path
                      key={slice.label}
                      d={describeDonutArc(90, 90, outerR, innerR, slice.startAngle, slice.endAngle)}
                      fill={slice.color}
                      stroke="rgba(15,23,42,0.75)"
                      strokeWidth={1.5}
                      onMouseEnter={() => setHoveredIndex(slice.index)}
                      onMouseLeave={() => setHoveredIndex(null)}
                      className="cursor-pointer transition-all duration-150"
                    />
                  );
                })
              )}
            </svg>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
              <span className="line-clamp-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {activeSlice ? activeSlice.label : 'Total'}
              </span>
              <span className="mt-0.5 font-mono text-lg font-bold tabular-nums text-slate-100">
                {(activeSlice ? activeSlice.count : totalCount).toLocaleString()}
              </span>
              {activeSlice && (
                <span className="font-mono text-[11px] font-semibold text-sky-300">
                  {activeSlice.percentage}%
                </span>
              )}
            </div>
          </div>

          <ul className="max-h-52 space-y-2 overflow-y-auto pr-1">
            {slices.map((slice) => {
              const isHovered = hoveredIndex === slice.index;
              return (
                <li
                  key={slice.label}
                  onMouseEnter={() => setHoveredIndex(slice.index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition ${
                    isHovered ? 'bg-slate-800/80' : 'hover:bg-slate-800/45'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: slice.color }}
                    />
                    <span className="truncate font-medium text-slate-200">{slice.label}</span>
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-slate-400">
                    <strong className="text-slate-100">{slice.count.toLocaleString()}</strong>{' '}
                    ({slice.percentage}%)
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

interface InteractiveBarCardProps {
  title: string;
  subtitle?: string;
  items: PbnDashboardCount[];
  selectedValues?: string[];
  availableOptions?: string[];
  onToggleValue?: (value: string) => void;
  canCrossFilter?: boolean;
  accentClass?: string;
}

export function InteractiveBarCard({
  title,
  subtitle,
  items,
  selectedValues = [],
  availableOptions,
  onToggleValue,
  canCrossFilter = false,
  accentClass = 'bg-sky-500',
}: InteractiveBarCardProps) {
  const [viewMode, setViewMode] = useState<'chart' | 'table'>('chart');
  const [sortBy, setSortBy] = useState<'count' | 'label'>('count');

  const sortedItems = useMemo(() => {
    const copy = [...items];
    if (sortBy === 'label') {
      return copy.sort((a, b) => a.label.localeCompare(b.label, 'id'));
    }
    return copy.sort((a, b) => b.count - a.count);
  }, [items, sortBy]);

  const largestCount = Math.max(1, ...items.map((item) => item.count));
  const hasData = items.length > 0 && items.some((item) => item.count > 0);

  return (
    <section className="ih-panel flex min-h-80 flex-col rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-100">{title}</h2>
            {selectedValues.length > 0 && (
              <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-sky-300">
                {selectedValues.length} filter
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'count' ? 'label' : 'count'))}
            title="Ubah urutan"
            className="rounded-lg border border-slate-700/80 bg-slate-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800"
          >
            {sortBy === 'count' ? 'Urut: Terbanyak' : 'Urut: A–Z'}
          </button>
          <div className="inline-flex rounded-lg border border-slate-700/80 bg-slate-950/60 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setViewMode('chart')}
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
                viewMode === 'chart' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Grafik
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
                viewMode === 'table' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tabel
            </button>
          </div>
        </div>
      </div>

      {!hasData ? (
        <p className="my-auto py-8 text-center text-sm text-slate-500">No data for the current filters.</p>
      ) : viewMode === 'chart' ? (
        <div className="max-h-72 space-y-2.5 overflow-y-auto pr-1">
          {sortedItems.map((item) => {
            const isFilterable = Boolean(
              canCrossFilter
              && onToggleValue
              && (!availableOptions || availableOptions.includes(item.label)),
            );
            const isSelected = selectedValues.includes(item.label);
            const isDimmed = selectedValues.length > 0 && !isSelected;

            return (
              <div
                key={item.label}
                role={isFilterable ? 'button' : undefined}
                tabIndex={isFilterable ? 0 : undefined}
                onClick={isFilterable ? () => onToggleValue?.(item.label) : undefined}
                onKeyDown={isFilterable ? (event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onToggleValue?.(item.label);
                  }
                } : undefined}
                title={isFilterable ? `Klik untuk filter: ${item.label}` : undefined}
                className={`rounded-xl px-2.5 py-1.5 transition ${
                  isFilterable ? 'cursor-pointer hover:bg-slate-800/60' : ''
                } ${isSelected ? 'bg-sky-500/10 ring-1 ring-sky-500/40' : ''} ${
                  isDimmed ? 'opacity-50' : ''
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 break-words font-medium text-slate-200">
                    {item.label}
                  </span>
                  <span className="shrink-0 font-mono tabular-nums text-slate-400">
                    <strong className="text-slate-100">{item.count.toLocaleString()}</strong>{' '}
                    <span className="text-slate-500">({item.percentage}%)</span>
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-950/90">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isSelected ? 'bg-sky-400' : accentClass
                    }`}
                    style={{ width: `${(item.count / largestCount) * 100}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="max-h-72 overflow-auto rounded-xl border border-slate-800">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="ih-table-head sticky top-0 bg-slate-950 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2">Kategori</th>
                <th className="px-3 py-2 text-right">Jumlah</th>
                <th className="px-3 py-2 text-right">Proporsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {sortedItems.map((item) => (
                <tr key={item.label} className="hover:bg-slate-800/40">
                  <td className="px-3 py-2 font-medium text-slate-200">{item.label}</td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-100">
                    {item.count.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right font-mono tabular-nums text-slate-400">
                    {item.percentage}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
