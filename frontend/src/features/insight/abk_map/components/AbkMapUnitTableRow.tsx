import type { PbnAbkUnitItem } from '../../../../types';
import {
  classifyStatus,
  classifyZona,
  computeMetric,
  STATUS_COLORS,
  ZONA_BADGE_CLASSES,
  ZONA_LABELS,
  type HorizonMode,
  type StandardMode,
  type StatusKey,
  type ThresholdScheme,
} from '../../../../components/insight/abkMapHelpers';

interface AbkMapUnitTableRowProps {
  unit: PbnAbkUnitItem;
  isSelected: boolean;
  onSelect: (unitId: number) => void;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
  schemeLabels: Record<StatusKey, string>;
}

export function AbkMapUnitTableRow({
  unit,
  isSelected,
  onSelect,
  mode,
  horizon,
  scheme,
  isZonaMode,
  schemeLabels,
}: AbkMapUnitTableRowProps) {
  const isUnitActive = unit.is_active !== false;
  const m = computeMetric(unit, mode, horizon);
  const statusKey = classifyStatus(m.bezetting, m.standard, m.pct, scheme);
  const zonaKey = classifyZona(unit.zona);
  const color = isUnitActive ? STATUS_COLORS[statusKey] : '#64748b';

  return (
    <tr
      className={`transition hover:bg-slate-800/50 ${
        isSelected ? 'bg-sky-500/15' : ''
      } ${!isUnitActive ? 'opacity-65' : ''}`}
    >
      <td className="max-w-[165px] px-3 py-2">
        <button
          type="button"
          onClick={() => onSelect(unit.id)}
          className="w-full text-left"
        >
          <p className="truncate font-semibold text-slate-100" title={unit.unit_name}>
            {unit.unit_name}
            {!isUnitActive && (
              <span className="ml-1.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-400">
                Nonaktif
              </span>
            )}
          </p>
          <p className="truncate text-[11px] text-slate-400">
            {isZonaMode
              ? `${unit.kode_unit ?? '—'} · ${unit.provinsi ?? '—'}`
              : `${unit.kode_unit ?? '—'} · ${unit.provinsi ?? '—'} · ${isUnitActive ? schemeLabels[statusKey] : 'Nonaktif'}${unit.zona ? ` · Zona ${unit.zona}` : ''}`}
          </p>
        </button>
      </td>
      {isZonaMode ? (
        <>
          <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] text-slate-300">
            {m.bezetting}
          </td>
          <td className="whitespace-nowrap px-3 py-2 text-right">
            <span
              className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                isUnitActive
                  ? ZONA_BADGE_CLASSES[zonaKey]
                  : 'border-slate-700 bg-slate-800 text-slate-400'
              }`}
            >
              {isUnitActive ? ZONA_LABELS[zonaKey] : 'Nonaktif'}
            </span>
          </td>
        </>
      ) : (
        <>
          <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] text-slate-300">
            {m.bezetting} / {m.standard ?? '—'}
          </td>
          <td
            className={`whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] font-semibold ${
              m.gap === null
                ? 'text-slate-500'
                : m.gap > 0
                  ? 'text-emerald-400'
                  : m.gap < 0
                    ? 'text-rose-400'
                    : 'text-amber-300'
            }`}
          >
            {m.gap === null ? '—' : m.gap > 0 ? `+${m.gap}` : `${m.gap}`}
          </td>
          <td className="whitespace-nowrap px-3 py-2 text-right font-mono font-bold" style={{ color }}>
            {m.pct !== null ? `${m.pct}%` : '—'}
          </td>
        </>
      )}
    </tr>
  );
}
