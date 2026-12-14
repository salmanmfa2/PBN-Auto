import {
  classifyStatus,
  classifyZona,
  computeMetric,
  type HorizonMode,
  type StandardMode,
  type ThresholdScheme,
  ZONA_BADGE_CLASSES,
  ZONA_LABELS,
} from '../../../components/insight/abkMapHelpers';
import { BottomSheet } from '../../../components/mobile/BottomSheet';
import type { PbnAbkUnitItem } from '../../../types';

interface MobileAbkUnitSheetProps {
  unit: PbnAbkUnitItem | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
  schemeLabels: Record<'under' | 'ideal' | 'over' | 'unset', string>;
  canManageStandards: boolean;
  togglingUnitId: number | null;
  onToggleUnitActive: (unit: PbnAbkUnitItem) => void;
  onClose: () => void;
}

export function MobileAbkUnitSheet({
  unit,
  mode,
  horizon,
  scheme,
  isZonaMode,
  schemeLabels,
  canManageStandards,
  togglingUnitId,
  onToggleUnitActive,
  onClose,
}: MobileAbkUnitSheetProps) {
  if (!unit) return null;

  const metric = computeMetric(unit, mode, horizon);
  const statusKey = classifyStatus(metric.bezetting, metric.standard, metric.pct, scheme);
  const zonaKey = classifyZona(unit.zona);
  const retiringCount = mode === 'total' ? unit.retiring_1y_total : unit.retiring_1y_staff;

  return (
    <BottomSheet
      isOpen={Boolean(unit)}
      onClose={onClose}
      title={unit.kode_unit ? `[${unit.kode_unit}] ${unit.unit_name}` : unit.unit_name}
      subtitle={`${unit.unit_type ?? 'Unit'} ${unit.kelas ? `(${unit.kelas})` : ''} · ${unit.provinsi ?? '—'}`}
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${ZONA_BADGE_CLASSES[zonaKey]}`}
          >
            {ZONA_LABELS[zonaKey]}
          </span>
          {!isZonaMode && (
            <span className="mobile-pill inline-flex rounded-full border border-sky-500/35 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-200">
              {schemeLabels[statusKey]}
            </span>
          )}
          {unit.is_active === false && (
            <span className="rounded-full border border-slate-600 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              Nonaktif
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 font-mono">
          <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-sans text-[11px] text-slate-400">Total Pegawai</p>
            <p className="mt-1 text-base font-bold text-slate-100">
              {unit.total_bezetting} / {unit.total_standard ?? '—'}
            </p>
            {unit.total_fulfillment_pct !== null && (
              <p className="text-[11px] text-sky-300">{unit.total_fulfillment_pct}%</p>
            )}
          </div>
          <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-sans text-[11px] text-slate-400">Staf (Es. 5–10)</p>
            <p className="mt-1 text-base font-bold text-slate-100">
              {unit.staff_bezetting} / {unit.staff_standard ?? '—'}
            </p>
            {unit.staff_fulfillment_pct !== null && (
              <p className="text-[11px] text-emerald-300">{unit.staff_fulfillment_pct}%</p>
            )}
          </div>
          <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-sans text-[11px] text-slate-400">Gap ({mode === 'total' ? 'Total' : 'Staf'})</p>
            <p
              className={`mt-1 text-base font-bold ${
                metric.gap === null
                  ? 'text-slate-400'
                  : metric.gap > 0
                    ? 'text-emerald-300'
                    : metric.gap < 0
                      ? 'text-rose-300'
                      : 'text-amber-300'
              }`}
            >
              {metric.gap === null ? '—' : metric.gap > 0 ? `+${metric.gap}` : `${metric.gap}`}
            </p>
          </div>
          <div className="mobile-subcard rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="font-sans text-[11px] text-slate-400">Pensiun 1 Tahun</p>
            <p className="mt-1 text-base font-bold text-amber-300">{retiringCount}</p>
          </div>
        </div>

        {canManageStandards && (
          <button
            type="button"
            disabled={togglingUnitId === unit.id}
            onClick={() => onToggleUnitActive(unit)}
            className={`min-h-[44px] w-full rounded-xl border px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50 ${
              unit.is_active === false
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            {togglingUnitId === unit.id
              ? 'Menyimpan…'
              : unit.is_active === false
                ? 'Aktifkan Unit'
                : 'Nonaktifkan Unit'}
          </button>
        )}
      </div>
    </BottomSheet>
  );
}
