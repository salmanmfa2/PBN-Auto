import type { PbnAbkUnitItem } from '../../../../types';
import { ResponsiveDataView } from '../../../../components/mobile/ResponsiveDataView';
import type {
  HorizonMode,
  StandardMode,
  StatusFilter,
  StatusKey,
  ThresholdScheme,
  UnitSortMode,
} from '../../../../components/insight/abkMapHelpers';
import { MobileAbkUnitCards } from '../../components/MobileAbkUnitCards';
import { AbkMapUnitTableRow } from './AbkMapUnitTableRow';

interface AbkMapUnitListProps {
  filteredUnits: PbnAbkUnitItem[];
  inactiveCount: number;
  selectedUnitId: number | null;
  onSelectUnit: (unitId: number) => void;
  search: string;
  onChangeSearch: (value: string) => void;
  statusFilter: StatusFilter;
  onChangeStatusFilter: (value: StatusFilter) => void;
  sortMode: UnitSortMode;
  onSetTemplateSort: () => void;
  onToggleMetricSort: () => void;
  showInactive: boolean;
  onChangeShowInactive: (checked: boolean) => void;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: ThresholdScheme;
  isZonaMode: boolean;
  schemeLabels: Record<StatusKey, string>;
  isMobile: boolean;
  unitViewMode: 'cards' | 'table';
  onChangeUnitViewMode: (mode: 'cards' | 'table') => void;
}

export function AbkMapUnitList({
  filteredUnits,
  inactiveCount,
  selectedUnitId,
  onSelectUnit,
  search,
  onChangeSearch,
  statusFilter,
  onChangeStatusFilter,
  sortMode,
  onSetTemplateSort,
  onToggleMetricSort,
  showInactive,
  onChangeShowInactive,
  mode,
  horizon,
  scheme,
  isZonaMode,
  schemeLabels,
  isMobile,
  unitViewMode,
  onChangeUnitViewMode,
}: AbkMapUnitListProps) {
  const renderUnitTable = () => (
    <table className="w-full border-collapse text-left text-xs">
      <thead className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/95 text-[10px] uppercase tracking-wider text-slate-400">
        <tr>
          <th className="px-3 py-2 font-semibold">
            <button
              type="button"
              onClick={onSetTemplateSort}
              className="inline-flex items-center gap-1 hover:text-slate-200"
              title="Urutkan sesuai urutan template"
            >
              <span>Unit Kerja</span>
              {sortMode === 'template' && <span className="text-sky-400">↑</span>}
            </button>
          </th>
          {isZonaMode ? (
            <>
              <th className="px-2 py-2 text-right font-semibold">Bezetting</th>
              <th className="px-3 py-2 text-right font-semibold">
                <button
                  type="button"
                  onClick={onToggleMetricSort}
                  className="inline-flex items-center gap-1 hover:text-slate-200"
                  title="Urutkan berdasarkan Zona"
                >
                  <span>Zona</span>
                  {sortMode !== 'template' && (
                    <span className="text-sky-400">{sortMode === 'pct_desc' ? '↓' : '↑'}</span>
                  )}
                </button>
              </th>
            </>
          ) : (
            <>
              <th className="px-2 py-2 text-right font-semibold">Bez/ABK</th>
              <th
                className="px-2 py-2 text-right font-semibold"
                title="Selisih pegawai terhadap standar 100% (Bezetting - ABK)"
              >
                +/-
              </th>
              <th className="px-3 py-2 text-right font-semibold">
                <button
                  type="button"
                  onClick={onToggleMetricSort}
                  className="inline-flex items-center gap-1 hover:text-slate-200"
                  title="Urutkan berdasarkan persentase"
                >
                  <span>%</span>
                  {sortMode !== 'template' && (
                    <span className="text-sky-400">{sortMode === 'pct_desc' ? '↓' : '↑'}</span>
                  )}
                </button>
              </th>
            </>
          )}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-800/60">
        {filteredUnits.map((unit) => (
          <AbkMapUnitTableRow
            key={unit.id}
            unit={unit}
            isSelected={unit.id === selectedUnitId}
            onSelect={onSelectUnit}
            mode={mode}
            horizon={horizon}
            scheme={scheme}
            isZonaMode={isZonaMode}
            schemeLabels={schemeLabels}
          />
        ))}
        {filteredUnits.length === 0 && (
          <tr>
            <td colSpan={isZonaMode ? 3 : 4} className="px-4 py-8 text-center text-xs text-slate-500">
              Tidak ada unit kerja yang cocok.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );

  return (
    <div className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/50 md:max-h-[450px]">
      <div className="space-y-2 border-b border-slate-800 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => onChangeSearch(e.target.value)}
            placeholder="Cari unit, kode, provinsi…"
            className="input min-w-0 flex-1 py-1.5 text-xs"
          />
          {!isZonaMode && (
            <select
              aria-label="Filter status unit"
              value={statusFilter}
              onChange={(e) => onChangeStatusFilter(e.target.value as StatusFilter)}
              className="input w-auto py-1.5 pl-2 pr-6 text-xs"
            >
              <option value="all">Semua Status</option>
              <option value="under">{schemeLabels.under}</option>
              <option value="ideal">{schemeLabels.ideal}</option>
              <option value="over">{schemeLabels.over}</option>
              <option value="unset">{schemeLabels.unset}</option>
            </select>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/70 p-0.5" role="group" aria-label="Urutan daftar unit">
            <button
              type="button"
              aria-pressed={sortMode === 'template'}
              onClick={onSetTemplateSort}
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
                sortMode === 'template' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Urutan Template
            </button>
            <button
              type="button"
              aria-pressed={sortMode !== 'template'}
              onClick={onToggleMetricSort}
              className={`rounded-md px-2 py-0.5 font-semibold transition ${
                sortMode !== 'template' ? 'bg-sky-500 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {isZonaMode ? 'Zona' : '%'} {sortMode === 'pct_desc' ? '↓' : '↑'}
            </button>
          </div>
          <label className="flex cursor-pointer items-center gap-1.5 text-slate-300">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(e) => onChangeShowInactive(e.target.checked)}
              className="accent-sky-400"
            />
            <span>Nonaktif ({inactiveCount})</span>
          </label>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {isMobile ? (
          <div className="p-2.5">
            <ResponsiveDataView
              mode={unitViewMode}
              onChangeMode={onChangeUnitViewMode}
              countLabel={`${filteredUnits.length} unit`}
              cardContent={(
                <MobileAbkUnitCards
                  units={filteredUnits}
                  mode={mode}
                  horizon={horizon}
                  scheme={scheme}
                  isZonaMode={isZonaMode}
                  schemeLabels={schemeLabels}
                  selectedUnitId={selectedUnitId}
                  onSelectUnit={onSelectUnit}
                />
              )}
              tableContent={<div className="overflow-x-auto">{renderUnitTable()}</div>}
            />
          </div>
        ) : (
          renderUnitTable()
        )}
      </div>
    </div>
  );
}
