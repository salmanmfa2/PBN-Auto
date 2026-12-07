import { useState } from 'react';
import type {
  PerformanceDashboardResponse,
  PerformanceRecordsResponse,
} from '../api/performanceTypes';

export function usePerformanceData(initialSelectedPeriod?: string) {
  const [analysis, setAnalysis] = useState<PerformanceDashboardResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recordData, setRecordData] = useState<PerformanceRecordsResponse | null>(null);
  const [isLoadingRecords, setIsLoadingRecords] = useState(true);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [recordsFromCache, setRecordsFromCache] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<string | undefined>(
    () => initialSelectedPeriod,
  );

  return {
    analysis,
    setAnalysis,
    isLoading,
    setIsLoading,
    error,
    setError,
    recordData,
    setRecordData,
    isLoadingRecords,
    setIsLoadingRecords,
    recordError,
    setRecordError,
    recordsFromCache,
    setRecordsFromCache,
    selectedPeriod,
    setSelectedPeriod,
  };
}
