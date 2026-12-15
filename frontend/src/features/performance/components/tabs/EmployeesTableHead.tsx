import type { ReactNode } from 'react';
import type {
  PerformanceRecord,
  PerformanceRecordsResponse,
} from '../../api/performanceTypes';
import {
  NUMERIC_RECORD_COLUMNS,
  type RecordColumnKey,
} from '../../utils/performanceConstants';
import { formatNumber } from '../../utils/performanceFormatters';

interface EmployeesTableHeadProps {
  canEditPerformance: boolean;
  visibleColumns: ReadonlyArray<{ key: RecordColumnKey; label: string }>;
  recordSort: { key: keyof PerformanceRecord; direction: 'asc' | 'desc' };
  recordData: PerformanceRecordsResponse;
  recordFilterDrafts: Record<string, string>;
  onSortBy: (key: keyof PerformanceRecord) => void;
  onUpdateFilter: (key: string, value: string) => void;
  onUpdateNumericRangeFilter: (
    key: keyof PerformanceRecord,
    bound: 'min' | 'max',
    value: string,
    range: [number | null, number | null],
  ) => void;
  renderResizeHandle: (column: { key: RecordColumnKey; label: string }) => ReactNode;
}

export function EmployeesTableHead({
  canEditPerformance,
  visibleColumns,
  recordSort,
  recordData,
  recordFilterDrafts,
  onSortBy,
  onUpdateFilter,
  onUpdateNumericRangeFilter,
  renderResizeHandle,
}: EmployeesTableHeadProps) {
  return (
    <thead className="perf-table-head sticky top-0 z-20 bg-slate-900/95 text-[11px] uppercase tracking-wider text-slate-300 backdrop-blur-xs">
      <tr>
        {canEditPerformance && (
          <th className="perf-table-head sticky left-0 z-30 bg-slate-900 px-2 py-3.5 text-center font-semibold">
            Aksi
          </th>
        )}
        {visibleColumns.map((column) => {
          const active = recordSort.key === column.key;
          const numeric = NUMERIC_RECORD_COLUMNS.has(column.key);
          const directionLabel = numeric
            ? recordSort.direction === 'asc' ? 'kecil ke besar' : 'besar ke kecil'
            : recordSort.direction === 'asc' ? 'A ke Z' : 'Z ke A';
          return (
            <th
              key={column.key}
              aria-sort={active
                ? recordSort.direction === 'asc' ? 'ascending' : 'descending'
                : 'none'}
              className="relative whitespace-nowrap px-3 py-3.5 font-semibold"
            >
              <button
                type="button"
                onClick={() => onSortBy(column.key)}
                title={`${column.label}: ${active ? directionLabel : numeric ? 'kecil ke besar' : 'A ke Z'}`}
                className="text-left hover:text-sky-300"
              >
                {column.label}
                <span className="ml-1 text-sky-300">
                  {active ? recordSort.direction === 'asc' ? '↑' : '↓' : '↕'}
                </span>
              </button>
              {renderResizeHandle(column)}
            </th>
          );
        })}
      </tr>
      <tr className="border-t border-slate-700/80">
        {canEditPerformance && (
          <th className="perf-table-head sticky left-0 z-30 bg-slate-900 px-2 py-2" />
        )}
        {visibleColumns.map((column) => {
          const options = recordData.filter_options[column.key];
          const range = recordData.numeric_ranges[column.key];
          if (options) {
            return (
              <th key={column.key} className="px-2 py-2">
                <select
                  value={recordFilterDrafts[column.key] ?? ''}
                  onChange={(event) => onUpdateFilter(column.key, event.target.value)}
                  className="input w-full min-w-0 max-w-full px-2 py-1 text-xs font-normal normal-case"
                  aria-label={`Filter ${column.label}`}
                >
                  <option value="">Semua</option>
                  {options.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </th>
            );
          }
          if (
            range
            && range[0] !== null
            && range[1] !== null
            && range[0] < range[1]
          ) {
            const [minimum, maximum] = range;
            const minKey = `${column.key}__min`;
            const maxKey = `${column.key}__max`;
            const selectedMinimum = Number(recordFilterDrafts[minKey] ?? minimum);
            const selectedMaximum = Number(recordFilterDrafts[maxKey] ?? maximum);
            return (
              <th key={column.key} className="min-w-0 px-2 py-2 font-normal normal-case">
                <div className="min-w-0 space-y-1.5">
                  <label className="block min-w-0 text-[10px] text-slate-400">
                    <span className="mb-0.5 flex min-w-0 items-center justify-between gap-1">
                      <span>Min</span>
                      <span className="truncate font-mono">{formatNumber(selectedMinimum)}</span>
                    </span>
                    <input
                      type="range"
                      min={minimum}
                      max={maximum}
                      step="0.01"
                      value={selectedMinimum}
                      aria-label={`Nilai minimum ${column.label}`}
                      onChange={(event) => onUpdateNumericRangeFilter(
                        column.key,
                        'min',
                        event.target.value,
                        range,
                      )}
                      className="block h-4 w-full min-w-0 accent-sky-400"
                    />
                  </label>
                  <label className="block min-w-0 text-[10px] text-slate-400">
                    <span className="mb-0.5 flex min-w-0 items-center justify-between gap-1">
                      <span>Maks</span>
                      <span className="truncate font-mono">{formatNumber(selectedMaximum)}</span>
                    </span>
                    <input
                      type="range"
                      min={minimum}
                      max={maximum}
                      step="0.01"
                      value={selectedMaximum}
                      aria-label={`Nilai maksimum ${column.label}`}
                      onChange={(event) => onUpdateNumericRangeFilter(
                        column.key,
                        'max',
                        event.target.value,
                        range,
                      )}
                      className="block h-4 w-full min-w-0 accent-sky-400"
                    />
                  </label>
                </div>
              </th>
            );
          }
          return <th key={column.key} className="px-2 py-2" />;
        })}
      </tr>
    </thead>
  );
}
