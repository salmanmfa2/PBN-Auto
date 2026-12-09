import { useCallback, useEffect, useState } from 'react';
import * as templateApi from '../../../services/api/templates';
import type {
  TemplateInspectionResponse,
  TemplatePreviewSummaryResponse,
  TemplateSlotDetailResponse,
  TemplateSlotKey,
  TemplateSlotListResponse,
  TemplateSlotSummary,
  TemplateVersionCreateResponse,
} from '../types';

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Terjadi kesalahan saat memproses template.';
}

export function useTemplateStudio(initialSlotKey?: TemplateSlotKey) {
  const [slotList, setSlotList] = useState<TemplateSlotListResponse | null>(null);
  const [slots, setSlots] = useState<TemplateSlotSummary[]>([]);
  const [selectedSlotKey, setSelectedSlotKey] = useState<TemplateSlotKey | null>(
    initialSlotKey ?? null,
  );
  const [selectedSlotDetail, setSelectedSlotDetail] =
    useState<TemplateSlotDetailResponse | null>(null);
  const [inspection, setInspection] =
    useState<TemplateInspectionResponse | null>(null);
  const [previewSummary, setPreviewSummary] =
    useState<TemplatePreviewSummaryResponse | null>(null);
  const [previewDownload, setPreviewDownload] = useState<{
    blob: Blob;
    filename: string;
    validationStatus: string | null;
  } | null>(null);

  const [isLoadingSlots, setIsLoadingSlots] = useState(false);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [slotListError, setSlotListError] = useState<string | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [inspectionError, setInspectionError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadSlots = useCallback(async () => {
    setIsLoadingSlots(true);
    setSlotListError(null);
    setError(null);
    try {
      const response = await templateApi.listTemplateSlots();
      setSlotList(response);
      setSlots(response.slots);
      return response;
    } catch (loadError: unknown) {
      const message = getErrorMessage(loadError);
      setSlotListError(message);
      setError(message);
      return null;
    } finally {
      setIsLoadingSlots(false);
    }
  }, []);

  const loadSlotDetail = useCallback(async (slotKey: TemplateSlotKey) => {
    setSelectedSlotKey(slotKey);
    setIsLoadingDetail(true);
    setDetailError(null);
    setError(null);
    try {
      const response = await templateApi.getTemplateSlotDetail(slotKey);
      setSelectedSlotDetail(response);
      return response;
    } catch (detailLoadError: unknown) {
      const message = getErrorMessage(detailLoadError);
      setDetailError(message);
      setError(message);
      setSelectedSlotDetail(null);
      return null;
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  const selectSlot = loadSlotDetail;

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  useEffect(() => {
    if (initialSlotKey) {
      void loadSlotDetail(initialSlotKey);
    }
  }, [initialSlotKey, loadSlotDetail]);

  const inspectFile = useCallback(
    async (slotKey: TemplateSlotKey, file: File) => {
      setIsInspecting(true);
      setInspectionError(null);
      setError(null);
      try {
        const response = await templateApi.inspectTemplateFile(slotKey, file);
        setInspection(response);
        return response;
      } catch (inspectError: unknown) {
        const message = getErrorMessage(inspectError);
        setInspectionError(message);
        setError(message);
        setInspection(null);
        return null;
      } finally {
        setIsInspecting(false);
      }
    },
    [],
  );

  const uploadTemplate = useCallback(
    async (
      slotKey: TemplateSlotKey,
      file: File,
      options?: { notes?: string; activate?: boolean },
    ): Promise<TemplateVersionCreateResponse | null> => {
      setIsUploading(true);
      setUploadError(null);
      setError(null);
      try {
        const response = await templateApi.uploadTemplateVersion(
          slotKey,
          file,
          options,
        );
        setInspection(response.inspection);
        await loadSlotDetail(slotKey);
        await loadSlots();
        return response;
      } catch (uploadFailure: unknown) {
        const message = getErrorMessage(uploadFailure);
        setUploadError(message);
        setError(message);
        return null;
      } finally {
        setIsUploading(false);
      }
    },
    [loadSlotDetail, loadSlots],
  );

  const previewDownloadTemplate = useCallback(
    async (
      slotKey: TemplateSlotKey,
      params?: { file?: File; versionId?: number },
    ) => {
      setIsPreviewing(true);
      setPreviewError(null);
      setError(null);
      try {
        const response = await templateApi.previewTemplateDownload(slotKey, params);
        setPreviewDownload(response);
        return response;
      } catch (previewFailure: unknown) {
        const message = getErrorMessage(previewFailure);
        setPreviewError(message);
        setError(message);
        return null;
      } finally {
        setIsPreviewing(false);
      }
    },
    [],
  );

  const previewSummaryTemplate = useCallback(
    async (
      slotKey: TemplateSlotKey,
      params?: { file?: File; versionId?: number },
    ) => {
      setIsPreviewing(true);
      setPreviewError(null);
      setError(null);
      try {
        const response = await templateApi.previewTemplateSummary(slotKey, params);
        setPreviewSummary(response);
        return response;
      } catch (previewFailure: unknown) {
        const message = getErrorMessage(previewFailure);
        setPreviewError(message);
        setError(message);
        return null;
      } finally {
        setIsPreviewing(false);
      }
    },
    [],
  );

  const activateTemplate = useCallback(
    async (
      slotKey: TemplateSlotKey,
      versionId: number,
      confirmWarnings = false,
    ) => {
      setIsActivating(true);
      setActionError(null);
      setError(null);
      try {
        const response = await templateApi.activateTemplateVersion(
          slotKey,
          versionId,
          confirmWarnings,
        );
        await loadSlotDetail(slotKey);
        await loadSlots();
        return response;
      } catch (activateFailure: unknown) {
        const message = getErrorMessage(activateFailure);
        setActionError(message);
        setError(message);
        return null;
      } finally {
        setIsActivating(false);
      }
    },
    [loadSlotDetail, loadSlots],
  );

  const deleteTemplate = useCallback(
    async (slotKey: TemplateSlotKey, versionId: number) => {
      setIsDeleting(true);
      setActionError(null);
      setError(null);
      try {
        const response = await templateApi.deleteTemplateVersion(slotKey, versionId);
        await loadSlotDetail(slotKey);
        await loadSlots();
        return response;
      } catch (deleteFailure: unknown) {
        const message = getErrorMessage(deleteFailure);
        setActionError(message);
        setError(message);
        return null;
      } finally {
        setIsDeleting(false);
      }
    },
    [loadSlotDetail, loadSlots],
  );

  const resetToDefault = useCallback(
    async (slotKey: TemplateSlotKey, reason?: string) => {
      setIsResetting(true);
      setActionError(null);
      setError(null);
      try {
        const response = await templateApi.resetTemplateSlotToDefault(slotKey, reason);
        setSelectedSlotKey(slotKey);
        setSelectedSlotDetail(response);
        await loadSlots();
        return response;
      } catch (resetFailure: unknown) {
        const message = getErrorMessage(resetFailure);
        setActionError(message);
        setError(message);
        return null;
      } finally {
        setIsResetting(false);
      }
    },
    [loadSlots],
  );

  const clearInspection = useCallback(() => {
    setInspection(null);
    setInspectionError(null);
  }, []);

  const clearPreview = useCallback(() => {
    setPreviewSummary(null);
    setPreviewDownload(null);
    setPreviewError(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
    setSlotListError(null);
    setDetailError(null);
    setInspectionError(null);
    setUploadError(null);
    setPreviewError(null);
    setActionError(null);
  }, []);

  const downloadBundledDefault = useCallback(
    async (slotKey: TemplateSlotKey) => {
      setIsPreviewing(true);
      setPreviewError(null);
      setError(null);
      try {
        return await templateApi.downloadBundledDefaultTemplate(slotKey);
      } catch (downloadError: unknown) {
        const message = getErrorMessage(downloadError);
        setPreviewError(message);
        setError(message);
        return null;
      } finally {
        setIsPreviewing(false);
      }
    },
    [],
  );

  const downloadVersion = useCallback(
    async (slotKey: TemplateSlotKey, versionId: number) => {
      setIsPreviewing(true);
      setPreviewError(null);
      setError(null);
      try {
        return await templateApi.downloadTemplateVersion(slotKey, versionId);
      } catch (downloadError: unknown) {
        const message = getErrorMessage(downloadError);
        setPreviewError(message);
        setError(message);
        return null;
      } finally {
        setIsPreviewing(false);
      }
    },
    [],
  );

  const isLoading =
    isLoadingSlots
    || isLoadingDetail
    || isInspecting
    || isUploading
    || isPreviewing
    || isActivating
    || isResetting
    || isDeleting;

  return {
    slotList,
    slots,
    storageConfigured: slotList?.storage_configured ?? false,
    selectedSlotKey,
    setSelectedSlotKey,
    selectedSlotDetail,
    slotDetail: selectedSlotDetail,
    inspection,
    previewSummary,
    previewDownload,
    isLoadingSlots,
    isLoadingDetail,
    isInspecting,
    isUploading,
    isPreviewing,
    isActivating,
    isResetting,
    isDeleting,
    isLoading,
    slotListError,
    detailError,
    inspectionError,
    uploadError,
    previewError,
    actionError,
    error,
    loadSlots,
    reloadSlots: loadSlots,
    loadSlotDetail,
    selectSlot,
    inspectFile,
    inspectTemplateFile: inspectFile,
    uploadTemplate,
    uploadTemplateVersion: uploadTemplate,
    previewDownloadTemplate,
    previewTemplateDownload: previewDownloadTemplate,
    previewSummaryTemplate,
    previewTemplateSummary: previewSummaryTemplate,
    activateTemplate,
    activateTemplateVersion: activateTemplate,
    deleteTemplate,
    deleteTemplateVersion: deleteTemplate,
    resetToDefault,
    rollbackToDefault: resetToDefault,
    downloadBundledDefault,
    downloadTemplateVersion: downloadVersion,
    clearInspection,
    clearPreview,
    clearError,
  };
}
