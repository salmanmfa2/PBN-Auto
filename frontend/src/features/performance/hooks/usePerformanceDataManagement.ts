import { useEffect, useRef, useState } from 'react';
import * as apiClient from '../api/performanceApi';
import type {
  PerformanceCorrectionSourceYear,
  PerformanceCorrectionSyncPreview,
  PerformanceCorrectionSyncResult,
  PerformanceDashboardResponse,
  PerformanceEmployeeSource,
  PerformanceEmployeeSourceOption,
  PerformanceUploadValidation,
} from '../api/performanceTypes';
import {
  PERFORMANCE_EMPLOYEE_SOURCES,
  getPerformanceEmployeeSourceLabel,
} from '../utils/performanceConstants';
import { errorMessage } from '../utils/performanceFormatters';

interface UsePerformanceDataManagementOptions {
  isSuperAdmin: boolean;
  quarter: string;
  year: string;
  analysis: PerformanceDashboardResponse | null;
  selectedPeriod: string | undefined;
  analysisPeriod: string | undefined;
  setSelectedPeriod: (period: string | undefined) => void;
  onResetRecordPage: () => void;
  invalidatePerformanceBrowserCache: (period?: string) => Promise<void>;
  refreshAnalysis: (requestedPeriod?: string | null) => Promise<void>;
  refreshRecords: (requestedPeriod?: string | null) => Promise<void>;
}

