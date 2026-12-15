import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as apiClient from '../../../services/api';
import type {
  MpkCluster,
  MpkDocumentRecord,
  MpkDocumentStatusFilter,
} from '../../../types';
import { MPK_FIXED_CLUSTERS, STATUS_TABS } from '../utils/mpkHelpers';

/**
 * Manages MPK document list loading, search/cluster/status filtering, and pagination.
 */
export function useMpkDocuments() {
  const [records, setRecords] = useState<MpkDocumentRecord[]>([]);
  const [fixedClusters, setFixedClusters] = useState<MpkCluster[]>(MPK_FIXED_CLUSTERS);
  const [customClusters, setCustomClusters] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<MpkDocumentStatusFilter>('active');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const refreshRecords = useCallback(async (targetPage = page) => {
    setLoadError(null);
    try {
      const result = await apiClient.getMpkDocuments({
        search: searchQuery,
        cluster: clusterFilter,
        status: statusFilter,
        page: targetPage,
        page_size: pageSize,
      });
      setRecords(result.records);
      setFixedClusters(result.fixed_clusters);
      setCustomClusters(result.custom_clusters);
      setTotal(result.total);
      setPage(result.page);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsLoading(false);
    }
  }, [clusterFilter, page, pageSize, searchQuery, statusFilter]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, clusterFilter, statusFilter]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void refreshRecords(page);
    }, searchQuery ? 250 : 0);
    return () => window.clearTimeout(timeoutId);
  }, [clusterFilter, page, refreshRecords, searchQuery, statusFilter]);

  const clusterOptions = useMemo(() => {
    const fixed = [...fixedClusters];
    const custom = customClusters.filter(
      (option) => !fixed.some(
        (item) => item.toLocaleLowerCase('id') === option.toLocaleLowerCase('id'),
      ),
    );
    return [...fixed, ...custom];
  }, [fixedClusters, customClusters]);

  const quickClusterPills = useMemo(
    () => clusterOptions.filter((cluster) => cluster !== 'Other'),
    [clusterOptions],
  );

  const hasActiveFilters = Boolean(searchQuery.trim() || clusterFilter || statusFilter !== 'active');

  const resetAllFilters = () => {
    setSearchQuery('');
    setClusterFilter('');
    setStatusFilter('active');
    setPage(1);
  };

  const activeStatusLabel = STATUS_TABS.find((tab) => tab.value === statusFilter)?.label ?? 'Aktif';
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return {
    records,
    searchQuery,
    setSearchQuery,
    clusterFilter,
    setClusterFilter,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    pageSize,
    total,
    isLoading,
    loadError,
    searchInputRef,
    refreshRecords,
    clusterOptions,
    quickClusterPills,
    hasActiveFilters,
    resetAllFilters,
    activeStatusLabel,
    pageCount,
  };
}
