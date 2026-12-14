import {
  classifyStatus,
  classifyZona,
  computeMetric,
  type HorizonMode,
  type StandardMode,
  STATUS_COLORS,
  type ThresholdScheme,
  ZONA_BADGE_CLASSES,
  ZONA_LABELS,
} from '../../../components/insight/abkMapHelpers';
import type { PbnAbkUnitItem } from '../../../types';

interface MobileAbkUnitCardsProps {
  units: PbnAbkUnitItem[];
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
  schemeLabels: Record<'under' | 'ideal' | 'over' | 'unset', string>;
  selectedUnitId: number | null;
  onSelectUnit: (unitId: number) => void;
}

export function MobileAbkUnitCards({
  units,
  mode,
  horizon,
  scheme,
  isZonaMode,
  schemeLabels,
  selectedUnitId,
  onSelectUnit,
}: MobileAbkUnitCardsProps) {
  if (units.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-800 px-4 py-8 text-center text-xs text-slate-500">
        Tidak ada unit kerja yang cocok.
      </div>
    );
  }

  return (
    <div className="space-y-2.5 p-2.5">
      {units.map((unit) => {
        const isUnitActive = unit.is_active !== false;
        const m = computeMetric(unit, mode, horizon);
        const statusKey = classifyStatus(m.bezetting, m.standard, m.pct, scheme);
        const zonaKey = classifyZona(unit.zona);
        const color = isUnitActive ? STATUS_COLORS[statusKey] : '#64748b';
        const isSelected = unit.id === selectedUnitId;

        return (
          <button
            key={unit.id}
            type="button"
            onClick={() => onSelectUnit(unit.id)}
            className={`mobile-card w-full rounded-xl border p-3 text-left transition ${
              isSelected
                ? 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40'
                : 'border-slate-800 bg-slate-900/70 hover:bg-slate-800/70'
            } ${!isUnitActive ? 'opacity-70' : ''}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-100">{unit.unit_name}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">
                  {[unit.kode_unit, unit.provinsi].filter(Boolean).join(' · ') || '—'}
                </p>
              </div>
              {isZonaMode ? (
                <span
                  className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                    isUnitActive
                      ? ZONA_BADGE_CLASSES[zonaKey]
                      : 'border-slate-700 bg-slate-800 text-slate-400'
                  }`}
                >
                  {isUnitActive ? ZONA_LABELS[zonaKey] : 'Nonaktif'}
                </span>
              ) : (
                <span className="shrink-0 font-mono text-sm font-bold" style={{ color }}>
                  {m.pct !== null ? `${m.pct}%` : '—'}
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-[11px]">
              <span className="font-mono text-slate-300">
                Bez/ABK: <strong>{m.bezetting} / {m.standard ?? '—'}</strong>
              </span>
              {!isZonaMode && (
                <span
                  className={`font-mono font-semibold ${
                    m.gap === null
                      ? 'text-slate-500'
                      : m.gap > 0
                        ? 'text-emerald-400'
                        : m.gap < 0
                          ? 'text-rose-400'
                          : 'text-amber-300'
                  }`}
                >
                  Gap {m.gap === null ? '—' : m.gap > 0 ? `+${m.gap}` : `${m.gap}`} · {isUnitActive ? schemeLabels[statusKey] : 'Nonaktif'}
                </span>
              )}
            </div>
          </button>
        );
      })}
    </div>
  );
}