export function usePerformanceDataManagement({
  isSuperAdmin,
  quarter,
  year,
  analysis,
  selectedPeriod,
  analysisPeriod,
  setSelectedPeriod,
  onResetRecordPage,
  invalidatePerformanceBrowserCache,
  refreshAnalysis,
  refreshRecords,
}: UsePerformanceDataManagementOptions) {
  const period = `${quarter}-${year}`;

  const [datasetDeleteBusyPeriod, setDatasetDeleteBusyPeriod] = useState<string | null>(null);
  const [datasetDeleteError, setDatasetDeleteError] = useState<string | null>(null);
  const [datasetDeleteNotice, setDatasetDeleteNotice] = useState<string | null>(null);

  const [isDataManagementOpen, setIsDataManagementOpen] = useState(false);
  const [fullFile, setFullFile] = useState<File | null>(null);
  const [fullEmployeeSource, setFullEmployeeSource] =
    useState<PerformanceEmployeeSource>('fetch_pbnopen');
  const [performanceEmployeeSources, setPerformanceEmployeeSources] =
    useState<PerformanceEmployeeSourceOption[]>(PERFORMANCE_EMPLOYEE_SOURCES);
  const [fullValidation, setFullValidation] = useState<PerformanceUploadValidation | null>(null);
  const [fullBusy, setFullBusy] = useState(false);
  const [fullError, setFullError] = useState<string | null>(null);
  const [fullNotice, setFullNotice] = useState<string | null>(null);
  const fullFileInput = useRef<HTMLInputElement>(null);

  const [correctionSyncAction, setCorrectionSyncAction] =
    useState<'checking' | 'syncing' | null>(null);
  const [correctionSyncError, setCorrectionSyncError] = useState<string | null>(null);
  const [correctionSyncNotice, setCorrectionSyncNotice] = useState<string | null>(null);
  const [correctionSyncPreview, setCorrectionSyncPreview] =
    useState<PerformanceCorrectionSyncPreview | null>(null);
  const [correctionSourcePeriods, setCorrectionSourcePeriods] =
    useState<PerformanceCorrectionSourceYear[]>([]);
  const [correctionSourcePeriodsLoading, setCorrectionSourcePeriodsLoading] = useState(false);
  const [correctionSourcePeriodsError, setCorrectionSourcePeriodsError] =
    useState<string | null>(null);
  const [correctionSourceYear, setCorrectionSourceYear] = useState<number | null>(null);
  const [correctionSourceTw, setCorrectionSourceTw] = useState<number | null>(null);
  const [correctionConflictResolutions, setCorrectionConflictResolutions] =
    useState<Record<string, string>>({});
  const [correctionConflictAction, setCorrectionConflictAction] =
    useState<'accept_all' | 'ignore_all' | null>(null);
  const [hideMatchedCorrectionScores, setHideMatchedCorrectionScores] = useState(false);

  useEffect(() => {
    if (!isSuperAdmin) return undefined;
    let active = true;
    void apiClient.getPerformanceEmployeeSources()
      .then((sources) => {
        if (!active) return;
        setPerformanceEmployeeSources(sources);
        if (!sources.some((source) => source.value === fullEmployeeSource)) {
          setFullEmployeeSource('fetch_pbnopen');
          setFullValidation(null);
        }
      })
      .catch(() => {
        if (active) setPerformanceEmployeeSources(PERFORMANCE_EMPLOYEE_SOURCES);
      });
    return () => {
      active = false;
    };
  }, [isSuperAdmin, fullEmployeeSource]);

  useEffect(() => {
    if (!isDataManagementOpen || !isSuperAdmin) return undefined;
    let active = true;
    setCorrectionSourcePeriodsLoading(true);
    setCorrectionSourcePeriodsError(null);
    setCorrectionSourcePeriods([]);
    setCorrectionSourceYear(null);
    setCorrectionSourceTw(null);
    setCorrectionSyncPreview(null);
    setCorrectionConflictResolutions({});
    setCorrectionConflictAction(null);
    void apiClient.getPerformanceCorrectionSourcePeriods().then((periods) => {
      if (!active) return;
      setCorrectionSourcePeriods(periods);
      const latestPeriod = periods[0];
      setCorrectionSourceYear(latestPeriod?.year ?? null);
      setCorrectionSourceTw(
        latestPeriod?.available_tw[latestPeriod.available_tw.length - 1] ?? null,
      );
      setCorrectionSyncPreview(null);
      setCorrectionConflictResolutions({});
      setCorrectionConflictAction(null);
    }).catch((loadError: unknown) => {
      if (active) setCorrectionSourcePeriodsError(errorMessage(loadError));
    }).finally(() => {
      if (active) setCorrectionSourcePeriodsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isDataManagementOpen, isSuperAdmin]);

  useEffect(() => {
    if (!isDataManagementOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDataManagementOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDataManagementOpen]);

  const validateFullData = async () => {
    if (!fullFile) return;
    setFullBusy(true);
    setFullError(null);
    setFullNotice(null);
    setFullValidation(null);
    try {
      setFullValidation(
        await apiClient.validatePerformanceFullData(fullFile, period, fullEmployeeSource),
      );
    } catch (validationError) {
      setFullError(errorMessage(validationError));
    } finally {
      setFullBusy(false);
    }
  };

  const replaceFullData = async () => {
    if (!fullFile || !fullValidation) return;
    if (!window.confirm(
      `Ganti dataset ${period} dengan ${fullValidation.row_count} baris menggunakan referensi ${getPerformanceEmployeeSourceLabel(fullEmployeeSource)}? Periode lain tidak akan berubah.`,
    )) {
      return;
    }
    setFullBusy(true);
    setFullError(null);
    setFullNotice(null);
    try {
      const result = await apiClient.replacePerformanceFullData(
        fullFile,
        period,
        fullEmployeeSource,
      );
      const uploadNotes = [
        result.unidentified_count > 0
          ? `${result.unidentified_count} NIP akan dikelompokkan sebagai Unidentified`
          : null,
        result.normalized_penalty_count > 0
          ? `${result.normalized_penalty_count} nilai Hukdis/Dampak disimpan sebagai potongan negatif`
          : null,
      ].filter((note): note is string => note !== null);
      setFullNotice(
        `${result.row_count} pegawai berhasil dimuat untuk ${result.period} menggunakan referensi ${getPerformanceEmployeeSourceLabel(fullEmployeeSource)}.`
        + (uploadNotes.length ? ` Catatan: ${uploadNotes.join('; ')}.` : ''),
      );
      setCorrectionSyncPreview(null);
      setCorrectionConflictResolutions({});
      setCorrectionSyncError(null);
      setCorrectionSyncNotice(null);
      setSelectedPeriod(result.period);
      await invalidatePerformanceBrowserCache(result.period);
      if (selectedPeriod === result.period) {
        await Promise.all([
          refreshAnalysis(result.period),
          refreshRecords(result.period),
        ]);
      }
      setFullFile(null);
      if (fullFileInput.current) fullFileInput.current.value = '';
      setFullValidation(null);
    } catch (replaceError) {
      setFullError(errorMessage(replaceError));
    } finally {
      setFullBusy(false);
    }
  };

  const checkPerformanceCorrections = async () => {
    if (!analysisPeriod || correctionSourceYear === null || correctionSourceTw === null) return;
    setCorrectionSyncAction('checking');
    setCorrectionSyncError(null);
    setCorrectionSyncNotice(null);
    setCorrectionSyncPreview(null);
    setCorrectionConflictResolutions({});
    try {
      setCorrectionSyncPreview(
        await apiClient.checkPerformanceCorrections(
          analysisPeriod,
          correctionSourceYear,
          correctionSourceTw,
        ),
      );
    } catch (checkError) {
      setCorrectionSyncError(errorMessage(checkError));
    } finally {
      setCorrectionSyncAction(null);
    }
  };

  const syncPerformanceCorrections = async () => {
    if (
      !analysisPeriod
      || correctionSourceYear === null
      || correctionSourceTw === null
      || correctionSyncPreview?.period !== analysisPeriod
      || correctionSyncPreview.source_year !== correctionSourceYear
      || correctionSyncPreview.source_tw !== correctionSourceTw
    ) return;
    const unresolvedConflicts = correctionSyncPreview.conflicts.filter(
      (conflict) => !correctionConflictResolutions[conflict.nip],
    );
    if (unresolvedConflicts.length > 0 && correctionConflictAction === null) return;
    if (!window.confirm(
      `Sinkronkan Nilai Koreksi untuk dataset ${analysisPeriod} memakai sumber EPRIDE ${correctionSourceYear} TW${correctionSourceTw}? Hanya nilai nonzero akan mengubah koreksi; nilai 0 atau NIP tanpa data Pride akan mempertahankan nilai lama.`,
    )) {
      return;
    }
    setCorrectionSyncAction('syncing');
    setCorrectionSyncError(null);
    setCorrectionSyncNotice(null);
    try {
      const result: PerformanceCorrectionSyncResult =
        await apiClient.syncPerformanceCorrections(
          analysisPeriod,
          correctionSourceYear,
          correctionSourceTw,
          correctionConflictResolutions,
          correctionConflictAction ?? undefined,
        );
      setCorrectionSyncNotice(
        `Sinkronisasi ${result.period} berhasil: ${result.matched_count} NIP cocok; `
        + `${result.unmatched_count} NIP tidak ditemukan atau bernilai 0 dan koreksi lama dipertahankan.`
        + (result.resolved_conflict_count > 0
          ? ` ${result.resolved_conflict_count} konflik diselesaikan sesuai pilihan.`
          : '')
        + (result.duplicate_nip_group_count > 0
          ? ` ${result.duplicate_nip_group_count} kelompok NIP duplikat diproses sesuai aturan.`
          : '')
        + (result.ignored_unit_row_count > 0
          ? ` ${result.ignored_unit_row_count} baris diabaikan karena idUnit bukan 13 digit.`
          : '')
        + (result.source_only_nip_count > 0
          ? ` ${result.source_only_nip_count} NIP sumber tidak ada dalam dataset.`
          : ''),
      );
      setCorrectionSyncPreview(null);
      setCorrectionConflictResolutions({});
      await invalidatePerformanceBrowserCache(result.period);
      await Promise.all([
        refreshAnalysis(result.period),
        refreshRecords(result.period),
      ]);
    } catch (applyError) {
      setCorrectionSyncError(errorMessage(applyError));
      setCorrectionSyncPreview(null);
    } finally {
      setCorrectionSyncAction(null);
    }
  };

  const selectedCorrectionSourcePeriod = correctionSourcePeriods.find(
    (sourcePeriod) => sourcePeriod.year === correctionSourceYear,
  );
  const availableCorrectionSourceTws = selectedCorrectionSourcePeriod?.available_tw ?? [];
  const correctionPreviewMatchesSelection = Boolean(
    correctionSyncPreview
    && correctionSyncPreview.period === analysisPeriod
    && correctionSyncPreview.source_year === correctionSourceYear
    && correctionSyncPreview.source_tw === correctionSourceTw,
  );
  const unresolvedCorrectionConflicts =
    correctionConflictAction === null
      ? correctionSyncPreview?.conflicts.filter(
        (conflict) => !correctionConflictResolutions[conflict.nip],
      ).length ?? 0
      : 0;

  const deleteDatasetPeriod = async (periodToDelete: string) => {
    if (!window.confirm(
      `Hapus dataset periode ${periodToDelete} beserta seluruh data pegawai dan log koreksinya? Tindakan ini tidak dapat dibatalkan.`,
    )) {
      return;
    }

    const activePeriod = selectedPeriod ?? analysis?.dataset?.period;
    const nextPeriodOptions = analysis?.available_periods.filter(
      (item) => item.period !== periodToDelete,
    ) ?? [];
    const nextPeriod = nextPeriodOptions[nextPeriodOptions.length - 1]?.period;
    const deletingActivePeriod = activePeriod === periodToDelete;
    const selectionWillChange = selectedPeriod !== nextPeriod;

    setDatasetDeleteBusyPeriod(periodToDelete);
    setDatasetDeleteError(null);
    setDatasetDeleteNotice(null);
    try {
      await apiClient.deletePerformanceDatasetPeriod(periodToDelete);
      await invalidatePerformanceBrowserCache(periodToDelete);
      setDatasetDeleteNotice(
        `Dataset periode ${periodToDelete} beserta data pegawai dan log koreksinya berhasil dihapus.`,
      );

      if (deletingActivePeriod) {
        setSelectedPeriod(nextPeriod);
        onResetRecordPage();
        if (!selectionWillChange) {
          await Promise.all([
            refreshAnalysis(null),
            refreshRecords(null),
          ]);
        }
      } else {
        await refreshAnalysis(activePeriod ?? null);
      }
    } catch (deleteError) {
      setDatasetDeleteError(errorMessage(deleteError));
    } finally {
      setDatasetDeleteBusyPeriod(null);
    }
  };

  return {
    datasetDeleteBusyPeriod,
    datasetDeleteError,
    datasetDeleteNotice,
    deleteDatasetPeriod,
    isDataManagementOpen,
    setIsDataManagementOpen,
    fullFile,
    setFullFile,
    fullEmployeeSource,
    setFullEmployeeSource,
    performanceEmployeeSources,
    fullValidation,
    setFullValidation,
    fullBusy,
    fullError,
    setFullError,
    fullNotice,
    setFullNotice,
    fullFileInput,
    correctionSyncAction,
    correctionSyncError,
    setCorrectionSyncError,
    correctionSyncNotice,
    setCorrectionSyncNotice,
    correctionSyncPreview,
    setCorrectionSyncPreview,
    correctionSourcePeriods,
    correctionSourcePeriodsLoading,
    correctionSourcePeriodsError,
    correctionSourceYear,
    setCorrectionSourceYear,
    correctionSourceTw,
    setCorrectionSourceTw,
    availableCorrectionSourceTws,
    correctionPreviewMatchesSelection,
    correctionConflictResolutions,
    setCorrectionConflictResolutions,
    setCorrectionConflictAction,
    unresolvedCorrectionConflicts,
    hideMatchedCorrectionScores,
    setHideMatchedCorrectionScores,
    validateFullData,
    replaceFullData,
    checkPerformanceCorrections,
    syncPerformanceCorrections,
  };
}
