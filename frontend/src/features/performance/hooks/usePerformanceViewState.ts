import { useEffect, useMemo, useState } from 'react';
import {
  readPerformanceRecordsViewState,
  writePerformanceRecordsViewState,
} from '../../../services/performanceCache';
import type { PerformanceRecord } from '../api/performanceTypes';
import type { PerformanceTabId } from '../utils/performanceConstants';
import {
  errorMessage,
  readRecordColumnWidths,
} from '../utils/performanceFormatters';

export function usePerformanceViewState(userCacheKey: string) {
  const savedRecordView = useMemo(
    () => readPerformanceRecordsViewState(userCacheKey),
    [userCacheKey],
  );
  const savedRecordColumnWidths = useMemo(
    () => readRecordColumnWidths(userCacheKey),
    [userCacheKey],
  );
  const savedViewState = savedRecordView.value;

  const [viewStateOwnerKey, setViewStateOwnerKey] = useState(userCacheKey);
  const [activeTab, setActiveTab] = useState<PerformanceTabId>(
    () => savedViewState?.activeTab ?? 'overview',
  );
  const [isOverviewCompareMode, setIsOverviewCompareMode] = useState(false);
  const [isUnitLiteView, setIsUnitLiteView] = useState(false);
  const [isRecordsLiteView, setIsRecordsLiteView] = useState(
    () => savedViewState?.isRecordsLiteView ?? false,
  );
  const [isPerformanceReportOpen, setIsPerformanceReportOpen] = useState(false);
  const [isPerformanceGuideOpen, setIsPerformanceGuideOpen] = useState(false);
  const [isNpkMaksimalRankingOpen, setIsNpkMaksimalRankingOpen] = useState(false);
  const [performanceCacheWarning, setPerformanceCacheWarning] = useState<string | null>(
    () => savedRecordView.error,
  );
  const [isDatasetSidebarOpen, setIsDatasetSidebarOpen] = useState(() => {
    try {
      const stored = window.localStorage.getItem('pbn.performance.sidebar-open');
      return stored === null ? true : stored === 'true';
    } catch {
      return true;
    }
  });

  const toggleDatasetSidebar = () => {
    setIsDatasetSidebarOpen((current) => {
      const next = !current;
      try {
        window.localStorage.setItem('pbn.performance.sidebar-open', String(next));
      } catch {
        // Ignore storage failures in restricted contexts.
      }
      return next;
    });
  };

  useEffect(() => {
    if (!isPerformanceGuideOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsPerformanceGuideOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isPerformanceGuideOpen]);

  const persistViewState = (params: {
    recordPage: number;
    recordSearch: string;
    recordFilterDrafts: Record<string, string>;
    recordFilters: Record<string, string>;
    recordSort: { key: keyof PerformanceRecord; direction: 'asc' | 'desc' };
    selectedPeriod: string | undefined;
  }) => {
    if (viewStateOwnerKey !== userCacheKey) return;
    try {
      writePerformanceRecordsViewState(userCacheKey, {
        activeTab,
        isRecordsLiteView,
        recordPage: params.recordPage,
        recordSearch: params.recordSearch,
        recordFilterDrafts: params.recordFilterDrafts,
        recordFilters: params.recordFilters,
        recordSortKey: params.recordSort.key,
        recordSortDirection: params.recordSort.direction,
        selectedPeriod: params.selectedPeriod ?? null,
      });
    } catch (storageError) {
      setPerformanceCacheWarning(
        `Could not save employee-table settings: ${errorMessage(storageError)}`,
      );
    }
  };

  return {
    savedRecordView,
    savedRecordColumnWidths,
    savedViewState,
    viewStateOwnerKey,
    setViewStateOwnerKey,
    activeTab,
    setActiveTab,
    isOverviewCompareMode,
    setIsOverviewCompareMode,
    isUnitLiteView,
    setIsUnitLiteView,
    isRecordsLiteView,
    setIsRecordsLiteView,
    isDatasetSidebarOpen,
    toggleDatasetSidebar,
    isPerformanceReportOpen,
    setIsPerformanceReportOpen,
    isPerformanceGuideOpen,
    setIsPerformanceGuideOpen,
    isNpkMaksimalRankingOpen,
    setIsNpkMaksimalRankingOpen,
    performanceCacheWarning,
    setPerformanceCacheWarning,
    persistViewState,
  };
}
