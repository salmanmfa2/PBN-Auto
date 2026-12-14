import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getSchemeLabels,
  type AbkThresholdScheme,
  type HorizonMode,
  type StandardMode,
} from '../../../components/insight/abkMapHelpers';
import * as apiClient from '../../../services/api';
import type {
  AbkMutationEmployeeLookupItem,
  AbkMutationImportResponse,
  AbkMutationSimulationDetailResponse,
  AbkMutationSimulationItem,
  AbkMutationSimulationSummary,
  PbnAbkUnitItem,
} from '../../../types';
import {
  computeImpactedMetric,
  type SimulationTab,
  type StagedManualMove,
} from './simulationUtils';

interface UseMutationSimulationArgs {
  units: PbnAbkUnitItem[];
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
}

export function useMutationSimulation({
  units,
  mode,
  horizon,
  scheme,
}: UseMutationSimulationArgs) {
  const [simulations, setSimulations] = useState<AbkMutationSimulationSummary[]>([]);
  const [selectedSimId, setSelectedSimId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AbkMutationSimulationDetailResponse | null>(null);
  const [activeTab, setActiveTab] = useState<SimulationTab>('moves');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isSavingScenario, setIsSavingScenario] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  const [isFinalizing, setIsFinalizing] = useState(false);
  const [isReverting, setIsReverting] = useState(false);

  const [showManualModal, setShowManualModal] = useState(false);
  const [empQuery, setEmpQuery] = useState('');
  const [empResults, setEmpResults] = useState<AbkMutationEmployeeLookupItem[]>([]);
  const [hasSearchedEmp, setHasSearchedEmp] = useState(false);
  const [isSearchingEmp, setIsSearchingEmp] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<AbkMutationEmployeeLookupItem | null>(null);
  const [unitQuery, setUnitQuery] = useState('');
  const [isUnitDropdownOpen, setIsUnitDropdownOpen] = useState(false);
  const [selectedTargetUnit, setSelectedTargetUnit] = useState<PbnAbkUnitItem | null>(null);
  const [itemNotes, setItemNotes] = useState('');
  const [stagedMoves, setStagedMoves] = useState<StagedManualMove[]>([]);
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [removingItemId, setRemovingItemId] = useState<number | null>(null);
  const [updatingItemId, setUpdatingItemId] = useState<number | null>(null);

  const [showExcelModal, setShowExcelModal] = useState(false);
  const [importMode, setImportMode] = useState<'append' | 'replace'>('append');
  const [isUploading, setIsUploading] = useState(false);
  const [importSummary, setImportSummary] = useState<AbkMutationImportResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const schemeLabels = useMemo(() => getSchemeLabels(scheme), [scheme]);
  const activeUnits = useMemo(
    () =>
      units
        .filter((u) => u.is_active !== false)
        .sort((a, b) => a.unit_name.localeCompare(b.unit_name)),
    [units],
  );

  const syncSummaryFromDetail = useCallback((updated: AbkMutationSimulationDetailResponse) => {
    setSimulations((prev) =>
      prev.map((s) =>
        s.id === updated.id
          ? {
              ...s,
              name: updated.name,
              description: updated.description,
              item_count: updated.items.length,
              is_finalized: updated.is_finalized,
              has_pending_changes: updated.has_pending_changes,
              finalized_by: updated.finalized_by,
              finalized_at: updated.finalized_at,
              updated_by: updated.updated_by,
              updated_at: updated.updated_at,
            }
          : s,
      ),
    );
  }, []);

  const loadSimulations = useCallback(async (preferId?: number | null) => {
    setIsLoadingList(true);
    setError(null);
    try {
      const res = await apiClient.listAbkMutationSimulations();
      setSimulations(res.simulations);
      setSelectedSimId((prev) => {
        if (preferId && res.simulations.some((s) => s.id === preferId)) return preferId;
        if (prev && res.simulations.some((s) => s.id === prev)) return prev;
        return res.simulations[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar skenario simulasi.');
    } finally {
      setIsLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadSimulations();
  }, [loadSimulations]);

  const loadDetail = useCallback(async (simId: number) => {
    setIsLoadingDetail(true);
    setError(null);
    try {
      const res = await apiClient.getAbkMutationSimulationDetail(simId);
      setDetail(res);
      setEditName(res.name);
      setEditDescription(res.description ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat detail skenario simulasi.');
    } finally {
      setIsLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSimId === null) {
      setDetail(null);
      return;
    }
    setImportSummary(null);
    void loadDetail(selectedSimId);
  }, [selectedSimId, loadDetail]);

  const handleSearchEmployees = async () => {
    const q = empQuery.trim();
    if (q.length < 2) {
      setError('Masukkan minimal 2 karakter kata kunci untuk mencari pegawai.');
      return;
    }
    setIsSearchingEmp(true);
    setError(null);
    setSelectedEmp(null);
    try {
      const res = await apiClient.searchAbkMutationEmployees(q, 30);
      setEmpResults(res.employees);
      setHasSearchedEmp(true);
    } catch (err) {
      setEmpResults([]);
      setError(err instanceof Error ? err.message : 'Gagal mencari pegawai.');
    } finally {
      setIsSearchingEmp(false);
    }
  };

  const handleCreateScenario = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!newName.trim()) return;
    setIsSavingScenario(true);
    setError(null);
    setNotice(null);
    try {
      const created = await apiClient.createAbkMutationSimulation({
        name: newName.trim(),
        description: newDescription.trim() || null,
      });
      setNewName('');
      setNewDescription('');
      setShowCreateModal(false);
      setNotice(`Skenario "${created.name}" berhasil dibuat.`);
      await loadSimulations(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat skenario simulasi.');
    } finally {
      setIsSavingScenario(false);
    }
  };

  const handleUpdateScenario = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!detail || !editName.trim()) return;
    setIsSavingScenario(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.updateAbkMutationSimulation(detail.id, {
        name: editName.trim(),
        description: editDescription.trim() || null,
      });
      setNotice(`Skenario "${updated.name}" diperbarui.`);
      await loadSimulations(updated.id);
      await loadDetail(updated.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui skenario.');
    } finally {
      setIsSavingScenario(false);
    }
  };

  const handleDeleteScenario = async () => {
    if (!detail) return;
    if (!window.confirm(`Hapus skenario simulasi "${detail.name}" beserta seluruh daftar mutasinya?`)) {
      return;
    }
    setError(null);
    setNotice(null);
    try {
      const deletedName = detail.name;
      await apiClient.deleteAbkMutationSimulation(detail.id);
      setDetail(null);
      setSelectedSimId(null);
      setActiveTab('moves');
      setNotice(`Skenario "${deletedName}" dihapus.`);
      await loadSimulations();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus skenario.');
    }
  };

  const handleFinalize = async () => {
    if (!detail) return;
    setIsFinalizing(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.finalizeAbkMutationSimulation(detail.id);
      setDetail(updated);
      syncSummaryFromDetail(updated);
      setNotice('Draft mutasi difinalisasi. Ringkasan Dampak & Peta Sebelum/Sesudah telah diperbarui.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memfinalisasi skenario.');
    } finally {
      setIsFinalizing(false);
    }
  };

  const handleRevertToFinalized = async () => {
    if (!detail) return;
    if (!window.confirm('Kembalikan daftar draft mutasi ke versi finalisasi terakhir? Perubahan yang belum difinalisasi akan dibatalkan.')) {
      return;
    }
    setIsReverting(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.revertAbkMutationSimulation(detail.id);
      setDetail(updated);
      syncSummaryFromDetail(updated);
      setNotice('Daftar mutasi dikembalikan ke versi finalisasi terakhir.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengembalikan ke versi finalisasi terakhir.');
    } finally {
      setIsReverting(false);
    }
  };

  const filteredTargetUnits = useMemo(() => {
    const q = unitQuery.trim().toLowerCase();
    return activeUnits.filter((u) => {
      if (selectedEmp && u.unit_name.toLowerCase() === selectedEmp.unit_name.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      return [u.unit_name, u.kode_unit, u.kelas, u.provinsi]
        .some((field) => field?.toLowerCase().includes(q));
    });
  }, [activeUnits, unitQuery, selectedEmp]);

  const resetManualEntryInputs = () => {
    setSelectedEmp(null);
    setEmpQuery('');
    setEmpResults([]);
    setHasSearchedEmp(false);
    setSelectedTargetUnit(null);
    setUnitQuery('');
    setIsUnitDropdownOpen(false);
    setItemNotes('');
  };

  const handleStageManualMove = () => {
    if (!selectedEmp || !selectedTargetUnit) return;
    setError(null);
    setStagedMoves((prev) => {
      const nextItem: StagedManualMove = {
        employee: selectedEmp,
        targetUnit: selectedTargetUnit,
        notes: itemNotes.trim(),
      };
      const existingIdx = prev.findIndex((m) => m.employee.nip === selectedEmp.nip);
      if (existingIdx >= 0) {
        const copy = [...prev];
        copy[existingIdx] = nextItem;
        return copy;
      }
      return [...prev, nextItem];
    });
    resetManualEntryInputs();
  };

  const handleRemoveStagedMove = (nip: string) => {
    setStagedMoves((prev) => prev.filter((m) => m.employee.nip !== nip));
  };

  const handleSubmitStagedMoves = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!selectedSimId) return;

    const movesToSave: StagedManualMove[] = [...stagedMoves];
    if (selectedEmp && selectedTargetUnit) {
      const pendingMove: StagedManualMove = {
        employee: selectedEmp,
        targetUnit: selectedTargetUnit,
        notes: itemNotes.trim(),
      };
      const idx = movesToSave.findIndex((m) => m.employee.nip === selectedEmp.nip);
      if (idx >= 0) movesToSave[idx] = pendingMove;
      else movesToSave.push(pendingMove);
    }
    if (movesToSave.length === 0) return;

    setIsAddingItem(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.bulkUpsertAbkMutationSimulationItems(
        selectedSimId,
        movesToSave.map((m) => ({
          nip: m.employee.nip,
          target_unit_id: m.targetUnit.id,
          notes: m.notes || null,
        })),
      );
      setDetail(updated);
      syncSummaryFromDetail(updated);
      resetManualEntryInputs();
      setStagedMoves([]);
      setShowManualModal(false);
      setNotice(
        `${movesToSave.length} pegawai ditambahkan ke draft. Klik Finalisasi untuk memperbarui ringkasan & peta.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambahkan mutasi pegawai.');
    } finally {
      setIsAddingItem(false);
    }
  };

  const handleReassignItemTarget = async (
    item: AbkMutationSimulationItem,
    targetUnit: PbnAbkUnitItem,
  ) => {
    if (!selectedSimId) return;
    setUpdatingItemId(item.id);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.upsertAbkMutationSimulationItem(selectedSimId, {
        nip: item.nip,
        target_unit_id: targetUnit.id,
        notes: item.notes,
      });
      setDetail(updated);
      syncSummaryFromDetail(updated);
      setNotice(`Unit tujuan ${item.employee_name} diubah ke ${targetUnit.unit_name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah unit tujuan pegawai.');
    } finally {
      setUpdatingItemId(null);
    }
  };

  const handleRemoveItem = async (itemId: number) => {
    if (!selectedSimId) return;
    setRemovingItemId(itemId);
    setError(null);
    try {
      const updated = await apiClient.deleteAbkMutationSimulationItem(selectedSimId, itemId);
      setDetail(updated);
      syncSummaryFromDetail(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menghapus baris mutasi.');
    } finally {
      setRemovingItemId(null);
    }
  };

  const handleDownloadTemplate = async () => {
    setError(null);
    try {
      const blob = await apiClient.downloadAbkMutationSimulationTemplate();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'template_simulasi_mutasi.xlsx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh template Excel.');
    }
  };

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !selectedSimId) return;
    setIsUploading(true);
    setError(null);
    setNotice(null);
    setImportSummary(null);
    try {
      const res = await apiClient.importAbkMutationSimulationExcel(selectedSimId, file, importMode);
      setImportSummary(res);
      setDetail(res.simulation);
      syncSummaryFromDetail(res.simulation);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengimpor file Excel.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const computedImpacted = useMemo(() => {
    if (!detail || !detail.is_finalized) return [];
    return detail.impacted_units.map((unit) => ({
      unit,
      metric: computeImpactedMetric(unit, mode, horizon, scheme),
    }));
  }, [detail, mode, horizon, scheme]);

  const statusChangedCount = useMemo(
    () => computedImpacted.filter((row) => row.metric.beforeStatus !== row.metric.afterStatus).length,
    [computedImpacted],
  );

  const canFinalize = Boolean(
    detail && detail.has_pending_changes && (detail.items.length > 0 || detail.is_finalized),
  );
  const canRevert = Boolean(detail && detail.is_finalized && detail.has_pending_changes);

  return {
    simulations,
    selectedSimId,
    setSelectedSimId,
    detail,
    activeTab,
    setActiveTab,
    isLoadingList,
    isLoadingDetail,
    error,
    setError,
    notice,
    showCreateModal,
    setShowCreateModal,
    newName,
    setNewName,
    newDescription,
    setNewDescription,
    isSavingScenario,
    editName,
    setEditName,
    editDescription,
    setEditDescription,
    isFinalizing,
    isReverting,
    showManualModal,
    setShowManualModal,
    empQuery,
    setEmpQuery,
    empResults,
    setEmpResults,
    hasSearchedEmp,
    isSearchingEmp,
    selectedEmp,
    setSelectedEmp,
    unitQuery,
    setUnitQuery,
    isUnitDropdownOpen,
    setIsUnitDropdownOpen,
    selectedTargetUnit,
    setSelectedTargetUnit,
    itemNotes,
    setItemNotes,
    stagedMoves,
    setStagedMoves,
    isAddingItem,
    removingItemId,
    updatingItemId,
    showExcelModal,
    setShowExcelModal,
    importMode,
    setImportMode,
    isUploading,
    importSummary,
    fileInputRef,
    schemeLabels,
    activeUnits,
    filteredTargetUnits,
    computedImpacted,
    statusChangedCount,
    canFinalize,
    canRevert,
    handleSearchEmployees,
    handleCreateScenario,
    handleUpdateScenario,
    handleDeleteScenario,
    handleFinalize,
    handleRevertToFinalized,
    handleStageManualMove,
    handleRemoveStagedMove,
    handleSubmitStagedMoves,
    handleReassignItemTarget,
    handleRemoveItem,
    handleDownloadTemplate,
    handleExcelUpload,
  };
}

export type MutationSimulationController = ReturnType<typeof useMutationSimulation>;
