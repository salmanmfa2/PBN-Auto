import type { ReactNode } from 'react';
import { Spinner } from '../../../../components/Spinner';
import { PerformanceStaleOverlay } from '../../../../components/performance/PerformanceDataStatus';
import type {
  PerformanceRecord,
  PerformanceRecordsResponse,
} from '../../api/performanceTypes';
import {
  NUMERIC_RECORD_COLUMNS,
  RECORD_ACTION_COLUMN_WIDTH,
  type RecordColumnKey,
  type RecordColumnWidths,
} from '../../utils/performanceConstants';
import { formatRecordValue } from '../../utils/performanceFormatters';
import { EmployeeRosterToolbar } from '../EmployeeRosterToolbar';
import { EmployeeTabNoAccessOverlay } from '../EmployeeTabNoAccessOverlay';
import { MobileEmployeeCardList } from '../mobile/MobileEmployeeCardList';
import { EmployeesStatusBanners } from './EmployeesStatusBanners';
import { EmployeesTableHead } from './EmployeesTableHead';

interface EmployeesTabProps {
  isMobile: boolean;
  isVisitor: boolean;
  canEditPerformance: boolean;
  isRecordsBusy: boolean;
  isLoadingRecords: boolean;
  recordData: PerformanceRecordsResponse | null;
  recordSearchDraft: string;
  hasActiveRecordFilters: boolean;
  isRecordsLiteView: boolean;
  isCorrectionLogOpen: boolean;
  batchCorrectionBusy: boolean;
  formulaRestoreBusy: boolean;
  resyncCalculatedBusy: boolean;
  recordsExportBusy: boolean;
  recordsExportError: string | null;
  recordColumnWidthError: string | null;
  performanceCacheWarning: string | null;
  recordsFromCache: boolean;
  correctionEditNotice: string | null;
  recordMutationNotice: string | null;
  formulaRestoreNotice: string | null;
  formulaRestoreError: string | null;
  batchCorrectionNotice: string | null;
  recordError: string | null;
  visibleRecordColumns: ReadonlyArray<{ key: RecordColumnKey; label: string }>;
  visibleRecordTableWidth: number;
  recordColumnWidths: RecordColumnWidths;
  recordSort: { key: keyof PerformanceRecord; direction: 'asc' | 'desc' };
  recordFilterDrafts: Record<string, string>;
  setRecordTableElement: (el: HTMLDivElement | null) => void;
  onSearchChange: (value: string) => void;
  onAdd: () => void;
  onEditRecord: (record: PerformanceRecord) => void;
  onOpenCorrectionEditor: (record: PerformanceRecord, period: string) => void;
  onBatchCorrection: () => void;
  onCorrectionLog: () => void;
  onRestoreFormulas: () => void;
  onResync: () => void;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onClearFilters: () => void;
  onWildcardCompare: () => void;
  onExport: () => void;
  onSortBy: (key: keyof PerformanceRecord) => void;
  onUpdateFilter: (key: string, value: string) => void;
  onUpdateNumericRangeFilter: (
    key: keyof PerformanceRecord,
    bound: 'min' | 'max',
    value: string,
    range: [number | null, number | null],
  ) => void;
  onChangePage: (updater: (page: number) => number) => void;
  renderResizeHandle: (column: { key: RecordColumnKey; label: string }) => ReactNode;
}

