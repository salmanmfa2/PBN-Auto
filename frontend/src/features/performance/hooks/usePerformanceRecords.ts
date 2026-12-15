import { useCallback, useEffect, useRef, useState } from 'react';
import type { PerformanceRecordsViewState } from '../../../services/performanceCache';
import * as apiClient from '../api/performanceApi';
import type {
  PerformanceCorrectionEditResult,
  PerformanceRecord,
  PerformanceRecordMutationResponse,
  PerformanceRecordsResponse,
  WildcardCompareResponse,
} from '../api/performanceTypes';
import {
  RECORD_PAGE_SIZE,
  RECORD_SEARCH_DEBOUNCE_MS,
  type ModuleLoadTaskId,
  type PerformanceTabId,
} from '../utils/performanceConstants';
import {
  errorMessage,
  isRecordColumnKey,
  saveExcelFile,
} from '../utils/performanceFormatters';
import { areRecordQueriesEqual } from '../utils/recordQueryState';

interface UsePerformanceRecordsOptions {
  isVisitor: boolean;
  activeTab: PerformanceTabId;
  selectedPeriod: string | undefined;
  analysisPeriod: string | undefined;
  savedViewState: PerformanceRecordsViewState | null;
  completeModuleLoadTask: (task: ModuleLoadTaskId, error?: string | null) => void;
  invalidatePerformanceBrowserCache: (period?: string) => Promise<void>;
  refreshAnalysis: (requestedPeriod?: string | null) => Promise<void>;
}

