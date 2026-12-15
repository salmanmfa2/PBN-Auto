import { useCallback, useEffect, useMemo, useState } from 'react';
import * as apiClient from '../../../services/api';
import type { UserFeedback } from '../../../types';

interface UseAdminFeedbackOptions {
  canViewAdminTools: boolean;
  setError: (error: string | null) => void;
  setNotice: (notice: string | null) => void;
}

export function useAdminFeedback({
  canViewAdminTools,
  setError,
  setNotice,
}: UseAdminFeedbackOptions) {
  const [feedbackItems, setFeedbackItems] = useState<UserFeedback[]>([]);
  const [feedbackSearch, setFeedbackSearch] = useState('');
  const [feedbackMenuFilter, setFeedbackMenuFilter] = useState<string>('all');
  const [isLoadingFeedback, setIsLoadingFeedback] = useState(canViewAdminTools);
  const [isClearingFeedback, setIsClearingFeedback] = useState(false);
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<number | null>(null);

  const refreshFeedback = useCallback(async () => {
    if (!canViewAdminTools) {
      setFeedbackItems([]);
      setIsLoadingFeedback(false);
      return;
    }
    setIsLoadingFeedback(true);
    try {
      setFeedbackItems(await apiClient.listAdminFeedback());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setIsLoadingFeedback(false);
    }
  }, [canViewAdminTools, setError]);

  useEffect(() => {
    void refreshFeedback();
  }, [refreshFeedback]);

  const removeFeedback = async (item: UserFeedback) => {
    if (!window.confirm(`Hapus feedback untuk menu "${item.menu}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError(null);
    setNotice(null);
    setDeletingFeedbackId(item.id);
    try {
      await apiClient.deleteAdminFeedback(item.id);
      setFeedbackItems((current) => current.filter((feedback) => feedback.id !== item.id));
      setNotice('Feedback berhasil dihapus.');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError));
    } finally {
      setDeletingFeedbackId(null);
    }
  };

  const clearFeedback = async () => {
    if (
      feedbackItems.length === 0
      || !window.confirm(`Hapus semua ${feedbackItems.length} feedback? Tindakan ini tidak dapat dibatalkan.`)
    ) {
      return;
    }
    setError(null);
    setNotice(null);
    setIsClearingFeedback(true);
    try {
      const result = await apiClient.clearAdminFeedback();
      setFeedbackItems([]);
      setNotice(`${result.deleted_count} feedback berhasil dihapus.`);
    } catch (clearError) {
      setError(clearError instanceof Error ? clearError.message : String(clearError));
    } finally {
      setIsClearingFeedback(false);
    }
  };

  const feedbackMenuOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of feedbackItems) {
      counts.set(item.menu, (counts.get(item.menu) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [feedbackItems]);

  const normalizedFeedbackQuery = feedbackSearch.trim().toLowerCase();
  const filteredFeedback = useMemo(
    () =>
      feedbackItems.filter((item) => {
        const matchesMenu = feedbackMenuFilter === 'all' || item.menu === feedbackMenuFilter;
        const matchesQuery =
          !normalizedFeedbackQuery
          || `${item.feedback} ${item.submitted_by ?? ''} ${item.menu}`
            .toLowerCase()
            .includes(normalizedFeedbackQuery);
        return matchesMenu && matchesQuery;
      }),
    [feedbackItems, feedbackMenuFilter, normalizedFeedbackQuery],
  );

  const resetFeedbackFilters = () => {
    setFeedbackSearch('');
    setFeedbackMenuFilter('all');
  };

  return {
    feedbackItems,
    filteredFeedback,
    feedbackMenuOptions,
    feedbackSearch,
    setFeedbackSearch,
    feedbackMenuFilter,
    setFeedbackMenuFilter,
    resetFeedbackFilters,
    isLoadingFeedback,
    isClearingFeedback,
    deletingFeedbackId,
    removeFeedback,
    clearFeedback,
  };
}
