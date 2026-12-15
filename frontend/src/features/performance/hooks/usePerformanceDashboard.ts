import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  readPerformanceCache,
  writePerformanceCache,
} from '../../../services/performanceCache';
import * as apiClient from '../api/performanceApi';
import type {
  PerformanceDashboardResponse,
  PerformanceInsight,
  PerformanceMetricComparison,
} from '../api/performanceTypes';
import {
  FILTER_REFRESH_DEBOUNCE_MS,
  INITIAL_MODULE_LOAD_TASKS,
  type ModuleLoadTaskId,
  type ModuleLoadTasks,
  type UnitSortState,
} from '../utils/performanceConstants';
import {
  errorMessage,
  makeDashboardCacheKey,
  saveExcelFile,
} from '../utils/performanceFormatters';
import {
  filterUnitHierarchyBySearch,
  sortUnitHierarchy,
} from '../utils/unitHierarchy';

interface UsePerformanceDashboardOptions {
  userCacheKey: string;
  initialSelectedPeriod: string | undefined;
  setPerformanceCacheWarning: (warning: string | null) => void;
  onDatasetPeriodLoaded: (period: string) => void;
}

export function usePerformanceDashboard({
  userCacheKey,
  initialSelectedPeriod,
  setPerformanceCacheWarning,
  onDatasetPeriodLoaded,
}: UsePerformanceDashboardOptions) {
  const [analysis, setAnalysis] = useState<PerformanceDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDashboardRefreshing, setIsDashboardRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<string | undefined>(
    () => initialSelectedPeriod,
  );

  const [selectedUnit, setSelectedUnit] = useState<string[]>([]);
  const [selectedEselonIII, setSelectedEselonIII] = useState<string[]>([]);
  const [selectedEselonIV, setSelectedEselonIV] = useState<string[]>([]);
  const [selectedEselon, setSelectedEselon] = useState<string[]>([]);
  const [selectedUnitEselon, setSelectedUnitEselon] = useState<string[]>([]);

  const [expandedUnits, setExpandedUnits] = useState<string[]>([]);
  const [collapsedSearchUnitKeys, setCollapsedSearchUnitKeys] = useState<string[]>([]);
  const [unitSort, setUnitSort] = useState<UnitSortState>(null);
  const [unitSearch, setUnitSearch] = useState('');
  const [unitExportBusy, setUnitExportBusy] = useState(false);
  const [unitExportError, setUnitExportError] = useState<string | null>(null);
  const [comparisonTarget, setComparisonTarget] = useState<{
    label: string;
    comparison: Record<string, PerformanceMetricComparison> | null;
    loading: boolean;
    error: string | null;
  } | null>(null);

  const [insight, setInsight] = useState<PerformanceInsight | null>(null);
  const [insightDraft, setInsightDraft] = useState('');
  const [insightLoading, setInsightLoading] = useState(true);
  const [insightBusy, setInsightBusy] = useState(false);
  const [insightError, setInsightError] = useState<string | null>(null);
  const [insightNotice, setInsightNotice] = useState<string | null>(null);

  const [moduleLoadTasks, setModuleLoadTasks] = useState<ModuleLoadTasks>(
    () => ({ ...INITIAL_MODULE_LOAD_TASKS }),
  );
  const [moduleLoadElapsedMs, setModuleLoadElapsedMs] = useState(0);
  const [moduleLoadDurationMs, setModuleLoadDurationMs] = useState<number | null>(null);

  const moduleLoadStartedAtRef = useRef(performance.now());
  const analysisRequestId = useRef(0);
  const comparisonRequestId = useRef(0);
  const hasLoadedDashboardRef = useRef(false);
  const preloadedDashboardPeriodsRef = useRef(new Set<string>());
  const dashboardPreloadGenerationRef = useRef(0);

  const analysisPeriod = selectedPeriod ?? analysis?.dataset?.period;

  const completeModuleLoadTask = useCallback((
    task: ModuleLoadTaskId,
    loadError: string | null = null,
  ) => {
    const durationMs = Math.round(performance.now() - moduleLoadStartedAtRef.current);
    setModuleLoadTasks((current) => {
      if (current[task].status !== 'loading') return current;
      return {
        ...current,
        [task]: {
          status: loadError ? 'failed' : 'complete',
          durationMs,
          error: loadError,
        },
      };
    });
  }, []);

  useEffect(() => {
    if (moduleLoadDurationMs !== null) return;
    const timer = window.setInterval(() => {
      setModuleLoadElapsedMs(
        Math.round(performance.now() - moduleLoadStartedAtRef.current),
      );
    }, 100);
    return () => window.clearInterval(timer);
  }, [moduleLoadDurationMs]);

  useEffect(() => {
    if (Object.values(moduleLoadTasks).some((task) => task.status === 'loading')) return;
    const durationMs = Math.round(performance.now() - moduleLoadStartedAtRef.current);
    setModuleLoadDurationMs(durationMs);
    setModuleLoadElapsedMs(durationMs);
  }, [moduleLoadTasks]);

  const refreshAnalysis = useCallback(async (requestedPeriod?: string | null) => {
    const requestId = ++analysisRequestId.current;
    setIsLoading(true);
    setIsDashboardRefreshing(true);
    setError(null);
    let loadFailure: string | null = null;
    const queryPeriod =
      requestedPeriod === null ? undefined : requestedPeriod ?? selectedPeriod;
    const dashboardCacheKey = makeDashboardCacheKey(
      selectedUnit,
      selectedEselon,
      queryPeriod,
      selectedEselonIII,
      selectedEselonIV,
      selectedUnitEselon,
    );
    try {
      const cached = await readPerformanceCache<PerformanceDashboardResponse>(
        userCacheKey,
        dashboardCacheKey,
      );
      if (requestId === analysisRequestId.current && cached) {
        setAnalysis(cached);
        setIsLoading(false);
        completeModuleLoadTask('dashboard', null);
        if (cached.dataset) onDatasetPeriodLoaded(cached.dataset.period);
      }
    } catch (cacheError) {
      if (requestId === analysisRequestId.current) {
        setPerformanceCacheWarning(
          `Could not read the dashboard browser cache: ${errorMessage(cacheError)}`,
        );
      }
    }
    try {
      const result = await apiClient.getPerformanceDashboard(
        selectedUnit,
        selectedEselon,
        queryPeriod,
        selectedEselonIII,
        selectedEselonIV,
        selectedUnitEselon,
      );
      if (requestId !== analysisRequestId.current) return;
      setAnalysis(result);
      if (result.dataset) onDatasetPeriodLoaded(result.dataset.period);
      void writePerformanceCache(userCacheKey, dashboardCacheKey, result).catch(
        (cacheError: unknown) => {
          if (requestId === analysisRequestId.current) {
            setPerformanceCacheWarning(
              `Could not save the dashboard in the browser cache: ${errorMessage(cacheError)}`,
            );
          }
        },
      );
    } catch (loadError) {
      if (requestId === analysisRequestId.current) {
        loadFailure = errorMessage(loadError);
        setError(loadFailure);
      }
    } finally {
      if (requestId === analysisRequestId.current) {
        setIsLoading(false);
        setIsDashboardRefreshing(false);
        completeModuleLoadTask('dashboard', loadFailure);
      }
    }
  }, [
    completeModuleLoadTask,
    onDatasetPeriodLoaded,
    selectedEselon,
    selectedEselonIII,
    selectedEselonIV,
    selectedPeriod,
    selectedUnit,
    selectedUnitEselon,
    setPerformanceCacheWarning,
    userCacheKey,
  ]);

  useEffect(() => {
    if (!hasLoadedDashboardRef.current) {
      hasLoadedDashboardRef.current = true;
      void refreshAnalysis();
      return undefined;
    }
    setIsDashboardRefreshing(true);
    const timer = window.setTimeout(() => {
      void refreshAnalysis();
    }, FILTER_REFRESH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [refreshAnalysis]);

  useEffect(() => {
    if (isLoading || isDashboardRefreshing || !analysis?.available_periods.length) return;
    const activePeriod = selectedPeriod ?? analysis.dataset?.period ?? null;
    if (!activePeriod) return;
    const periods = analysis.available_periods.map((item) => item.period);
    const activeIndex = periods.indexOf(activePeriod);
    if (activeIndex < 0) return;
    const adjacentPeriods = [
      periods[activeIndex - 1],
      periods[activeIndex + 1],
    ].filter((item): item is string => Boolean(item));
    if (!adjacentPeriods.length) return;

    let active = true;
    const timer = window.setTimeout(() => {
      const preloadGeneration = dashboardPreloadGenerationRef.current;
      void Promise.all(
        adjacentPeriods.map(async (adjacentPeriod) => {
          if (preloadedDashboardPeriodsRef.current.has(adjacentPeriod)) return;
          preloadedDashboardPeriodsRef.current.add(adjacentPeriod);
          try {
            const result = await apiClient.getPerformanceDashboard(
              selectedUnit,
              selectedEselon,
              adjacentPeriod,
              selectedEselonIII,
              selectedEselonIV,
              selectedUnitEselon,
            );
            if (!active || preloadGeneration !== dashboardPreloadGenerationRef.current) return;
            const cacheKey = makeDashboardCacheKey(
              selectedUnit,
              selectedEselon,
              adjacentPeriod,
              selectedEselonIII,
              selectedEselonIV,
              selectedUnitEselon,
            );
            await writePerformanceCache(userCacheKey, cacheKey, result);
          } catch {
            preloadedDashboardPeriodsRef.current.delete(adjacentPeriod);
          }
        }),
      );
    }, 500);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [
    analysis,
    isDashboardRefreshing,
    isLoading,
    selectedEselon,
    selectedEselonIII,
    selectedEselonIV,
    selectedPeriod,
    selectedUnit,
    selectedUnitEselon,
    userCacheKey,
  ]);

  useEffect(() => {
    let active = true;
    void apiClient.getPerformanceInsight()
      .then((result) => {
        if (active) {
          setInsight(result);
          setInsightDraft(result.content);
          completeModuleLoadTask('insight');
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          const message = errorMessage(loadError);
          setInsightError(message);
          completeModuleLoadTask('insight', message);
        }
      })
      .finally(() => {
        if (active) setInsightLoading(false);
      });
    return () => {
      active = false;
    };
  }, [completeModuleLoadTask]);

  useEffect(() => {
    if (!comparisonTarget) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        comparisonRequestId.current += 1;
        setComparisonTarget(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [comparisonTarget]);

  useEffect(() => () => {
    comparisonRequestId.current += 1;
  }, []);

  const saveInsight = async () => {
    setInsightBusy(true);
    setInsightError(null);
    setInsightNotice(null);
    try {
      const updated = await apiClient.updatePerformanceInsight(insightDraft);
      setInsight(updated);
      setInsightDraft(updated.content);
      setInsightNotice('Insight berhasil disimpan.');
    } catch (saveError) {
      setInsightError(errorMessage(saveError));
    } finally {
      setInsightBusy(false);
    }
  };

  const openUnitComparison = async (target: {
    label: string;
    unitEselonII: string;
    unitEselonIII?: string;
    unitEselonIV?: string;
  }) => {
    if (!analysisPeriod || !analysis?.previous_period) return;
    const requestId = ++comparisonRequestId.current;
    setComparisonTarget({ label: target.label, comparison: null, loading: true, error: null });
    try {
      const result = await apiClient.getPerformanceUnitComparison(
        target.unitEselonII,
        target.unitEselonIII,
        target.unitEselonIV,
        selectedUnitEselon,
        analysisPeriod,
      );
      if (requestId !== comparisonRequestId.current) return;
      setComparisonTarget({
        label: result.label || target.label,
        comparison: result.comparison,
        loading: false,
        error: null,
      });
    } catch (loadError) {
      if (requestId !== comparisonRequestId.current) return;
      setComparisonTarget({
        label: target.label,
        comparison: null,
        loading: false,
        error: errorMessage(loadError),
      });
    }
  };

  const closeUnitComparison = () => {
    comparisonRequestId.current += 1;
    setComparisonTarget(null);
  };

  const exportUnitAnalysis = async () => {
    setUnitExportBusy(true);
    setUnitExportError(null);
    try {
      const blob = await apiClient.downloadPerformanceUnitAnalysis(analysisPeriod, selectedUnitEselon);
      saveExcelFile(blob, `analisis-unit-eselon-ii-${analysis?.dataset?.period ?? 'data'}.xlsx`);
    } catch (exportError) {
      setUnitExportError(errorMessage(exportError));
    } finally {
      setUnitExportBusy(false);
    }
  };

  const sortedUnits = useMemo(
    () => sortUnitHierarchy(analysis?.units ?? [], unitSort),
    [analysis?.units, unitSort],
  );
  const searchedUnitHierarchy = useMemo(
    () => filterUnitHierarchyBySearch(sortedUnits, unitSearch),
    [sortedUnits, unitSearch],
  );
  const isUnitExpanded = (key: string) => (
    expandedUnits.includes(key)
    || (
      Boolean(unitSearch.trim())
      && searchedUnitHierarchy.expandedKeys.has(key)
      && !collapsedSearchUnitKeys.includes(key)
    )
  );
  const toggleUnitExpanded = (key: string) => {
    const expanded = isUnitExpanded(key);
    const autoExpanded = Boolean(unitSearch.trim()) && searchedUnitHierarchy.expandedKeys.has(key);
    setExpandedUnits((current) => expanded
      ? current.filter((value) => value !== key)
      : current.includes(key) ? current : [...current, key]);
    if (autoExpanded) {
      setCollapsedSearchUnitKeys((current) => expanded
        ? current.includes(key) ? current : [...current, key]
        : current.filter((value) => value !== key));
    }
  };

  const bumpPreloadGeneration = useCallback((relatedPeriods?: string[]) => {
    dashboardPreloadGenerationRef.current += 1;
    if (relatedPeriods) {
      for (const periodItem of relatedPeriods) {
        preloadedDashboardPeriodsRef.current.delete(periodItem);
      }
    }
  }, []);

  return {
    analysis,
    isLoading,
    isDashboardRefreshing,
    error,
    selectedPeriod,
    setSelectedPeriod,
    analysisPeriod,
    selectedUnit,
    setSelectedUnit,
    selectedEselonIII,
    setSelectedEselonIII,
    selectedEselonIV,
    setSelectedEselonIV,
    selectedEselon,
    setSelectedEselon,
    selectedUnitEselon,
    setSelectedUnitEselon,
    unitSort,
    setUnitSort,
    unitSearch,
    setUnitSearch,
    setCollapsedSearchUnitKeys,
    searchedUnitHierarchy,
    isUnitExpanded,
    toggleUnitExpanded,
    unitExportBusy,
    unitExportError,
    exportUnitAnalysis,
    comparisonTarget,
    setComparisonTarget,
    openUnitComparison,
    closeUnitComparison,
    insight,
    insightDraft,
    setInsightDraft,
    insightLoading,
    insightBusy,
    insightError,
    insightNotice,
    setInsightNotice,
    saveInsight,
    moduleLoadTasks,
    moduleLoadElapsedMs,
    moduleLoadDurationMs,
    completeModuleLoadTask,
    refreshAnalysis,
    bumpPreloadGeneration,
  };
}
