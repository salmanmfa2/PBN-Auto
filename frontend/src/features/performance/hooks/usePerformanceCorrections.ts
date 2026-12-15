import { useCallback, useEffect, useRef, useState } from 'react';
import {
  readPerformanceCache,
  writePerformanceCache,
} from '../../../services/performanceCache';
import * as apiClient from '../api/performanceApi';
import type {
  PerformanceCorrectionBatchResult,
  PerformanceCorrectionEditLogPage,
  PerformanceCorrectionEditResult,
  PerformanceRecord,
} from '../api/performanceTypes';
import { errorMessage, saveExcelFile } from '../utils/performanceFormatters';

interface UsePerformanceCorrectionsOptions {
  userCacheKey: string;
  analysisPeriod: string | undefined;
  recordDataPeriod: string | undefined;
  setPerformanceCacheWarning: (warning: string | null) => void;
  updateVisibleCorrectionRecord: (result: PerformanceCorrectionEditResult) => void;
  invalidatePerformanceBrowserCache: (period?: string) => Promise<void>;
  refreshAnalysis: (requestedPeriod?: string | null) => Promise<void>;
  refreshRecords: (requestedPeriod?: string | null) => Promise<void>;
}

export function usePerformanceCorrections({
  userCacheKey,
  analysisPeriod,
  recordDataPeriod,
  setPerformanceCacheWarning,
  updateVisibleCorrectionRecord,
  invalidatePerformanceBrowserCache,
  refreshAnalysis,
  refreshRecords,
}: UsePerformanceCorrectionsOptions) {
  const [correctionEditTarget, setCorrectionEditTarget] = useState<{
    record: PerformanceRecord;
    period: string;
  } | null>(null);
  const [correctionEditValue, setCorrectionEditValue] = useState('');
  const [correctionEditBusy, setCorrectionEditBusy] = useState(false);
  const [correctionEditError, setCorrectionEditError] = useState<string | null>(null);
  const [correctionEditNotice, setCorrectionEditNotice] = useState<string | null>(null);

  const [isBatchCorrectionOpen, setIsBatchCorrectionOpen] = useState(false);
  const [batchCorrectionFile, setBatchCorrectionFile] = useState<File | null>(null);
  const [batchCorrectionBusy, setBatchCorrectionBusy] = useState(false);
  const [batchCorrectionTemplateBusy, setBatchCorrectionTemplateBusy] = useState(false);
  const [batchCorrectionError, setBatchCorrectionError] = useState<string | null>(null);
  const [batchCorrectionNotice, setBatchCorrectionNotice] = useState<string | null>(null);
  const batchCorrectionFileInput = useRef<HTMLInputElement>(null);

  const [isCorrectionLogOpen, setIsCorrectionLogOpen] = useState(false);
  const [correctionLogPage, setCorrectionLogPage] = useState(1);
  const [correctionLogData, setCorrectionLogData] =
    useState<PerformanceCorrectionEditLogPage | null>(null);
  const [correctionLogLoading, setCorrectionLogLoading] = useState(false);
  const [correctionLogValidated, setCorrectionLogValidated] = useState(false);
  const [correctionLogActionId, setCorrectionLogActionId] = useState<number | null>(null);
  const [correctionLogError, setCorrectionLogError] = useState<string | null>(null);
  const [correctionLogNotice, setCorrectionLogNotice] = useState<string | null>(null);
  const correctionLogRequestId = useRef(0);

  const resetCorrectionState = useCallback(() => {
    correctionLogRequestId.current += 1;
    setCorrectionEditTarget(null);
    setCorrectionEditBusy(false);
    setCorrectionEditError(null);
    setCorrectionEditNotice(null);
    setIsBatchCorrectionOpen(false);
    setBatchCorrectionFile(null);
    setBatchCorrectionBusy(false);
    setBatchCorrectionTemplateBusy(false);
    setBatchCorrectionError(null);
    setBatchCorrectionNotice(null);
    setIsCorrectionLogOpen(false);
    setCorrectionLogLoading(false);
    setCorrectionLogPage(1);
    setCorrectionLogData(null);
    setCorrectionLogValidated(false);
    setCorrectionLogError(null);
    setCorrectionLogNotice(null);
    setCorrectionLogActionId(null);
  }, []);

  const resetCorrectionLogCacheState = useCallback(() => {
    correctionLogRequestId.current += 1;
    setCorrectionLogLoading(false);
    setCorrectionLogData(null);
    setCorrectionLogValidated(false);
  }, []);

  const refreshCorrectionEditLogs = useCallback(async (page: number) => {
    const requestId = ++correctionLogRequestId.current;
    const logPeriod = analysisPeriod ?? undefined;
    const cacheKey = `correction-logs:${logPeriod ?? 'none'}:${page}`;
    setCorrectionLogPage(page);
    setCorrectionLogLoading(true);
    setCorrectionLogValidated(false);
    setCorrectionLogError(null);
    try {
      const cached = await readPerformanceCache<PerformanceCorrectionEditLogPage>(
        userCacheKey,
        cacheKey,
      );
      if (requestId === correctionLogRequestId.current && cached) {
        setCorrectionLogData(cached);
      }
    } catch (cacheError) {
      if (requestId === correctionLogRequestId.current) {
        setPerformanceCacheWarning(
          `Could not read the correction-log browser cache: ${errorMessage(cacheError)}`,
        );
      }
    }
    try {
      const result = await apiClient.getPerformanceCorrectionEditLog(page, 50, logPeriod);
      if (requestId === correctionLogRequestId.current) {
        setCorrectionLogData(result);
        setCorrectionLogValidated(true);
        try {
          await writePerformanceCache(userCacheKey, cacheKey, result);
        } catch (cacheError) {
          setPerformanceCacheWarning(
            `Could not save the correction log in the browser cache: ${errorMessage(cacheError)}`,
          );
        }
      }
    } catch (loadError) {
      if (requestId === correctionLogRequestId.current) {
        setCorrectionLogError(errorMessage(loadError));
      }
    } finally {
      if (requestId === correctionLogRequestId.current) {
        setCorrectionLogLoading(false);
      }
    }
  }, [analysisPeriod, setPerformanceCacheWarning, userCacheKey]);

  useEffect(() => {
    if (!isCorrectionLogOpen) return;
    void refreshCorrectionEditLogs(1);
  }, [analysisPeriod, isCorrectionLogOpen, refreshCorrectionEditLogs]);

  useEffect(() => {
    if (!correctionEditTarget && !isCorrectionLogOpen && !isBatchCorrectionOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (
        correctionLogActionId !== null
        || correctionEditBusy
        || batchCorrectionBusy
        || batchCorrectionTemplateBusy
      ) return;
      setCorrectionEditTarget(null);
      setIsCorrectionLogOpen(false);
      setIsBatchCorrectionOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    correctionEditBusy,
    batchCorrectionBusy,
    batchCorrectionTemplateBusy,
    correctionEditTarget,
    correctionLogActionId,
    isBatchCorrectionOpen,
    isCorrectionLogOpen,
  ]);

  const openCorrectionEditor = (record: PerformanceRecord, period: string) => {
    setCorrectionEditTarget({ record, period });
    setCorrectionEditValue(record.nilai_koreksi === null ? '' : String(record.nilai_koreksi));
    setCorrectionEditError(null);
    setCorrectionEditNotice(null);
  };

  const submitCorrectionEdit = async () => {
    if (!correctionEditTarget) return;
    const value = Number(correctionEditValue);
    if (
      correctionEditValue.trim() === ''
      || !Number.isFinite(value)
      || value < -5
      || value > 5
    ) {
      setCorrectionEditError('Nilai Koreksi harus berupa angka antara -5 dan 5 (termasuk batasnya).');
      return;
    }
    setCorrectionEditBusy(true);
    setCorrectionEditError(null);
    setCorrectionEditNotice(null);
    try {
      const result = await apiClient.updatePerformanceCorrection({
        period: correctionEditTarget.period,
        nip: correctionEditTarget.record.nip,
        nilai_koreksi: value,
      });
      setCorrectionEditTarget(null);
      if (!result.changed) {
        setCorrectionEditNotice('Nilai Koreksi tidak berubah.');
        return;
      }
      updateVisibleCorrectionRecord(result);
      setCorrectionEditNotice(
        `Nilai Koreksi untuk NIP ${result.nip} tersimpan dan NKP Akhir dihitung ulang.`,
      );
      await invalidatePerformanceBrowserCache(result.period);
      await Promise.all([
        analysisPeriod === result.period ? refreshAnalysis(result.period) : Promise.resolve(),
        recordDataPeriod === result.period ? refreshRecords(result.period) : Promise.resolve(),
      ]);
    } catch (saveError) {
      setCorrectionEditError(errorMessage(saveError));
    } finally {
      setCorrectionEditBusy(false);
    }
  };

  const openCorrectionLog = () => {
    setCorrectionLogNotice(null);
    setCorrectionLogError(null);
    setIsCorrectionLogOpen(true);
    void refreshCorrectionEditLogs(1);
  };

  const openBatchCorrection = () => {
    setBatchCorrectionError(null);
    setBatchCorrectionNotice(null);
    setBatchCorrectionFile(null);
    if (batchCorrectionFileInput.current) {
      batchCorrectionFileInput.current.value = '';
    }
    setIsBatchCorrectionOpen(true);
  };

  const downloadBatchCorrectionTemplate = async () => {
    setBatchCorrectionTemplateBusy(true);
    setBatchCorrectionError(null);
    try {
      const template = await apiClient.downloadPerformanceCorrectionBatchTemplate();
      saveExcelFile(template, 'template-koreksi.xlsx');
    } catch (downloadError) {
      setBatchCorrectionError(errorMessage(downloadError));
    } finally {
      setBatchCorrectionTemplateBusy(false);
    }
  };

  const submitBatchCorrection = async () => {
    if (!recordDataPeriod) {
      setBatchCorrectionError('Tidak ada periode dataset yang sedang ditampilkan.');
      return;
    }
    if (!batchCorrectionFile) {
      setBatchCorrectionError('Pilih file template koreksi berformat .xlsx terlebih dahulu.');
      return;
    }

    setBatchCorrectionBusy(true);
    setBatchCorrectionError(null);
    try {
      const result: PerformanceCorrectionBatchResult =
        await apiClient.batchUpdatePerformanceCorrections(batchCorrectionFile, recordDataPeriod);
      setIsBatchCorrectionOpen(false);
      setBatchCorrectionFile(null);
      if (batchCorrectionFileInput.current) {
        batchCorrectionFileInput.current.value = '';
      }
      setBatchCorrectionNotice(
        `Batch koreksi ${result.period} selesai: ${result.updated_count} diperbarui, `
        + `${result.unchanged_count} tidak berubah dari ${result.input_count} NIP.`,
      );
      if (result.updated_count === 0) return;

      await invalidatePerformanceBrowserCache(result.period);
      await Promise.all([
        refreshAnalysis(result.period),
        refreshRecords(result.period),
        isCorrectionLogOpen ? refreshCorrectionEditLogs(1) : Promise.resolve(),
      ]);
    } catch (batchError) {
      setBatchCorrectionError(errorMessage(batchError));
    } finally {
      setBatchCorrectionBusy(false);
    }
  };

  const undoCorrectionEdit = async (logId: number) => {
    const selectedLog = correctionLogData?.records.find((log) => log.id === logId);
    if (!selectedLog || !correctionLogValidated) return;
    if (!window.confirm(
      `Pulihkan Nilai Koreksi sebelum perubahan ${selectedLog.edited_at} untuk NIP ${selectedLog.nip} pada ${selectedLog.period}? Semua edit setelah perubahan ini untuk NIP dan periode yang sama juga akan dihapus.`,
    )) {
      return;
    }
    setCorrectionLogActionId(logId);
    setCorrectionLogError(null);
    setCorrectionLogNotice(null);
    try {
      const result = await apiClient.undoPerformanceCorrectionEdit(logId);
      updateVisibleCorrectionRecord(result);
      setCorrectionLogNotice(
        `Nilai Koreksi NIP ${result.nip} pada ${result.period} dipulihkan; edit berikutnya untuk pegawai dan periode tersebut dihapus.`,
      );
      await invalidatePerformanceBrowserCache(result.period);
      await Promise.all([
        refreshCorrectionEditLogs(1),
        analysisPeriod === result.period ? refreshAnalysis(result.period) : Promise.resolve(),
        recordDataPeriod === result.period ? refreshRecords(result.period) : Promise.resolve(),
      ]);
    } catch (undoError) {
      setCorrectionLogError(errorMessage(undoError));
    } finally {
      setCorrectionLogActionId(null);
    }
  };

  return {
    correctionEditTarget,
    setCorrectionEditTarget,
    correctionEditValue,
    setCorrectionEditValue,
    correctionEditBusy,
    correctionEditError,
    correctionEditNotice,
    isBatchCorrectionOpen,
    setIsBatchCorrectionOpen,
    batchCorrectionFile,
    setBatchCorrectionFile,
    batchCorrectionBusy,
    batchCorrectionTemplateBusy,
    batchCorrectionError,
    setBatchCorrectionError,
    batchCorrectionNotice,
    batchCorrectionFileInput,
    isCorrectionLogOpen,
    setIsCorrectionLogOpen,
    correctionLogPage,
    correctionLogData,
    correctionLogLoading,
    correctionLogValidated,
    correctionLogActionId,
    correctionLogError,
    correctionLogNotice,
    resetCorrectionState,
    resetCorrectionLogCacheState,
    refreshCorrectionEditLogs,
    openCorrectionEditor,
    submitCorrectionEdit,
    openCorrectionLog,
    openBatchCorrection,
    downloadBatchCorrectionTemplate,
    submitBatchCorrection,
    undoCorrectionEdit,
  };
}
