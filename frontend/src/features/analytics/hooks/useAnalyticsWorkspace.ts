import { useEffect, useRef, useState } from 'react';
import * as apiClient from '../../../services/api';
import { useDataset } from '../../../hooks/useDataset';
import {
  APPLICABLE_CLEAN_MODES,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  type StagedPowerPoint,
} from '../constants';

/**
 * Coordinates Analytics workbench dataset state, sidebar sizing, table filters, and PPTX staging/export flows.
 */
export function useAnalyticsWorkspace(isMobile: boolean) {
  const dataset = useDataset();
  const { preview, activeAutoCleanMode, status } = dataset;

  const [autoCleanMode, setAutoCleanMode] = useState('PBN Open');
  const [activeGuide, setActiveGuide] = useState<'pbn' | 'sitasi' | null>(null);
  const [tableFilters, setTableFilters] = useState<Record<string, string[]>>({});
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(!isMobile);
  const [warningDismissed, setWarningDismissed] = useState(false);
  const [showUploadInWorkspace, setShowUploadInWorkspace] = useState(false);
  const [copiedDatasetId, setCopiedDatasetId] = useState(false);
  const [sitasiEsiiiTemplate, setSitasiEsiiiTemplate] = useState<'standard' | 'three-row'>('standard');
  const [stagedPowerPoints, setStagedPowerPoints] = useState<StagedPowerPoint[]>([]);
  const [isStagingCollapsed, setIsStagingCollapsed] = useState(false);
  const [isStagingPowerPoint, setIsStagingPowerPoint] = useState(false);
  const [isCombiningPowerPoints, setIsCombiningPowerPoints] = useState(false);
  const [powerPointStagingError, setPowerPointStagingError] = useState<string | null>(null);
  const [isGeneratingBahanBaperjakat, setIsGeneratingBahanBaperjakat] = useState(false);
  const [bahanBaperjakatError, setBahanBaperjakatError] = useState<string | null>(null);
  const nextStagedPowerPointId = useRef(1);

  useEffect(() => {
    if (!activeGuide) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActiveGuide(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeGuide]);

  const handleCopyDatasetId = () => {
    if (!preview) return;
    void navigator.clipboard?.writeText(preview.dataset_id);
    setCopiedDatasetId(true);
    window.setTimeout(() => setCopiedDatasetId(false), 1500);
  };

  const handleDownloadCsv = () => {
    if (!preview) return;
    apiClient.downloadCsv(preview.dataset_id, preview.selected_sheet, tableFilters);
  };

  const handleDownloadExcel = () => {
    if (!preview) return;
    apiClient.downloadExcel(preview.dataset_id, preview.selected_sheet, tableFilters);
  };

  const handleDownloadPowerPoint = () => {
    if (!preview || !activeAutoCleanMode) return;
    apiClient.downloadPowerPoint(
      preview.dataset_id,
      activeAutoCleanMode,
      preview.selected_sheet,
      tableFilters,
      sitasiEsiiiTemplate,
    );
  };

  const handleStagePowerPoint = async () => {
    if (!preview || !activeAutoCleanMode) return;
    setPowerPointStagingError(null);
    setIsStagingPowerPoint(true);
    try {
      const file = await apiClient.generatePowerPoint(
        preview.dataset_id,
        activeAutoCleanMode,
        preview.selected_sheet,
        tableFilters,
        sitasiEsiiiTemplate,
      );
      const filterLabel = Object.entries(tableFilters)
        .map(([column, values]) => `${column}: ${values.join(', ')}`)
        .join(' · ');
      const templateLabel = activeAutoCleanMode === 'Sitasi Es.III'
        ? sitasiEsiiiTemplate === 'three-row'
          ? ' · 3-row template'
          : ' · 4-row template'
        : activeAutoCleanMode === 'Sitasi Es.IV'
          ? ' · 6 people per slide (default template)'
          : '';
      const id = nextStagedPowerPointId.current++;
      setStagedPowerPoints((staged) => [
        ...staged,
        {
          id,
          label: `${activeAutoCleanMode}${templateLabel}${filterLabel ? ` · ${filterLabel}` : ' · No filters'}`,
          file,
        },
      ]);
      setIsStagingCollapsed(false);
    } catch (stageError) {
      setPowerPointStagingError((stageError as Error).message);
    } finally {
      setIsStagingPowerPoint(false);
    }
  };

  const handleGenerateBahanBaperjakat = async () => {
    if (!preview || activeAutoCleanMode !== 'Sitasi Es.III') return;

    const categoryColumn = preview.columns.find((column) => column.trim().toLowerCase() === 'kategori');
    if (!categoryColumn) {
      setBahanBaperjakatError('Kolom Kategori tidak ditemukan pada sheet yang dipilih.');
      return;
    }

    setBahanBaperjakatError(null);
    setIsGeneratingBahanBaperjakat(true);
    const filtersWithoutCategory = Object.fromEntries(
      Object.entries(tableFilters).filter(([column]) => column.trim().toLowerCase() !== 'kategori'),
    );
    try {
      const presentation = await apiClient.generateBaperjakatPowerPoint(
        preview.dataset_id,
        preview.selected_sheet,
        filtersWithoutCategory,
      );
      apiClient.downloadCombinedPowerPoint(presentation, 'bahan_baperjakat.pptx');
    } catch (generationError) {
      setBahanBaperjakatError(
        generationError instanceof Error ? generationError.message : String(generationError),
      );
    } finally {
      setIsGeneratingBahanBaperjakat(false);
    }
  };

  const handleCombinePowerPoints = async () => {
    setPowerPointStagingError(null);
    setIsCombiningPowerPoints(true);
    try {
      const combinedFile = await apiClient.combinePowerPoints(
        stagedPowerPoints.map((staged) => staged.file),
      );
      apiClient.downloadCombinedPowerPoint(combinedFile);
    } catch (combineError) {
      setPowerPointStagingError((combineError as Error).message);
    } finally {
      setIsCombiningPowerPoints(false);
    }
  };

  const moveStagedPowerPoint = (index: number, offset: -1 | 1) => {
    setStagedPowerPoints((staged) => {
      const next = [...staged];
      const target = index + offset;
      if (target < 0 || target >= next.length) return staged;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const isBusy = status === 'uploading' || status === 'cleaning';
  const hasData = !!preview;
  const canDownloadProfiles = activeAutoCleanMode === 'Sitasi Es.III' || activeAutoCleanMode === 'Sitasi Es.IV';
  const activeFilterCount = Object.keys(tableFilters).length;
  const isApplicableCleanMode = (APPLICABLE_CLEAN_MODES as readonly string[]).includes(autoCleanMode);

  const maxSidebarWidth = Math.max(
    SIDEBAR_MIN_WIDTH,
    Math.min(SIDEBAR_MAX_WIDTH, window.innerWidth * 0.5),
  );
  const resizeSidebar = (width: number) => {
    setSidebarWidth(Math.min(Math.max(width, SIDEBAR_MIN_WIDTH), maxSidebarWidth));
  };

  const handleColumnFilter = (column: string, values: string[]) => {
    setTableFilters((prev) => ({ ...prev, [column]: values }));
  };

  const handleClearColumnFilter = (column: string) => {
    setTableFilters((prev) => {
      const next = { ...prev };
      delete next[column];
      return next;
    });
  };

  const handleResetFilters = () => setTableFilters({});

  return {
    dataset,
    autoCleanMode,
    setAutoCleanMode,
    activeGuide,
    setActiveGuide,
    tableFilters,
    sidebarWidth,
    setSidebarWidth,
    maxSidebarWidth,
    resizeSidebar,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    warningDismissed,
    setWarningDismissed,
    showUploadInWorkspace,
    setShowUploadInWorkspace,
    copiedDatasetId,
    sitasiEsiiiTemplate,
    setSitasiEsiiiTemplate,
    stagedPowerPoints,
    setStagedPowerPoints,
    isStagingCollapsed,
    setIsStagingCollapsed,
    isStagingPowerPoint,
    isCombiningPowerPoints,
    powerPointStagingError,
    isGeneratingBahanBaperjakat,
    bahanBaperjakatError,
    isBusy,
    hasData,
    canDownloadProfiles,
    activeFilterCount,
    isApplicableCleanMode,
    handleCopyDatasetId,
    handleDownloadCsv,
    handleDownloadExcel,
    handleDownloadPowerPoint,
    handleStagePowerPoint,
    handleGenerateBahanBaperjakat,
    handleCombinePowerPoints,
    moveStagedPowerPoint,
    handleColumnFilter,
    handleClearColumnFilter,
    handleResetFilters,
  };
}