export function usePerformanceRecords({
  isVisitor,
  activeTab,
  selectedPeriod,
  analysisPeriod,
  savedViewState,
  completeModuleLoadTask,
  invalidatePerformanceBrowserCache,
  refreshAnalysis,
}: UsePerformanceRecordsOptions) {
  const savedSortKey = savedViewState && isRecordColumnKey(savedViewState.recordSortKey)
    ? savedViewState.recordSortKey
    : 'nama';

  const [recordData, setRecordData] = useState<PerformanceRecordsResponse | null>(null);
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordsFromCache, setRecordsFromCache] = useState(false);
  const [recordPage, setRecordPage] = useState(() => savedViewState?.recordPage ?? 1);
  const [recordSearch, setRecordSearch] = useState(() => savedViewState?.recordSearch ?? '');
  const [recordSearchDraft, setRecordSearchDraft] = useState(
    () => savedViewState?.recordSearch ?? '',
  );
  const [recordFilterDrafts, setRecordFilterDrafts] = useState<Record<string, string>>(
    () => savedViewState?.recordFilterDrafts ?? {},
  );
  const [recordFilters, setRecordFilters] = useState<Record<string, string>>(
    () => savedViewState?.recordFilters ?? {},
  );
  const [recordSort, setRecordSort] = useState<{
    key: keyof PerformanceRecord;
    direction: 'asc' | 'desc';
  }>(() => ({
    key: savedSortKey,
    direction: savedViewState?.recordSortDirection ?? 'asc',
  }));
  const [recordEditorState, setRecordEditorState] = useState<
    { mode: 'create' } | { mode: 'edit'; record: PerformanceRecord } | null
  >(null);
  const [recordMutationNotice, setRecordMutationNotice] = useState<string | null>(null);
  const [formulaRestoreBusy, setFormulaRestoreBusy] = useState(false);
  const [resyncCalculatedBusy, setResyncCalculatedBusy] = useState(false);
  const [formulaRestoreError, setFormulaRestoreError] = useState<string | null>(null);
  const [formulaRestoreNotice, setFormulaRestoreNotice] = useState<string | null>(null);
  const [recordsExportBusy, setRecordsExportBusy] = useState(false);
  const [recordsExportError, setRecordsExportError] = useState<string | null>(null);
  const [isWildcardCompareOpen, setIsWildcardCompareOpen] = useState(false);
  const [wildcardCompareFile, setWildcardCompareFile] = useState<File | null>(null);
  const [wildcardCompareBusy, setWildcardCompareBusy] = useState(false);
  const [wildcardCompareError, setWildcardCompareError] = useState<string | null>(null);
  const [wildcardCompareResult, setWildcardCompareResult] =
    useState<WildcardCompareResponse | null>(null);

  const wildcardCompareFileInput = useRef<HTMLInputElement>(null);
  const recordFilterTimer = useRef<number | null>(null);
  const recordSearchTimer = useRef<number | null>(null);
  const recordRequestId = useRef(0);

  const isRecordQueryPending = !areRecordQueriesEqual(
    recordSearchDraft,
    recordFilterDrafts,
    recordSearch,
    recordFilters,
  );
  const isRecordsBusy = isLoadingRecords || isRecordQueryPending;
  const hasActiveRecordFilters = Boolean(recordSearch)
    || Object.values(recordFilterDrafts).some((value) => value?.trim());

  const refreshRecords = useCallback(async (requestedPeriod?: string | null) => {
    if (isVisitor) {
      setIsLoadingRecords(false);
      setRecordData(null);
      setRecordError(null);
      completeModuleLoadTask('records', null);
      return;
    }
    const requestId = ++recordRequestId.current;
    const queryPeriod = requestedPeriod === null ? undefined : requestedPeriod ?? selectedPeriod;
    setIsLoadingRecords(true);
    setRecordError(null);
    setRecordsFromCache(false);
    let loadFailure: string | null = null;
    try {
      const result = await apiClient.getPerformanceRecords(
        recordPage,
        RECORD_PAGE_SIZE,
        recordSearch,
        recordFilters,
        recordSort.key,
        recordSort.direction,
        queryPeriod,
      );
      if (requestId === recordRequestId.current) {
        const lastPage = Math.max(1, Math.ceil(result.total / result.page_size));
        if (result.page > lastPage) {
          setRecordPage(lastPage);
          return;
        }
        setRecordData(result);
        setRecordsFromCache(false);
      }
    } catch (loadError) {
      if (requestId === recordRequestId.current) {
        loadFailure = errorMessage(loadError);
        setRecordError(loadFailure);
      }
    } finally {
      if (requestId === recordRequestId.current) {
        setIsLoadingRecords(false);
        completeModuleLoadTask('records', loadFailure);
      }
    }
  }, [
    completeModuleLoadTask,
    isVisitor,
    recordFilters,
    recordPage,
    recordSearch,
    recordSort,
    selectedPeriod,
  ]);

  useEffect(() => {
    if (activeTab !== 'employees' || isVisitor) return;
    void refreshRecords();
  }, [activeTab, isVisitor, refreshRecords]);

  useEffect(() => {
    if (activeTab === 'employees' && !isVisitor) return;
    completeModuleLoadTask('records', null);
  }, [activeTab, completeModuleLoadTask, isVisitor]);

  useEffect(() => () => {
    if (recordFilterTimer.current !== null) {
      window.clearTimeout(recordFilterTimer.current);
    }
    if (recordSearchTimer.current !== null) {
      window.clearTimeout(recordSearchTimer.current);
    }
    recordRequestId.current += 1;
  }, []);

  const restoreRecordsFromViewState = useCallback((restored: PerformanceRecordsViewState | null) => {
    recordRequestId.current += 1;
    setRecordPage(restored?.recordPage ?? 1);
    setRecordSearch(restored?.recordSearch ?? '');
    setRecordSearchDraft(restored?.recordSearch ?? '');
    setRecordFilterDrafts(restored?.recordFilterDrafts ?? {});
    setRecordFilters(restored?.recordFilters ?? {});
    setRecordSort({
      key: restored && isRecordColumnKey(restored.recordSortKey)
        ? restored.recordSortKey
        : 'nama',
      direction: restored?.recordSortDirection ?? 'asc',
    });
    setRecordData(null);
    setRecordsFromCache(false);
    setRecordError(null);
    setIsLoadingRecords(true);
  }, []);

  const resetRecordsCacheState = useCallback(() => {
    recordRequestId.current += 1;
    setIsLoadingRecords(false);
    setRecordsFromCache(false);
  }, []);

  const updateVisibleCorrectionRecord = useCallback((result: PerformanceCorrectionEditResult) => {
    setRecordData((current) => {
      if (!current || current.period !== result.period) return current;
      return {
        ...current,
        records: current.records.map((record) => (
          record.nip === result.nip
            ? {
              ...record,
              nilai_koreksi: result.nilai_koreksi,
              nkp_perhitungan: result.nkp_perhitungan ?? record.nkp_perhitungan,
              status_nkp_perhitungan:
                result.status_nkp_perhitungan ?? record.status_nkp_perhitungan,
              nkp_akhir: result.nkp_akhir,
              status: result.status,
            }
            : record
        )),
      };
    });
  }, []);

  const handleRecordSaved = useCallback(async (result: PerformanceRecordMutationResponse) => {
    setRecordEditorState(null);
    setRecordMutationNotice(
      result.changed
        ? `Data pegawai ${result.record.nama} berhasil disimpan untuk ${result.period}.`
        : `Tidak ada perubahan pada data pegawai ${result.record.nama}.`,
    );
    await invalidatePerformanceBrowserCache(result.period);
    await Promise.all([
      refreshAnalysis(result.period),
      refreshRecords(result.period),
    ]);
  }, [invalidatePerformanceBrowserCache, refreshAnalysis, refreshRecords]);

  const restorePeriodFormulas = async () => {
    const targetPeriod = recordData?.period ?? analysisPeriod;
    if (!targetPeriod || formulaRestoreBusy) return;
    if (!window.confirm(
      `Pulihkan Formula Used untuk semua pegawai pada ${targetPeriod} ke formula asli? Nilai skor akan dihitung ulang hanya untuk periode ini.`,
    )) {
      return;
    }
    setFormulaRestoreBusy(true);
    setFormulaRestoreError(null);
    setFormulaRestoreNotice(null);
    try {
      const result = await apiClient.restorePerformancePeriodFormulas(targetPeriod);
      setFormulaRestoreNotice(
        `Formula Used dipulihkan untuk ${result.changed_count} dari ${result.record_count} pegawai pada ${result.period}.`,
      );
      await invalidatePerformanceBrowserCache(targetPeriod);
      await Promise.all([refreshAnalysis(targetPeriod), refreshRecords(targetPeriod)]);
    } catch (restoreError) {
      setFormulaRestoreError(errorMessage(restoreError));
    } finally {
      setFormulaRestoreBusy(false);
    }
  };

  const resyncPeriodCalculatedFields = async () => {
    const targetPeriod = recordData?.period ?? analysisPeriod;
    if (!targetPeriod || resyncCalculatedBusy || formulaRestoreBusy) return;
    if (!window.confirm(
      `Hitung ulang semua field kalkulasi (NKP Perhitungan, Status, NKP Akhir) pada ${targetPeriod} dari nilai database saat ini?`,
    )) {
      return;
    }
    setResyncCalculatedBusy(true);
    setFormulaRestoreError(null);
    setFormulaRestoreNotice(null);
    try {
      const result = await apiClient.resyncPerformancePeriodCalculatedFields(targetPeriod);
      setFormulaRestoreNotice(
        `Resync kalkulasi selesai: ${result.changed_count} dari ${result.record_count} pegawai diperbarui pada ${result.period}.`,
      );
      await invalidatePerformanceBrowserCache(targetPeriod);
      await Promise.all([refreshAnalysis(targetPeriod), refreshRecords(targetPeriod)]);
    } catch (resyncError) {
      setFormulaRestoreError(errorMessage(resyncError));
    } finally {
      setResyncCalculatedBusy(false);
    }
  };

  const handleRecordSearchChange = (value: string) => {
    setRecordSearchDraft(value);
    setRecordPage(1);
    if (recordSearchTimer.current !== null) {
      window.clearTimeout(recordSearchTimer.current);
    }
    recordSearchTimer.current = window.setTimeout(() => {
      recordSearchTimer.current = null;
      setRecordSearch(value);
    }, RECORD_SEARCH_DEBOUNCE_MS);
  };

  const updateRecordFilter = (key: string, value: string) => {
    const nextFilters = { ...recordFilterDrafts, [key]: value };
    setRecordFilterDrafts(nextFilters);
    if (recordFilterTimer.current !== null) {
      window.clearTimeout(recordFilterTimer.current);
    }
    recordFilterTimer.current = window.setTimeout(() => {
      setRecordFilters(nextFilters);
      setRecordPage(1);
      recordFilterTimer.current = null;
    }, 350);
  };

  const updateNumericRangeFilter = (
    key: keyof PerformanceRecord,
    bound: 'min' | 'max',
    value: string,
    range: [number | null, number | null],
  ) => {
    const [dataMinimum, dataMaximum] = range;
    const rangeMinimum = `${key}__min`;
    const rangeMaximum = `${key}__max`;
    const selectedMinimum = Number(recordFilterDrafts[rangeMinimum] ?? dataMinimum);
    const selectedMaximum = Number(recordFilterDrafts[rangeMaximum] ?? dataMaximum);
    const numericValue = Number(value);
    const nextFilters = { ...recordFilterDrafts, [`${key}__${bound}`]: value };

    if (bound === 'min' && numericValue > selectedMaximum) {
      nextFilters[rangeMaximum] = value;
    } else if (bound === 'max' && numericValue < selectedMinimum) {
      nextFilters[rangeMinimum] = value;
    }

    setRecordFilterDrafts(nextFilters);
    if (recordFilterTimer.current !== null) {
      window.clearTimeout(recordFilterTimer.current);
    }
    recordFilterTimer.current = window.setTimeout(() => {
      setRecordFilters(nextFilters);
      setRecordPage(1);
      recordFilterTimer.current = null;
    }, 350);
  };

  const clearRecordFilters = () => {
    if (recordFilterTimer.current !== null) {
      window.clearTimeout(recordFilterTimer.current);
      recordFilterTimer.current = null;
    }
    if (recordSearchTimer.current !== null) {
      window.clearTimeout(recordSearchTimer.current);
      recordSearchTimer.current = null;
    }
    setRecordSearch('');
    setRecordSearchDraft('');
    setRecordFilterDrafts({});
    setRecordFilters({});
    setRecordPage(1);
  };

  const sortRecordsBy = (key: keyof PerformanceRecord) => {
    setRecordPage(1);
    setRecordSort((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const exportRecords = async () => {
    setRecordsExportBusy(true);
    setRecordsExportError(null);
    try {
      const blob = await apiClient.downloadPerformanceRecordsExcel(
        recordSearch,
        recordFilterDrafts,
        recordSort.key,
        recordSort.direction,
        analysisPeriod,
      );
      saveExcelFile(blob, `daftar-pegawai-kinerja-${recordData?.period ?? 'data'}.xlsx`);
    } catch (exportError) {
      setRecordsExportError(errorMessage(exportError));
    } finally {
      setRecordsExportBusy(false);
    }
  };

  const openWildcardCompare = () => {
    setWildcardCompareFile(null);
    setWildcardCompareError(null);
    setWildcardCompareResult(null);
    setIsWildcardCompareOpen(true);
  };

  const runWildcardCompare = async () => {
    if (!wildcardCompareFile || wildcardCompareBusy) return;
    setWildcardCompareBusy(true);
    setWildcardCompareError(null);
    setWildcardCompareResult(null);
    try {
      const result = await apiClient.wildcardComparePerformanceRecords(
        wildcardCompareFile,
        recordSearch,
        recordFilters,
        recordSort.key,
        recordSort.direction,
        analysisPeriod,
      );
      setWildcardCompareResult(result);
    } catch (compareError) {
      setWildcardCompareError(errorMessage(compareError));
    } finally {
      setWildcardCompareBusy(false);
    }
  };

  const downloadWildcardCompare = () => {
    if (!wildcardCompareResult) return;
    const headers = ['NIP', 'Nama', 'Kolom', 'Nilai Sekarang', 'Nilai CSV'];
    const escapeCell = (value: unknown) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const rows = wildcardCompareResult.differences.flatMap((row) =>
      row.differences.map((difference) => [
        row.nip,
        row.nama,
        difference.label,
        difference.current,
        difference.uploaded,
      ].map(escapeCell).join(',')),
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wildcard-compare-${wildcardCompareResult.period}.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return {
    recordData,
    isLoadingRecords,
    isRecordsBusy,
    recordError,
    recordsFromCache,
    recordPage,
    setRecordPage,
    recordSearch,
    recordSearchDraft,
    recordFilterDrafts,
    recordFilters,
    recordSort,
    hasActiveRecordFilters,
    recordEditorState,
    setRecordEditorState,
    recordMutationNotice,
    setRecordMutationNotice,
    formulaRestoreBusy,
    resyncCalculatedBusy,
    formulaRestoreError,
    formulaRestoreNotice,
    recordsExportBusy,
    recordsExportError,
    isWildcardCompareOpen,
    setIsWildcardCompareOpen,
    wildcardCompareFile,
    setWildcardCompareFile,
    wildcardCompareBusy,
    wildcardCompareError,
    setWildcardCompareError,
    wildcardCompareResult,
    setWildcardCompareResult,
    wildcardCompareFileInput,
    refreshRecords,
    restoreRecordsFromViewState,
    resetRecordsCacheState,
    updateVisibleCorrectionRecord,
    handleRecordSaved,
    restorePeriodFormulas,
    resyncPeriodCalculatedFields,
    handleRecordSearchChange,
    updateRecordFilter,
    updateNumericRangeFilter,
    clearRecordFilters,
    sortRecordsBy,
    exportRecords,
    openWildcardCompare,
    runWildcardCompare,
    downloadWildcardCompare,
  };
}