export function EmployeesTab({
  isMobile,
  isVisitor,
  canEditPerformance,
  isRecordsBusy,
  isLoadingRecords,
  recordData,
  recordSearchDraft,
  hasActiveRecordFilters,
  isRecordsLiteView,
  isCorrectionLogOpen,
  batchCorrectionBusy,
  formulaRestoreBusy,
  resyncCalculatedBusy,
  recordsExportBusy,
  recordsExportError,
  recordColumnWidthError,
  performanceCacheWarning,
  recordsFromCache,
  correctionEditNotice,
  recordMutationNotice,
  formulaRestoreNotice,
  formulaRestoreError,
  batchCorrectionNotice,
  recordError,
  visibleRecordColumns,
  visibleRecordTableWidth,
  recordColumnWidths,
  recordSort,
  recordFilterDrafts,
  setRecordTableElement,
  onSearchChange,
  onAdd,
  onEditRecord,
  onOpenCorrectionEditor,
  onBatchCorrection,
  onCorrectionLog,
  onRestoreFormulas,
  onResync,
  onToggleLiteView,
  onResetColumnWidths,
  onClearFilters,
  onWildcardCompare,
  onExport,
  onSortBy,
  onUpdateFilter,
  onUpdateNumericRangeFilter,
  onChangePage,
  renderResizeHandle,
}: EmployeesTabProps) {
  return (
    <section
      id="performance-panel-employees"
      role="tabpanel"
      aria-labelledby="performance-tab-employees"
      className="perf-panel relative rounded-2xl border border-slate-800 bg-slate-900/75 p-5 sm:p-6"
      aria-busy={!isVisitor && isRecordsBusy}
    >
      {isVisitor ? (
        <EmployeeTabNoAccessOverlay />
      ) : (
        <>
          {recordData && isRecordsBusy && (
            <PerformanceStaleOverlay label="Memperbarui daftar pegawai…" />
          )}
          <EmployeeRosterToolbar
            search={recordSearchDraft}
            onSearchChange={onSearchChange}
            canEdit={canEditPerformance}
            hasPeriod={Boolean(recordData?.period)}
            isLoading={isLoadingRecords}
            hasActiveFilters={hasActiveRecordFilters}
            isLiteView={isRecordsLiteView}
            isCorrectionLogOpen={isCorrectionLogOpen}
            isBatchBusy={batchCorrectionBusy}
            isRestoreBusy={formulaRestoreBusy}
            isResyncBusy={resyncCalculatedBusy}
            isExporting={recordsExportBusy}
            onAdd={onAdd}
            onBatchCorrection={onBatchCorrection}
            onCorrectionLog={onCorrectionLog}
            onRestoreFormulas={onRestoreFormulas}
            onResync={onResync}
            onToggleLiteView={onToggleLiteView}
            onResetColumnWidths={onResetColumnWidths}
            onClearFilters={onClearFilters}
            onWildcardCompare={onWildcardCompare}
            onExport={onExport}
          />

          <EmployeesStatusBanners
            recordsExportError={recordsExportError}
            recordColumnWidthError={recordColumnWidthError}
            performanceCacheWarning={performanceCacheWarning}
            recordsFromCache={recordsFromCache}
            correctionEditNotice={correctionEditNotice}
            recordMutationNotice={recordMutationNotice}
            formulaRestoreNotice={formulaRestoreNotice}
            formulaRestoreError={formulaRestoreError}
            batchCorrectionNotice={batchCorrectionNotice}
            recordError={recordError}
          />

          {isLoadingRecords && !recordData ? (
            <div className="flex justify-center p-10"><Spinner label="Memuat tabel data…" /></div>
          ) : !recordData?.period ? (
            <p className="perf-subpanel mt-5 rounded-xl border border-slate-700 bg-slate-950/50 p-5 text-sm text-slate-400">
              Belum ada data yang cocok untuk ditampilkan.
            </p>
          ) : (() => {
            const tableContent = (
              <>
                <div
                  ref={setRecordTableElement}
                  role="region"
                  aria-label="Tabel daftar pegawai"
                  tabIndex={0}
                  className="mt-4 max-h-[70vh] overflow-auto overscroll-contain rounded-xl border border-slate-700"
                >
                  <table
                    style={{
                      width: visibleRecordTableWidth,
                      minWidth: visibleRecordTableWidth,
                      tableLayout: 'fixed',
                    }}
                    className="text-left text-xs"
                  >
                    <colgroup>
                      {canEditPerformance && <col style={{ width: RECORD_ACTION_COLUMN_WIDTH }} />}
                      {visibleRecordColumns.map((column) => (
                        <col key={column.key} style={{ width: recordColumnWidths[column.key] }} />
                      ))}
                    </colgroup>
                    <EmployeesTableHead
                      canEditPerformance={canEditPerformance}
                      visibleColumns={visibleRecordColumns}
                      recordSort={recordSort}
                      recordData={recordData}
                      recordFilterDrafts={recordFilterDrafts}
                      onSortBy={onSortBy}
                      onUpdateFilter={onUpdateFilter}
                      onUpdateNumericRangeFilter={onUpdateNumericRangeFilter}
                      renderResizeHandle={renderResizeHandle}
                    />
                    <tbody className="divide-y divide-slate-800">
                      {recordData.records.length ? (
                        recordData.records.map((record) => (
                          <tr key={record.nip} className="transition-colors hover:bg-slate-800/45">
                            {canEditPerformance && (
                              <td className="perf-sticky-cell-parent sticky left-0 z-10 whitespace-nowrap bg-surface-800 px-2 py-2.5 text-center">
                                <button
                                  type="button"
                                  onClick={() => onEditRecord(record)}
                                  aria-label={`Edit data ${record.nama}, NIP ${record.nip}`}
                                  title={`Edit ${record.nama}`}
                                  className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-1 text-[10px] font-semibold text-sky-200 transition hover:bg-sky-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                                >
                                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3">
                                    <path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
                                  </svg>
                                  Edit
                                </button>
                              </td>
                            )}
                            {visibleRecordColumns.map((column) => {
                              const isNumeric = NUMERIC_RECORD_COLUMNS.has(column.key);
                              return (
                                <td
                                  key={column.key}
                                  className={`overflow-hidden px-3 py-2.5 text-slate-300 ${
                                    isNumeric || column.key === 'nip' ? 'font-mono tabular-nums' : ''
                                  } ${column.key === 'nama' ? 'font-medium text-slate-100' : ''}`}
                                >
                                  {column.key === 'nilai_koreksi' && canEditPerformance ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (recordData.period) onOpenCorrectionEditor(record, recordData.period);
                                      }}
                                      aria-label={`Edit Nilai Koreksi ${record.nama}, NIP ${record.nip}`}
                                      title="Klik untuk mengedit Nilai Koreksi"
                                      className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-left font-mono font-semibold text-sky-200 transition hover:bg-sky-500/20 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                                    >
                                      <span>{formatRecordValue(record[column.key])}</span>
                                      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-3">
                                        <path d="m14 5 5 5M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
                                      </svg>
                                    </button>
                                  ) : formatRecordValue(record[column.key])}
                                </td>
                              );
                            })}
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td
                            colSpan={visibleRecordColumns.length + (canEditPerformance ? 1 : 0)}
                            className="px-4 py-8 text-center text-slate-400"
                          >
                            Tidak ada pegawai yang cocok dengan filter.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400 sm:text-sm">
                  <p>
                    {recordData.total
                      ? `Menampilkan ${(recordData.page - 1) * recordData.page_size + 1}–${Math.min(recordData.page * recordData.page_size, recordData.total)} dari ${recordData.total}`
                      : '0 pegawai cocok'}
                    {recordData.total ? ' pegawai' : ''}
                    {recordData.period ? ` · ${recordData.period}` : ''}
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => onChangePage((page) => Math.max(1, page - 1))}
                      disabled={recordData.page <= 1 || isLoadingRecords}
                      className="btn-secondary px-3 py-1.5 disabled:opacity-50"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangePage((page) => page + 1)}
                      disabled={recordData.page * recordData.page_size >= recordData.total || isLoadingRecords}
                      className="btn-secondary px-3 py-1.5 disabled:opacity-50"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              </>
            );

            return isMobile ? (
              <MobileEmployeeCardList
                recordData={recordData}
                filterDrafts={recordFilterDrafts}
                hasActiveFilters={hasActiveRecordFilters}
                canEdit={canEditPerformance}
                isLoading={isLoadingRecords}
                onUpdateFilter={onUpdateFilter}
                onUpdateNumericRange={onUpdateNumericRangeFilter}
                onClearFilters={onClearFilters}
                onEditRecord={onEditRecord}
                onEditCorrection={onOpenCorrectionEditor}
                onPageChange={(nextPage) => onChangePage(() => nextPage)}
                tableContent={tableContent}
              />
            ) : (
              tableContent
            );
          })()}
        </>
      )}
    </section>
  );
}
