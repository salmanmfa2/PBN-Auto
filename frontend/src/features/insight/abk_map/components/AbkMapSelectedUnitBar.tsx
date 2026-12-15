import type { PbnAbkUnitItem } from '../../../../types';
import {
  classifyZona,
  ZONA_BADGE_CLASSES,
  ZONA_LABELS,
  type StandardMode,
} from '../../../../components/insight/abkMapHelpers';

interface AbkMapSelectedUnitBarProps {
  isMobile: boolean;
  selectedUnit: PbnAbkUnitItem | null;
  mode: StandardMode;
  canManageStandards: boolean;
  togglingUnitId: number | null;
  onToggleUnitActive: (unit: PbnAbkUnitItem) => void;
}

export function AbkMapSelectedUnitBar({
  isMobile,
  selectedUnit,
  mode,
  canManageStandards,
  togglingUnitId,
  onToggleUnitActive,
}: AbkMapSelectedUnitBarProps) {
  if (!isMobile && selectedUnit) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs">
        <div>
          <p className="font-bold text-slate-100">
            {selectedUnit.kode_unit ? `[${selectedUnit.kode_unit}] ` : ''}
            {selectedUnit.unit_name}
            <span
              className={`ml-2 inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                ZONA_BADGE_CLASSES[classifyZona(selectedUnit.zona)]
              }`}
            >
              {ZONA_LABELS[classifyZona(selectedUnit.zona)]}
            </span>
            {selectedUnit.is_active === false && (
              <span className="ml-2 rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
                Nonaktif
              </span>
            )}
          </p>
          <p className="text-[11px] text-slate-300">
            {selectedUnit.unit_type ?? 'Unit'} {selectedUnit.kelas ? `(${selectedUnit.kelas})` : ''} · {selectedUnit.provinsi ?? '—'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 font-mono text-[11px]">
          <div>
            <span className="text-slate-400">Total: </span>
            <strong className="text-slate-100">
              {selectedUnit.total_bezetting} / {selectedUnit.total_standard ?? '—'}
            </strong>
            {selectedUnit.total_fulfillment_pct !== null && (
              <span className="ml-1 text-sky-300">({selectedUnit.total_fulfillment_pct}%)</span>
            )}
          </div>
          <div>
            <span className="text-slate-400">Staf: </span>
            <strong className="text-slate-100">
              {selectedUnit.staff_bezetting} / {selectedUnit.staff_standard ?? '—'}
            </strong>
            {selectedUnit.staff_fulfillment_pct !== null && (
              <span className="ml-1 text-emerald-300">({selectedUnit.staff_fulfillment_pct}%)</span>
            )}
          </div>
          <div>
            <span className="text-slate-400">Pensiun 1 Th: </span>
            <strong className="text-amber-300">
              {mode === 'total' ? selectedUnit.retiring_1y_total : selectedUnit.retiring_1y_staff}
            </strong>
          </div>
          {canManageStandards && (
            <button
              type="button"
              disabled={togglingUnitId === selectedUnit.id}
              onClick={() => onToggleUnitActive(selectedUnit)}
              className={`rounded-lg border px-2.5 py-1 font-sans text-[11px] font-semibold transition disabled:opacity-50 ${
                selectedUnit.is_active === false
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
              }`}
            >
              {togglingUnitId === selectedUnit.id
                ? 'Menyimpan…'
                : selectedUnit.is_active === false
                  ? 'Aktifkan Unit'
                  : 'Nonaktifkan Unit'}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <p className="mt-2.5 text-[11px] text-slate-400">
      {isMobile
        ? 'Ketuk titik unit kerja untuk detail. Gunakan "Aktifkan Geser/Zoom Peta" untuk menggeser/memperbesar peta.'
        : 'Scroll untuk zoom, drag untuk geser peta, atau klik titik unit kerja untuk melihat detail & relasi Kanwil–KPPN.'}
    </p>
  );
}
