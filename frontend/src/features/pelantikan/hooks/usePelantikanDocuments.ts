import { useCallback, useEffect, useMemo, useState } from 'react';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type { PelantikanAgendaDetail } from '../../../types';
import type { ChoiceState } from '../types';
import {
  buildDownloadableGroups,
  buildPreviewGroups,
} from '../utils/pelantikanGrouping';
import { getErrorMessage } from '../utils/pelantikanHelpers';

export interface UsePelantikanDocumentsOptions {
  agendaId?: string;
  agenda: PelantikanAgendaDetail | null;
  choices: ChoiceState;
  choicesDirty: boolean;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
  onAgendaRefreshed: (refreshed: PelantikanAgendaDetail) => void;
}

export function usePelantikanDocuments({
  agendaId,
  agenda,
  choices,
  choicesDirty,
  setError,
  setNotice,
  onAgendaRefreshed,
}: UsePelantikanDocumentsOptions) {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [excludedDocumentKeys, setExcludedDocumentKeys] = useState<Set<string>>(
    () => new Set(),
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingAppendix, setIsGeneratingAppendix] = useState(false);
  const [isExportingMonitoring, setIsExportingMonitoring] = useState(false);

  useEffect(() => {
    if (!isPreviewOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPreviewOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPreviewOpen]);

  const previewGroups = useMemo(
    () => buildPreviewGroups(agenda, choices),
    [agenda, choices],
  );

  const downloadableDocumentGroups = useMemo(
    () => buildDownloadableGroups(previewGroups, choices),
    [choices, previewGroups],
  );

  const selectedDownloadGroups = useMemo(
    () => downloadableDocumentGroups.filter((group) => !excludedDocumentKeys.has(group.key)),
    [downloadableDocumentGroups, excludedDocumentKeys],
  );

  const selectedDownloadPersonIds = useMemo(
    () => selectedDownloadGroups.flatMap((group) => group.personIds),
    [selectedDownloadGroups],
  );

  const resetExcludedDocuments = useCallback(() => {
    setExcludedDocumentKeys(new Set());
  }, []);

  const toggleDocumentDownload = useCallback((key: string) => {
    setExcludedDocumentKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }, []);

  const openPreview = useCallback(() => {
    setIsPreviewOpen(true);
  }, []);

  const closePreview = useCallback(() => {
    setIsPreviewOpen(false);
  }, []);

  const generateDocuments = useCallback(async () => {
    if (!agendaId || choicesDirty || selectedDownloadGroups.length === 0) return;
    setError(null);
    setNotice(null);
    setIsGenerating(true);
    try {
      const blob = await pelantikanApi.generateSelectedPelantikanDocuments(
        agendaId,
        selectedDownloadPersonIds,
      );
      const isSingleDocx = blob.type
        === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      const extension = isSingleDocx ? 'docx' : 'zip';
      pelantikanApi.downloadPelantikanDocuments(
        blob,
        `undangan_pelantikan_${agenda?.tanggal_pelantikan}.${extension}`,
      );
      setIsPreviewOpen(false);
      setNotice(
        isSingleDocx
          ? 'Dokumen ND berhasil dibuat dan diunduh.'
          : 'Dokumen ND berhasil dibuat sebagai ZIP dan diunduh.',
      );
      const refreshed = await pelantikanApi.getPelantikanAgenda(agendaId);
      onAgendaRefreshed(refreshed);
    } catch (generationError) {
      setError(getErrorMessage(generationError));
    } finally {
      setIsGenerating(false);
    }
  }, [
    agenda?.tanggal_pelantikan,
    agendaId,
    choicesDirty,
    onAgendaRefreshed,
    selectedDownloadGroups.length,
    selectedDownloadPersonIds,
    setError,
    setNotice,
  ]);

  const generateAppendix = useCallback(async () => {
    if (!agendaId || choicesDirty || isGeneratingAppendix) return;
    setError(null);
    setNotice(null);
    setIsGeneratingAppendix(true);
    try {
      const blob = await pelantikanApi.generatePelantikanAppendix(agendaId);
      pelantikanApi.downloadPelantikanAppendix(
        blob,
        `lampiran_nd_pengantar_${agenda?.tanggal_pelantikan}.docx`,
      );
      setNotice('Lampiran ND Pengantar berhasil dibuat dan diunduh.');
    } catch (generationError) {
      setError(getErrorMessage(generationError));
    } finally {
      setIsGeneratingAppendix(false);
    }
  }, [
    agenda?.tanggal_pelantikan,
    agendaId,
    choicesDirty,
    isGeneratingAppendix,
    setError,
    setNotice,
  ]);

  const exportMonitoring = useCallback(async () => {
    if (!agendaId || choicesDirty) return;
    setError(null);
    setIsExportingMonitoring(true);
    try {
      const blob = await pelantikanApi.exportPelantikanMonitoring(agendaId);
      pelantikanApi.downloadPelantikanMonitoring(
        blob,
        `monitoring_pelantikan_${agenda?.tanggal_pelantikan}.xlsx`,
      );
    } catch (exportError) {
      setError(getErrorMessage(exportError));
    } finally {
      setIsExportingMonitoring(false);
    }
  }, [agenda?.tanggal_pelantikan, agendaId, choicesDirty, setError]);

  return {
    isPreviewOpen,
    openPreview,
    closePreview,
    excludedDocumentKeys,
    resetExcludedDocuments,
    toggleDocumentDownload,
    previewGroups,
    downloadableDocumentGroups,
    selectedDownloadGroups,
    selectedDownloadPersonIds,
    isGenerating,
    isGeneratingAppendix,
    isExportingMonitoring,
    generateDocuments,
    generateAppendix,
    exportMonitoring,
  };
}
