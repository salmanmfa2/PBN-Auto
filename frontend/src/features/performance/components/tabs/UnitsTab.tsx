import type { ReactNode } from 'react';
import { Spinner } from '../../../../components/Spinner';
import { PerformanceStaleOverlay } from '../../../../components/performance/PerformanceDataStatus';
import type { PerformanceDashboardResponse } from '../../api/performanceTypes';
import type {
  UnitColumnDefinition,
  UnitColumnWidths,
  UnitSortKey,
  UnitSortState,
} from '../../utils/performanceConstants';
import { isSortableUnitColumn } from '../../utils/unitHierarchy';
import { MobileUnitCardList } from '../mobile/MobileUnitCardList';
import { UnitsTabToolbar } from './UnitsTabToolbar';
import { UnitsTableRows } from './UnitsTableRows';

interface UnitsTabProps {
  isMobile: boolean;
  analysis: PerformanceDashboardResponse | null;
  isLoading: boolean;
  isDashboardRefreshing: boolean;
  selectedUnitEselon: string[];
  unitSearch: string;
  isUnitLiteView: boolean;
  unitExportBusy: boolean;
  unitExportError: string | null;
  unitColumnWidthError: string | null;
  visibleUnitColumns: UnitColumnDefinition[];
  visibleUnitColumnWidths: UnitColumnWidths;
  visibleUnitTableWidth: number;
  unitSort: UnitSortState;
  searchedUnits: PerformanceDashboardResponse['units'];
  setUnitTableElement: (el: HTMLDivElement | null) => void;
  isUnitExpanded: (key: string) => boolean;
  onChangeSelectedUnitEselon: (values: string[]) => void;
  onChangeUnitSearch: (value: string) => void;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onOpenDatasetComparison: () => void;
  onExportUnitAnalysis: () => void;
  onSortColumn: (key: UnitSortKey) => void;
  onSelectSortKey: (key: string) => void;
  onToggleUnitExpanded: (key: string) => void;
  onOpenUnitComparison: (target: {
    label: string;
    unitEselonII: string;
    unitEselonIII?: string;
    unitEselonIV?: string;
  }) => void;
  renderResizeHandle: (column: UnitColumnDefinition) => ReactNode;
}

