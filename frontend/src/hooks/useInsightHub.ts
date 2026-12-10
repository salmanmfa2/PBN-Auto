import { useEffect, useMemo, useState } from 'react';
import * as apiClient from '../services/api';
import {
  buildFilterCacheKey,
  readInsightCache,
  writeInsightCache,
} from '../services/insightCache';
import type { NumericRange } from '../components/insight/InsightFilters';
import type { PbnDashboardFilters, PbnDashboardResponse } from '../types';

interface UseInsightHubOptions {
  datasetId: string | null;
  sheetName: string;
  isDatabaseSource: boolean;
}

/**
 * Manages Insight Hub dashboard filter state, debounced API fetching,
 * and IndexedDB stale-while-revalidate caching for database mode.
 */
export function useInsightHub({
  datasetId,
  sheetName,
  isDatabaseSource,
}: UseInsightHubOptions) {
  const [dashboard, setDashboard] = useState<PbnDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [ageRange, setAgeRange] = useState<NumericRange | null>(null);
  const [tenureRange, setTenureRange] = useState<NumericRange | null>(null);
  const [selectedEselon, setSelectedEselon] = useState<string[]>([]);
  const [selectedEducation, setSelectedEducation] = useState<string[]>([]);
  const [selectedRegion, setSelectedRegion] = useState<string[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<string[]>([]);
  const [selectedRumpun, setSelectedRumpun] = useState<string[]>([]);
  const [selectedZona, setSelectedZona] = useState<string[]>([]);
  const [selectedUnitRegion, setSelectedUnitRegion] = useState<string[]>([]);
  const [employeeNameSearch, setEmployeeNameSearch] = useState('');

  // Reset dashboard and filters when switching dataset/source
  useEffect(() => {
    setDashboard(null);
    setAgeRange(null);
    setTenureRange(null);
    setSelectedEselon([]);
    setSelectedEducation([]);
    setSelectedRegion([]);
    setSelectedUnit([]);
    setSelectedRumpun([]);
    setSelectedZona([]);
    setSelectedUnitRegion([]);
    setEmployeeNameSearch('');
    setError(null);
  }, [datasetId, sheetName]);

  const activeFilters = useMemo<PbnDashboardFilters>(() => {
    const filters: PbnDashboardFilters = {
      name: employeeNameSearch,
      eselon: selectedEselon,
      education: selectedEducation,
      region: selectedRegion,
      unit: selectedUnit,
      rumpun: selectedRumpun,
      ...(isDatabaseSource ? { zona: selectedZona, unit_region: selectedUnitRegion } : {}),
    };
    if (ageRange) {
      filters.age_min = ageRange.min;
      filters.age_max = ageRange.max;
    }
    if (tenureRange) {
      filters.tenure_min = tenureRange.min;
      filters.tenure_max = tenureRange.max;
    }
    return filters;
  }, [
    isDatabaseSource,
    ageRange,
    tenureRange,
    selectedEselon,
    selectedEducation,
    selectedRegion,
    selectedUnit,
    selectedRumpun,
    selectedZona,
    selectedUnitRegion,
    employeeNameSearch,
  ]);

  // Debounced dashboard fetch with stale-while-revalidate browser cache
  useEffect(() => {
    if (!datasetId) {
      setDashboard(null);
      setIsLoading(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      const cacheKey = isDatabaseSource ? buildFilterCacheKey('dashboard', activeFilters) : null;
      let hasCached = false;
      if (cacheKey) {
        void readInsightCache<PbnDashboardResponse>(cacheKey).then((cached) => {
          if (active && cached) {
            hasCached = true;
            setDashboard(cached);
            setIsLoading(false);
          }
        });
      }

      if (!hasCached) setIsLoading(true);
      setError(null);
      const request = isDatabaseSource
        ? apiClient.getPbnOpenDatabaseDashboard(activeFilters)
        : apiClient.getPbnDashboard(datasetId, sheetName, activeFilters);

      void request
        .then((result) => {
          if (!active) return;
          setDashboard(result);
          if (cacheKey) void writeInsightCache(cacheKey, result);
        })
        .catch((requestError: Error) => {
          if (active && !hasCached) setError(requestError.message);
        })
        .finally(() => {
          if (active) setIsLoading(false);
        });
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [datasetId, sheetName, isDatabaseSource, activeFilters]);

  const ageBounds = dashboard?.available_filters.age;
  const tenureBounds = dashboard?.available_filters.tenure;
  const effectiveAgeRange = ageRange ?? ageBounds;
  const effectiveTenureRange = tenureRange ?? tenureBounds;

  const hasAgeFilter = Boolean(
    ageBounds && effectiveAgeRange
    && (effectiveAgeRange.min > ageBounds.min || effectiveAgeRange.max < ageBounds.max),
  );
  const hasTenureFilter = Boolean(
    tenureBounds && effectiveTenureRange
    && (effectiveTenureRange.min > tenureBounds.min || effectiveTenureRange.max < tenureBounds.max),
  );

  const activeFilterCount = (
    (hasAgeFilter ? 1 : 0)
    + (hasTenureFilter ? 1 : 0)
    + (isDatabaseSource && employeeNameSearch.trim() ? 1 : 0)
    + selectedEselon.length
    + selectedEducation.length
    + selectedRegion.length
    + selectedUnit.length
    + selectedRumpun.length
    + selectedZona.length
    + selectedUnitRegion.length
  );

  const resetAllFilters = () => {
    setAgeRange(null);
    setTenureRange(null);
    setSelectedEselon([]);
    setSelectedEducation([]);
    setSelectedRegion([]);
    setSelectedUnit([]);
    setSelectedRumpun([]);
    setSelectedZona([]);
    setSelectedUnitRegion([]);
    setEmployeeNameSearch('');
  };

  const toggleCategoryFilter = (
    value: string,
    selected: string[],
    options: string[],
    setSelected: (next: string[]) => void,
  ) => {
    const next = selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value];
    setSelected(next.length === options.length ? [] : next);
  };

  return {
    dashboard,
    isLoading,
    error,
    activeFilters,
    ageBounds,
    tenureBounds,
    effectiveAgeRange,
    effectiveTenureRange,
    hasAgeFilter,
    hasTenureFilter,
    activeFilterCount,
    ageRange,
    setAgeRange,
    tenureRange,
    setTenureRange,
    selectedEselon,
    setSelectedEselon,
    selectedEducation,
    setSelectedEducation,
    selectedRegion,
    setSelectedRegion,
    selectedUnit,
    setSelectedUnit,
    selectedRumpun,
    setSelectedRumpun,
    selectedZona,
    setSelectedZona,
    selectedUnitRegion,
    setSelectedUnitRegion,
    employeeNameSearch,
    setEmployeeNameSearch,
    resetAllFilters,
    toggleCategoryFilter,
  };
}
