import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import type { PerformanceOverviewUnitNpkMaksimal } from '../../features/performance/api/performanceTypes';
import { formatShortUnitEselonIILabel } from './PerformanceVisuals';

const numberFormatter = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

type UnitRanking = PerformanceOverviewUnitNpkMaksimal;

function sortByPercentage(
  units: UnitRanking[],
  direction: 'asc' | 'desc',
): UnitRanking[] {
  const factor = direction === 'asc' ? 1 : -1;
  return [...units].sort((left, right) => (
    (left.npk_maksimal_percentage - right.npk_maksimal_percentage) * factor
    || (left.npk_maksimal_count - right.npk_maksimal_count) * factor
    || left.label.localeCompare(right.label, 'id', { sensitivity: 'base' })
  ));
}

function RankingList({
  title,
  description,
  units,
  tone,
  emptyMessage,
}: {
  title: string;
  description: string;
  units: UnitRanking[];
  tone: 'top' | 'lowest';
  emptyMessage: string;
}) {
  const titleClass = tone === 'top' ? 'text-emerald-300' : 'text-amber-300';
  const barClass = tone === 'top' ? 'bg-emerald-400/70' : 'bg-amber-400/70';
  const rankClass = tone === 'top'
    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
    : 'border-amber-500/30 bg-amber-500/10 text-amber-300';

  return (
    <section className="rounded-2xl border border-slate-700/80 bg-slate-950/45 p-4">
      <h3 className={`text-sm font-bold ${titleClass}`}>{title}</h3>
      <p className="mt-0.5 text-[11px] leading-relaxed text-slate-400">{description}</p>
      {units.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-xs text-slate-400">
          {emptyMessage}
        </p>
      ) : (
        <ol className="mt-3 space-y-2">
          {units.map((unit, index) => (
            <li
              key={`${tone}-${unit.label}`}
              className="flex items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2.5"
            >
              <span className={`flex size-6 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-semibold ${rankClass}`}>
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p
                  className="truncate text-xs font-medium text-slate-100"
                  title={unit.label}
                >
                  {formatShortUnitEselonIILabel(unit.label)}
                </p>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full ${barClass}`}
                    style={{ width: `${Math.min(100, Math.max(0, unit.npk_maksimal_percentage))}%` }}
                  />
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-mono text-sm font-bold tabular-nums text-slate-100">
                  {numberFormatter.format(unit.npk_maksimal_percentage)}%
                </p>
                <p className="font-mono text-[10px] text-slate-400">
                  {numberFormatter.format(unit.npk_maksimal_count)} / {numberFormatter.format(unit.employee_count)} pegawai
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function NpkMaksimalUnitsDialog({
  units,
  period,
  onClose,
}: {
  units: UnitRanking[];
  period: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const topUnits = sortByPercentage(units, 'desc').slice(0, 5);
  const lowestUnits = sortByPercentage(
    units.filter((unit) => unit.npk_maksimal_percentage > 0),
    'asc',
  ).slice(0, 5);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="npk-maksimal-ranking-title"
        className="w-full max-w-5xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
      >
        <header className="mb-4 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="npk-maksimal-ranking-title" className="text-lg font-bold text-slate-100">
                Peringkat NPK Maksimal per Unit Eselon II
              </h2>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300">
                {period}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Persentase pegawai dengan NPK tepat 120 terhadap total pegawai unit, mengikuti filter yang aktif.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peringkat NPK Maksimal"
            className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white"
          >
            ×
          </button>
        </header>
        <div className="grid gap-4 md:grid-cols-2">
          <RankingList
            title="Top 5 Unit"
            description="Persentase NPK Maksimal tertinggi."
            units={topUnits}
            tone="top"
            emptyMessage="Tidak ada unit pada filter ini."
          />
          <RankingList
            title="Lowest 5 Unit"
            description="Persentase NPK Maksimal terendah (di atas 0%)."
            units={lowestUnits}
            tone="lowest"
            emptyMessage="Tidak ada unit dengan NPK Maksimal di atas 0% pada filter ini."
          />
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
          Unit tanpa pegawai tidak ditampilkan. Daftar terendah hanya memuat unit dengan
          persentase di atas 0%.
        </p>
      </section>
    </div>,
    document.body,
  );
}
