import { useMemo, useState } from 'react';
import {
  classifyStatus,
  computeMetric,
  getSchemeLabels,
  STATUS_COLORS,
  type AbkThresholdScheme,
  type HorizonMode,
  type StandardMode,
} from '../../../../components/insight/abkMapHelpers';
import { FullScreenSheet } from '../../../../components/mobile/FullScreenSheet';
import type { PbnAbkUnitItem } from '../../../../types';
import { formatGap } from '../simulationUtils';

interface MobileUnitPickerSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  units: PbnAbkUnitItem[];
  excludeUnitName?: string | null;
  selectedUnitId?: number | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
  onSelect: (unit: PbnAbkUnitItem) => void;
}

export function MobileUnitPickerSheet({
  isOpen,
  onClose,
  title = 'Pilih Unit Tujuan',
  units,
  excludeUnitName,
  selectedUnitId,
  mode,
  horizon,
  scheme,
  onSelect,
}: MobileUnitPickerSheetProps) {
  const [query, setQuery] = useState('');
  const schemeLabels = useMemo(() => getSchemeLabels(scheme), [scheme]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return units.filter((u) => {
      if (excludeUnitName && u.unit_name.toLowerCase() === excludeUnitName.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return [u.unit_name, u.kode_unit, u.kelas, u.provinsi]
        .some((field) => field?.toLowerCase().includes(q));
    });
  }, [units, excludeUnitName, query]);

  return (
    <FullScreenSheet
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={`${filtered.length} unit tersedia (${mode === 'total' ? 'Total' : 'Staf'})`}
    >
      <div className="space-y-3">
        <input
          type="search"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari nama unit, kode, kelas, atau provinsi…"
          aria-label="Cari unit tujuan"
          className="input w-full py-2.5 text-sm"
        />

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            Unit tujuan tidak ditemukan.
          </p>
        ) : (
          <div className="space-y-2">
            {filtered.slice(0, 80).map((u) => {
              const m = computeMetric(u, mode, horizon);
              const statusKey = classifyStatus(m.bezetting, m.standard, m.pct, scheme);
              const statusColor = STATUS_COLORS[statusKey];
              const isSelected = selectedUnitId === u.id;

              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    onSelect(u);
                    setQuery('');
                    onClose();
                  }}
                  className={`mobile-card flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                    isSelected
                      ? 'border-sky-400 bg-sky-500/15 ring-1 ring-sky-400/40'
                      : 'border-slate-800 bg-slate-900/75 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-100">{u.unit_name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {[u.kode_unit, u.kelas || u.unit_type, u.provinsi].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <span
                      className="inline-flex rounded-full px-2 py-0.5 font-sans text-[10px] font-bold"
                      style={{ backgroundColor: `${statusColor}22`, color: statusColor }}
                    >
                      {schemeLabels[statusKey]} ({formatGap(m.gap)})
                    </span>
                    <p className="mt-1 text-[11px] text-slate-300">
                      {m.bezetting}/{m.standard ?? '—'} {m.pct !== null ? `(${m.pct}%)` : ''}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </FullScreenSheet>
  );
}