export function UnitsTab({
  isMobile,
  analysis,
  isLoading,
  isDashboardRefreshing,
  selectedUnitEselon,
  unitSearch,
  isUnitLiteView,
  unitExportBusy,
  unitExportError,
  unitColumnWidthError,
  visibleUnitColumns,
  visibleUnitColumnWidths,
  visibleUnitTableWidth,
  unitSort,
  searchedUnits,
  setUnitTableElement,
  isUnitExpanded,
  onChangeSelectedUnitEselon,
  onChangeUnitSearch,
  onToggleLiteView,
  onResetColumnWidths,
  onOpenDatasetComparison,
  onExportUnitAnalysis,
  onSortColumn,
  onSelectSortKey,
  onToggleUnitExpanded,
  onOpenUnitComparison,
  renderResizeHandle,
}: UnitsTabProps) {
  const tableEl = analysis?.dataset ? (
    <div
      ref={setUnitTableElement}
      role="region"
      aria-label="Tabel analisis berdasarkan Unit Eselon II"
      tabIndex={0}
      className="mt-5 max-h-[70vh] overflow-auto overscroll-contain rounded-xl border border-slate-700"
    >
      <table className="text-left text-xs" style={{ width: visibleUnitTableWidth, tableLayout: 'fixed' }}>
        <colgroup>
          {visibleUnitColumns.map((column) => (
            <col key={column.key} style={{ width: visibleUnitColumnWidths[column.key] }} />
          ))}
        </colgroup>
        <thead className="perf-table-head sticky top-0 z-20 bg-slate-900/95 text-[11px] uppercase tracking-wider text-slate-300 backdrop-blur-xs">
          <tr>
            {visibleUnitColumns.map((column) => (
              <th
                key={column.key}
                aria-sort={
                  isSortableUnitColumn(column) && unitSort?.key === column.key
                    ? unitSort.direction === 'asc' ? 'ascending' : 'descending'
                    : 'none'
                }
                className={`relative px-3 py-3.5 ${column.key === 'unit' ? 'perf-table-head sticky left-0 z-10 bg-slate-900' : ''}`}
              >
                {isSortableUnitColumn(column) ? (
                  <button
                    type="button"
                    onClick={() => onSortColumn(column.key)}
                    className="inline-flex items-center gap-1 text-left font-semibold hover:text-white"
                    aria-label={`Urutkan berdasarkan ${column.label}`}
                  >
                    {column.label}
                    <span aria-hidden="true" className="text-sky-300">
                      {unitSort?.key === column.key ? (unitSort.direction === 'asc' ? '↑' : '↓') : '↕'}
                    </span>
                  </button>
                ) : column.label}
                {renderResizeHandle(column)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800">
          {searchedUnits.length === 0 ? (
            <tr>
              <td colSpan={visibleUnitColumns.length} className="px-3 py-8 text-center text-slate-400">
                {unitSearch.trim() ? 'Tidak ada unit yang cocok dengan pencarian.' : 'Tidak ada unit untuk ditampilkan.'}
              </td>
            </tr>
          ) : (
            <UnitsTableRows
              units={searchedUnits}
              liteView={isUnitLiteView}
              hasPreviousPeriod={Boolean(analysis.previous_period)}
              isUnitExpanded={isUnitExpanded}
              onToggleUnitExpanded={onToggleUnitExpanded}
              onOpenComparison={onOpenUnitComparison}
            />
          )}
        </tbody>
      </table>
    </div>
  ) : null;

  return (
    <section
      id="performance-panel-units"
      role="tabpanel"
      aria-labelledby="performance-tab-units"
      className="perf-panel relative rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
      aria-busy={isLoading || isDashboardRefreshing}
    >
      {isDashboardRefreshing && analysis && (
        <PerformanceStaleOverlay label="Menghitung ulang data…" />
      )}
      {!isMobile && (
        <UnitsTabToolbar
          eselonOptions={analysis?.unit_eselon_options ?? []}
          selectedUnitEselon={selectedUnitEselon}
          unitSearch={unitSearch}
          isUnitLiteView={isUnitLiteView}
          hasPreviousPeriod={Boolean(analysis?.previous_period)}
          hasComparisonData={Boolean(analysis && Object.keys(analysis.overview_comparison).length > 0)}
          hasDataset={Boolean(analysis?.dataset)}
          unitExportBusy={unitExportBusy}
          onChangeSelectedUnitEselon={onChangeSelectedUnitEselon}
          onChangeUnitSearch={onChangeUnitSearch}
          onToggleLiteView={onToggleLiteView}
          onResetColumnWidths={onResetColumnWidths}
          onOpenDatasetComparison={onOpenDatasetComparison}
          onExportUnitAnalysis={onExportUnitAnalysis}
        />
      )}
      {unitExportError && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{unitExportError}</p>}
      {unitColumnWidthError && <p role="alert" className="mt-3 break-words text-sm text-rose-300">{unitColumnWidthError}</p>}
      {isLoading && !analysis ? (
        <div className="flex justify-center p-12"><Spinner label="Memuat analisis unit…" /></div>
      ) : !analysis?.dataset ? (
        <p className="perf-subpanel mt-5 rounded-xl border border-slate-700 bg-slate-950/50 p-5 text-sm text-slate-400">
          Belum ada dataset kinerja yang diunggah.
        </p>
      ) : isMobile ? (
        <MobileUnitCardList
          units={searchedUnits}
          eselonOptions={analysis.unit_eselon_options}
          selectedEselon={selectedUnitEselon}
          onChangeEselon={onChangeSelectedUnitEselon}
          unitSearch={unitSearch}
          onChangeSearch={onChangeUnitSearch}
          sortKey={unitSort?.key ?? ''}
          onChangeSortKey={onSelectSortKey}
          hasPreviousPeriod={Boolean(analysis.previous_period)}
          isExpanded={isUnitExpanded}
          onToggleExpand={onToggleUnitExpanded}
          onCompareUnit={onOpenUnitComparison}
          onExportExcel={onExportUnitAnalysis}
          exportBusy={unitExportBusy}
          tableContent={tableEl}
        />
      ) : (
        tableEl
      )}
    </section>
  );
}
