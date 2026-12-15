import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import * as apiClient from '../../../services/api';
import type {
  DatabaseMaintenancePreview,
  DatabaseMaintenanceResult,
  DatabaseMaintenanceTarget,
  LegacyDatabaseUploadPreview,
  PbnOpenDataSourceSyncStatus,
} from '../../../types';

interface UseAdminDatabaseOptions {
  canManageAdmin: boolean;
  canViewAdminTools: boolean;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
}

export function useAdminDatabase({
  canManageAdmin,
  canViewAdminTools,
  setError,
  setNotice,
}: UseAdminDatabaseOptions) {
  const [databaseFile, setDatabaseFile] = useState<File | null>(null);
  const [isDraggingDatabaseCsv, setIsDraggingDatabaseCsv] = useState(false);
  const [databasePreview, setDatabasePreview] = useState<DatabaseMaintenancePreview | null>(null);
  const [databaseTargets, setDatabaseTargets] = useState<DatabaseMaintenanceTarget[]>([]);
  const [selectedDatabaseTarget, setSelectedDatabaseTarget] = useState('fetch_pbnopen');
  const [isLoadingDatabaseTargets, setIsLoadingDatabaseTargets] = useState(false);
  const [sourceSyncStatus, setSourceSyncStatus] = useState<PbnOpenDataSourceSyncStatus | null>(null);
  const [isLoadingSourceSync, setIsLoadingSourceSync] = useState(canViewAdminTools);
  const [sourceSyncError, setSourceSyncError] = useState<string | null>(null);
  const [isPreviewingDatabaseChange, setIsPreviewingDatabaseChange] = useState(false);
  const [isApplyingDatabaseChange, setIsApplyingDatabaseChange] = useState(false);
  const [showSourceDialog, setShowSourceDialog] = useState(false);
  const [databaseDialogError, setDatabaseDialogError] = useState<string | null>(null);
  const [databaseApplyFailed, setDatabaseApplyFailed] = useState(false);
  const databaseFileInput = useRef<HTMLInputElement>(null);

  const [legacyYear, setLegacyYear] = useState(String(new Date().getFullYear()));
  const [legacyQuarter, setLegacyQuarter] = useState('Q1');
  const [legacyFile, setLegacyFile] = useState<File | null>(null);
  const [isDraggingLegacyFile, setIsDraggingLegacyFile] = useState(false);
  const [legacyPreview, setLegacyPreview] = useState<LegacyDatabaseUploadPreview | null>(null);
  const [legacyBusy, setLegacyBusy] = useState(false);
  const [legacyError, setLegacyError] = useState<string | null>(null);
  const legacyFileInput = useRef<HTMLInputElement>(null);

  const refreshSourceSyncStatus = useCallback(async () => {
    if (!canViewAdminTools) {
      setSourceSyncStatus(null);
      setIsLoadingSourceSync(false);
      return;
    }
    setIsLoadingSourceSync(true);
    setSourceSyncError(null);
    try {
      setSourceSyncStatus(await apiClient.getPbnOpenDataSourceSyncStatus());
    } catch (loadError) {
      setSourceSyncError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoadingSourceSync(false);
    }
  }, [canViewAdminTools]);

  useEffect(() => {
    void refreshSourceSyncStatus();
  }, [refreshSourceSyncStatus]);

  const closeSourceDialog = useCallback(() => {
    if (databaseDialogError) setError(databaseDialogError);
    setShowSourceDialog(false);
  }, [databaseDialogError, setError]);

  useEffect(() => {
    if (!showSourceDialog || isPreviewingDatabaseChange || isApplyingDatabaseChange) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeSourceDialog();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showSourceDialog, isPreviewingDatabaseChange, isApplyingDatabaseChange, closeSourceDialog]);

  const openDatabaseDialog = (targetKey = 'fetch_pbnopen') => {
    setError(null);
    setDatabaseFile(null);
    setDatabasePreview(null);
    setDatabaseDialogError(null);
    setDatabaseApplyFailed(false);
    setSelectedDatabaseTarget(targetKey);
    setShowSourceDialog(true);
    if (!canManageAdmin) return;

    setIsLoadingDatabaseTargets(true);
    void apiClient
      .getDatabaseMaintenanceTargets()
      .then((targets) => {
        setDatabaseTargets(targets);
        if (!targets.some((target) => target.key === targetKey)) {
          setDatabaseDialogError(`The table '${targetKey}' is not available for maintenance.`);
        }
      })
      .catch((loadError: unknown) => {
        setDatabaseDialogError(loadError instanceof Error ? loadError.message : String(loadError));
      })
      .finally(() => setIsLoadingDatabaseTargets(false));
  };

  const refreshDatabaseTargets = useCallback(async () => {
    if (!canManageAdmin) return;
    setIsLoadingDatabaseTargets(true);
    setDatabaseDialogError(null);
    setDatabasePreview(null);
    setDatabaseFile(null);
    setDatabaseApplyFailed(false);
    if (databaseFileInput.current) databaseFileInput.current.value = '';
    try {
      const targets = await apiClient.getDatabaseMaintenanceTargets();
      setDatabaseTargets(targets);
      if (!targets.some((target) => target.key === selectedDatabaseTarget) && targets.length > 0) {
        setSelectedDatabaseTarget(targets[0].key);
      }
    } catch (loadError: unknown) {
      setDatabaseDialogError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoadingDatabaseTargets(false);
    }
  }, [canManageAdmin, selectedDatabaseTarget]);

  const handleDatabaseFileSelect = (file: File | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv') && file.type !== 'text/csv') {
      setDatabaseDialogError('Format file harus berupa CSV (.csv).');
      return;
    }
    setDatabaseFile(file);
    setDatabasePreview(null);
    setDatabaseDialogError(null);
    setDatabaseApplyFailed(false);
  };

  const handleDatabaseDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingDatabaseCsv(false);
    if (isPreviewingDatabaseChange || isApplyingDatabaseChange) return;
    handleDatabaseFileSelect(event.dataTransfer.files?.[0] ?? null);
  };

  const previewDatabaseChange = async () => {
    const target = databaseTargets.find((item) => item.key === selectedDatabaseTarget);
    if (!target || (!databaseFile && target.operation !== 'sync')) return;
    setDatabaseDialogError(null);
    setNotice(null);
    setIsPreviewingDatabaseChange(true);
    try {
      const result: DatabaseMaintenancePreview = target.operation === 'sync'
        ? await apiClient.previewDatabaseEmployeeSync(target.key)
        : await apiClient.previewDatabaseMaintenanceCsv(target.key, databaseFile!);
      setDatabasePreview(result);
    } catch (previewError) {
      setDatabasePreview(null);
      setDatabaseDialogError(previewError instanceof Error ? previewError.message : String(previewError));
    } finally {
      setIsPreviewingDatabaseChange(false);
    }
  };

  const applyDatabaseChange = async () => {
    const target = databaseTargets.find((item) => item.key === selectedDatabaseTarget);
    if (!target || !databasePreview || (!databaseFile && target.operation !== 'sync')) return;
    setDatabaseDialogError(null);
    setNotice(null);
    setIsApplyingDatabaseChange(true);
    try {
      const result: DatabaseMaintenanceResult = target.operation === 'sync'
        ? await apiClient.syncDatabaseEmployeeTable(target.key)
        : await apiClient.applyDatabaseMaintenanceCsv(target.key, databaseFile!);
      setNotice(
        `Tabel ${target.table_name} berhasil diproses: ${result.row_count.toLocaleString()} baris; `
          + `${result.inserted_count.toLocaleString()} ditambahkan, `
          + `${result.updated_count.toLocaleString()} diperbarui, `
          + `${result.deleted_count.toLocaleString()} dihapus.`,
      );
      setShowSourceDialog(false);
      setDatabasePreview(null);
      setDatabaseFile(null);
      if (databaseFileInput.current) databaseFileInput.current.value = '';
      if (target.key === 'fetch_pbnopen' || target.key === 'dt_employee') {
        await refreshSourceSyncStatus();
      }
    } catch (applyError) {
      setDatabaseApplyFailed(true);
      setDatabaseDialogError(applyError instanceof Error ? applyError.message : String(applyError));
    } finally {
      setIsApplyingDatabaseChange(false);
    }
  };

  const handleLegacyFileSelect = (file: File | null) => {
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      setLegacyError('Format file harus berupa .csv, .xlsx, atau .xls.');
      return;
    }
    setLegacyFile(file);
    setLegacyPreview(null);
    setLegacyError(null);
  };

  const handleLegacyDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDraggingLegacyFile(false);
    if (legacyBusy) return;
    handleLegacyFileSelect(event.dataTransfer.files?.[0] ?? null);
  };

  const previewLegacyUpload = async () => {
    if (!legacyFile) return;
    const parsedYear = Number(legacyYear);
    if (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100) {
      setLegacyError('Tahun legacy harus berupa angka antara 2000 dan 2100.');
      return;
    }
    const parsedQuarter = Number(legacyQuarter.replace('Q', ''));
    setLegacyBusy(true);
    setLegacyError(null);
    setNotice(null);
    try {
      setLegacyPreview(await apiClient.previewLegacyDatabaseUpload(parsedYear, parsedQuarter, legacyFile));
    } catch (previewError) {
      setLegacyPreview(null);
      setLegacyError(previewError instanceof Error ? previewError.message : String(previewError));
    } finally {
      setLegacyBusy(false);
    }
  };

  const createLegacyUpload = async () => {
    if (!legacyFile || !legacyPreview) return;
    const parsedYear = Number(legacyYear);
    const parsedQuarter = Number(legacyQuarter.replace('Q', ''));
    setLegacyBusy(true);
    setLegacyError(null);
    setNotice(null);
    try {
      const result = await apiClient.createLegacyDatabaseUpload(parsedYear, parsedQuarter, legacyFile);
      setNotice(
        `Database legacy ${result.period} berhasil dibuat: `
          + `${result.row_count.toLocaleString()} baris pada ${result.source_table}, `
          + `${result.inserted_count.toLocaleString()} pegawai ditambahkan, `
          + `${result.updated_count.toLocaleString()} diperbarui, `
          + `${result.deleted_count.toLocaleString()} dihapus.`,
      );
      setLegacyPreview(null);
      setLegacyFile(null);
      if (legacyFileInput.current) legacyFileInput.current.value = '';
      await refreshDatabaseTargets();
    } catch (createError) {
      setLegacyError(createError instanceof Error ? createError.message : String(createError));
    } finally {
      setLegacyBusy(false);
    }
  };

  return {
    databaseFile,
    isDraggingDatabaseCsv,
    setIsDraggingDatabaseCsv,
    databasePreview,
    databaseTargets,
    selectedDatabaseTarget,
    setSelectedDatabaseTarget,
    isLoadingDatabaseTargets,
    sourceSyncStatus,
    isLoadingSourceSync,
    sourceSyncError,
    isPreviewingDatabaseChange,
    isApplyingDatabaseChange,
    showSourceDialog,
    databaseDialogError,
    setDatabaseDialogError,
    databaseApplyFailed,
    setDatabaseApplyFailed,
    databaseFileInput,
    refreshSourceSyncStatus,
    closeSourceDialog,
    openDatabaseDialog,
    refreshDatabaseTargets,
    handleDatabaseFileSelect,
    handleDatabaseDrop,
    previewDatabaseChange,
    applyDatabaseChange,
    setDatabaseFile,
    setDatabasePreview,
    legacyYear,
    setLegacyYear,
    legacyQuarter,
    setLegacyQuarter,
    legacyFile,
    setLegacyFile,
    isDraggingLegacyFile,
    setIsDraggingLegacyFile,
    legacyPreview,
    setLegacyPreview,
    legacyBusy,
    legacyError,
    setLegacyError,
    legacyFileInput,
    handleLegacyFileSelect,
    handleLegacyDrop,
    previewLegacyUpload,
    createLegacyUpload,
  };
}
