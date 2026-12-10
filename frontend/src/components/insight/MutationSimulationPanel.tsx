import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { FeatureCollection, Geometry } from 'geojson';
import * as apiClient from '../../services/api';
import type {
  AbkMutationEmployeeLookupItem,
  AbkMutationImpactedUnit,
  AbkMutationImportResponse,
  AbkMutationSimulationDetailResponse,
  AbkMutationSimulationSummary,
  PbnAbkUnitItem,
} from '../../types';
import {
  classifyStatus,
  getSchemeLabels,
  STATUS_COLORS,
  type AbkThresholdScheme,
  type HorizonMode,
  type ProvinceProperties,
  type StandardMode,
  type StatusKey,
} from './abkMapHelpers';
import { SimulationBeforeAfterMap } from './SimulationBeforeAfterMap';

interface MutationSimulationPanelProps {
  units: PbnAbkUnitItem[];
  provinces: FeatureCollection<Geometry, ProvinceProperties> | null;
  mode: StandardMode;
  horizon: HorizonMode;
  scheme: AbkThresholdScheme;
  onClose: () => void;
}

type SimulationTab = 'moves' | 'impact' | 'map' | 'info';

interface StagedManualMove {
  employee: AbkMutationEmployeeLookupItem;
  targetUnit: PbnAbkUnitItem;
  notes: string;
}

interface ComputedPair {
  beforeBez: number;
  afterBez: number;
  standard: number | null;
  beforePct: number | null;
  afterPct: number | null;
  beforeGap: number | null;
  afterGap: number | null;
  beforeStatus: StatusKey;
  afterStatus: StatusKey;
  incoming: number;
  outgoing: number;
  net: number;
}

function computeImpactedMetric(
  unit: AbkMutationImpactedUnit,
  mode: StandardMode,
  horizon: HorizonMode,
  scheme: AbkThresholdScheme,
): ComputedPair {
  const baseBefore = mode === 'total' ? unit.before_total_bezetting : unit.before_staff_bezetting;
  const baseAfter = mode === 'total' ? unit.after_total_bezetting : unit.after_staff_bezetting;
  const retBefore = mode === 'total' ? unit.before_retiring_1y_total : unit.before_retiring_1y_staff;
  const retAfter = mode === 'total' ? unit.after_retiring_1y_total : unit.after_retiring_1y_staff;

  const beforeBez = horizon === 'current' ? baseBefore : Math.max(0, baseBefore - retBefore);
  const afterBez = horizon === 'current' ? baseAfter : Math.max(0, baseAfter - retAfter);
  const standard = mode === 'total' ? unit.total_standard : unit.staff_standard;

  const beforePct = standard && standard > 0 ? Math.round((beforeBez * 1000) / standard) / 10 : null;
  const afterPct = standard && standard > 0 ? Math.round((afterBez * 1000) / standard) / 10 : null;
  const beforeGap = standard !== null ? beforeBez - standard : null;
  const afterGap = standard !== null ? afterBez - standard : null;
  const beforeStatus = classifyStatus(beforeBez, standard, beforePct, scheme);
  const afterStatus = classifyStatus(afterBez, standard, afterPct, scheme);

  const incoming = mode === 'total' ? unit.incoming_total : unit.incoming_staff;
  const outgoing = mode === 'total' ? unit.outgoing_total : unit.outgoing_staff;
  const net = afterBez - beforeBez;

  return {
    beforeBez,
    afterBez,
    standard,
    beforePct,
    afterPct,
    beforeGap,
    afterGap,
    beforeStatus,
    afterStatus,
    incoming,
    outgoing,
    net,
  };
}

function formatGap(gap: number | null): string {
  if (gap === null) return '—';
  return gap > 0 ? `+${gap}` : `${gap}`;
}

export function MutationSimulationPanel({
  units,
  provinces,
  mode,
  horizon,
  scheme,
  onClose,
}: MutationSimulationPanelProps) {
  const [simulations, setSimulations] = useState<AbkMutationSimulationSummary[]>([]);
  const [selectedSimId, setSelectedSimId] = useState<number | null>(null);
  const [detail, setDetail] = useState<AbkMutationSimulationDetailResponse | null>(null);
  const [activeTab, setActiveTab] = useState<SimulationTab>('moves');
  const [isLoadingList, setIsLoadingList] = useState(true);
  const [isLoadingDetail, setIsLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create / edit scenario state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isSavingScenario, setIsSavingScenario] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');

  // Finalize / revert state
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [isReverting, setIsReverting] = useState(false);

  // Manual add modal state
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

  // Excel upload modal state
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

  // Escape closes active popups
  useEffect(() => {
    if (!showCreateModal && !showManualModal && !showExcelModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowCreateModal(false);
        setShowManualModal(false);
        setShowExcelModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showCreateModal, showManualModal, showExcelModal]);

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

  const handleSubmitStagedMoves = async (event: React.FormEvent) => {
    event.preventDefault();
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

  return (
    <div className="space-y-4">
      {/* Top Scenario Bar */}
      <div className="rounded-2xl border border-sky-500/30 bg-slate-950/75 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-slate-100">Simulasi Mutasi SDM (Shared Scenarios)</h3>
              <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
                {mode === 'total' ? 'Total Standar' : 'Staf'} · {horizon === 'current' ? 'Saat Ini' : '-1 Th Pensiun'}
              </span>
              {detail && (
                detail.is_finalized && !detail.has_pending_changes ? (
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Finalized
                  </span>
                ) : detail.is_finalized && detail.has_pending_changes ? (
                  <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    Draft (Ada Perubahan Belum Final)
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                    Draft (Belum Difinalisasi)
                  </span>
                )
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Susun draft mutasi lalu klik Finalisasi untuk memperbarui Ringkasan Dampak &amp; Peta Sebelum/Sesudah.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
          >
            Kembali ke Peta ABK
          </button>
        </div>

        {/* Scenario Selector + Finalize Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Pilih skenario simulasi"
            value={selectedSimId ?? ''}
            onChange={(e) => setSelectedSimId(e.target.value ? Number(e.target.value) : null)}
            disabled={isLoadingList || simulations.length === 0}
            className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 focus:border-sky-400 focus:outline-none sm:max-w-xs"
          >
            {simulations.length === 0 ? (
              <option value="">Belum ada skenario simulasi</option>
            ) : (
              simulations.map((sim) => (
                <option key={sim.id} value={sim.id}>
                  {sim.name} ({sim.item_count} pegawai){sim.is_finalized ? (sim.has_pending_changes ? ' *Draft' : ' ✓') : ' (Draft)'}
                </option>
              ))
            )}
          </select>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            + Skenario Baru
          </button>

          {detail && (
            <>
              <button
                type="button"
                disabled={!canFinalize || isFinalizing}
                onClick={() => void handleFinalize()}
                className="btn-primary !rounded-xl !px-3.5 !py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
              >
                {isFinalizing
                  ? 'Memfinalisasi…'
                  : detail.is_finalized && !detail.has_pending_changes
                    ? 'Sudah Difinalisasi'
                    : 'Finalisasi'}
              </button>

              {canRevert && (
                <button
                  type="button"
                  disabled={isReverting}
                  onClick={() => void handleRevertToFinalized()}
                  className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
                >
                  {isReverting ? 'Mengembalikan…' : 'Kembalikan ke Finalisasi Terakhir'}
                </button>
              )}
            </>
          )}
        </div>

        {/* Sub-navigation Tabs */}
        {detail && (
          <nav
            role="tablist"
            aria-label="Tab Simulasi Mutasi"
            className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3"
          >
            {([
              ['moves', `Daftar Mutasi (${detail.items.length})`],
              ['impact', `Ringkasan Dampak${detail.is_finalized ? ` (${computedImpacted.length})` : ''}`],
              ['map', 'Peta Sebelum & Sesudah'],
              ['info', 'Info Skenario'],
            ] as Array<[SimulationTab, string]>).map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                role="tab"
                aria-selected={activeTab === tabKey}
                onClick={() => setActiveTab(tabKey)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                  activeTab === tabKey
                    ? 'bg-sky-500 text-white shadow-sm'
                    : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200">
          {notice}
        </div>
      )}

      {!selectedSimId && !isLoadingList && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-200">Belum ada skenario simulasi yang dipilih</p>
          <p className="mt-1 text-xs text-slate-400">
            Klik <strong>+ Skenario Baru</strong> untuk memulai simulasi mutasi SDM bersama tim.
          </p>
        </div>
      )}

      {/* TAB 1: DAFTAR MUTASI */}
      {detail && activeTab === 'moves' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                Daftar Mutasi Pegawai ({detail.items.length})
              </h4>
              {detail.unresolved_count > 0 && (
                <p className="mt-0.5 text-[11px] text-amber-300">
                  {detail.unresolved_count} NIP tidak ditemukan pada data pegawai saat ini
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowManualModal(true);
                }}
                className="btn-primary !rounded-xl !px-3.5 !py-2 text-xs font-semibold"
              >
                + Tambah Manual
              </button>
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setShowExcelModal(true);
                }}
                className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
              >
                Upload Excel
              </button>
            </div>
          </div>

          {isLoadingDetail ? (
            <p className="py-6 text-center text-xs text-slate-400">Memuat daftar mutasi…</p>
          ) : detail.items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-400">
              Belum ada pegawai dalam skenario ini. Gunakan <strong>+ Tambah Manual</strong> atau <strong>Upload Excel</strong>.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Pegawai</th>
                    <th className="px-3 py-2">Kategori</th>
                    <th className="px-3 py-2">Unit Asal</th>
                    <th className="px-3 py-2">Unit Tujuan</th>
                    <th className="px-3 py-2">Catatan</th>
                    <th className="px-3 py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80">
                  {detail.items.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-900/50">
                      <td className="px-3 py-2">
                        <div className="font-semibold text-slate-100">{item.employee_name}</div>
                        <div className="font-mono text-[11px] text-slate-400">{item.nip}</div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-1">
                          {item.eselon_label && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                              {item.eselon_label}
                            </span>
                          )}
                          {item.is_staff && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                              Staf
                            </span>
                          )}
                          {item.is_retiring_1y && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                              Pensiun &lt;1 th
                            </span>
                          )}
                          {!item.found_in_source && (
                            <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
                              Tidak di DB
                            </span>
                          )}
                          {item.is_same_unit && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                              Unit sama
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-slate-300">{item.source_unit_name || '—'}</td>
                      <td className="px-3 py-2 font-medium text-sky-200">{item.target_unit_name}</td>
                      <td className="px-3 py-2 text-slate-400">{item.notes || '—'}</td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          disabled={removingItemId === item.id}
                          onClick={() => void handleRemoveItem(item.id)}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                        >
                          {removingItemId === item.id ? 'Menghapus…' : 'Hapus'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: RINGKASAN DAMPAK */}
      {detail && activeTab === 'impact' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          {!detail.is_finalized ? (
            <div className="rounded-xl border border-dashed border-slate-700 py-8 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-200">
                Simulasi belum difinalisasi
              </p>
              <p className="text-xs text-slate-400">
                Klik tombol <strong>Finalisasi</strong> di bagian atas untuk menghitung dampak bezetting Sebelum vs Sesudah pada unit terdampak.
              </p>
            </div>
          ) : (
            <>
              {detail.has_pending_changes && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                  Tabel ini menampilkan hasil dari <strong>finalisasi terakhir</strong>. Terdapat perubahan draft yang belum difinalisasi—klik <strong>Finalisasi</strong> untuk memperbarui.
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Ringkasan Dampak Unit Terdampak (Sebelum vs Sesudah)
                  </h4>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Hanya menampilkan unit asal dan unit tujuan dari versi finalisasi terakhir.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                    Unit terdampak: <strong className="font-mono">{computedImpacted.length}</strong>
                  </span>
                  <span className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-slate-200">
                    Mutasi efektif: <strong className="font-mono">{detail.effective_moves_count}</strong>
                  </span>
                  <span className="rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-sky-200">
                    Status berubah: <strong className="font-mono">{statusChangedCount}</strong>
                  </span>
                </div>
              </div>

              {computedImpacted.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Tidak ada unit terdampak pada versi finalisasi terakhir.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-slate-800">
                  <table className="w-full min-w-[780px] text-left text-xs">
                    <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
                      <tr>
                        <th className="px-3 py-2.5">Unit Kerja</th>
                        <th className="px-3 py-2.5 text-center">Mutasi</th>
                        <th className="px-3 py-2.5 text-right">Standar</th>
                        <th className="px-3 py-2.5 text-right">Sebelum</th>
                        <th className="px-3 py-2.5 text-right">Sesudah</th>
                        <th className="px-3 py-2.5">Perubahan Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {computedImpacted.map(({ unit, metric }) => {
                        const statusChanged = metric.beforeStatus !== metric.afterStatus;
                        return (
                          <tr key={unit.unit_name} className="hover:bg-slate-900/50">
                            <td className="px-3 py-2.5">
                              <div className="font-semibold text-slate-100">{unit.unit_name}</div>
                              <div className="text-[11px] text-slate-400">
                                {[unit.kelas || unit.unit_type, unit.provinsi].filter(Boolean).join(' · ') || '—'}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-center font-mono">
                              <div className="inline-flex items-center gap-1.5">
                                {metric.incoming > 0 && (
                                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] text-emerald-300">
                                    +{metric.incoming}
                                  </span>
                                )}
                                {metric.outgoing > 0 && (
                                  <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[11px] text-rose-300">
                                    -{metric.outgoing}
                                  </span>
                                )}
                                {metric.incoming === 0 && metric.outgoing === 0 && (
                                  <span className="text-slate-500">0</span>
                                )}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                              {metric.standard ?? '—'}
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">
                              <div className="font-semibold text-slate-200">{metric.beforeBez}</div>
                              <div className="text-[11px] text-slate-400">
                                {metric.beforePct !== null ? `${metric.beforePct.toFixed(1)}%` : '—'} ({formatGap(metric.beforeGap)})
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono">
                              <div className="font-bold text-slate-100">
                                {metric.afterBez}{' '}
                                {metric.net !== 0 && (
                                  <span className={metric.net > 0 ? 'text-emerald-300' : 'text-rose-300'}>
                                    ({metric.net > 0 ? `+${metric.net}` : metric.net})
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                {metric.afterPct !== null ? `${metric.afterPct.toFixed(1)}%` : '—'} ({formatGap(metric.afterGap)})
                              </div>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                                  style={{
                                    backgroundColor: `${STATUS_COLORS[metric.beforeStatus]}22`,
                                    color: STATUS_COLORS[metric.beforeStatus],
                                  }}
                                >
                                  {schemeLabels[metric.beforeStatus]}
                                </span>
                                {statusChanged && (
                                  <>
                                    <span className="text-slate-400">→</span>
                                    <span
                                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold ring-1 ring-inset"
                                      style={{
                                        backgroundColor: `${STATUS_COLORS[metric.afterStatus]}28`,
                                        color: STATUS_COLORS[metric.afterStatus],
                                      }}
                                    >
                                      {schemeLabels[metric.afterStatus]}
                                    </span>
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB 3: PETA SEBELUM & SESUDAH (Lazy-mounted & gated on Finalized) */}
      {detail && activeTab === 'map' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
          {!detail.is_finalized ? (
            <div className="rounded-xl border border-dashed border-slate-700 py-10 px-4 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-200">
                Peta Sebelum &amp; Sesudah belum diproses
              </p>
              <p className="text-xs text-slate-400">
                Untuk menjaga performa, pemrosesan peta hanya berjalan setelah Anda menekan tombol <strong>Finalisasi</strong> pada skenario ini.
              </p>
            </div>
          ) : (
            <>
              {detail.has_pending_changes && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-200">
                  Peta menampilkan kondisi <strong>finalisasi terakhir</strong>. Klik <strong>Finalisasi</strong> untuk menerapkan perubahan draft terbaru ke peta.
                </div>
              )}
              <SimulationBeforeAfterMap
                provinces={provinces}
                units={units}
                impactedUnits={detail.impacted_units}
                mode={mode}
                horizon={horizon}
                scheme={scheme}
              />
            </>
          )}
        </div>
      )}

      {/* TAB 4: INFO SKENARIO */}
      {detail && activeTab === 'info' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
          <form onSubmit={(e) => void handleUpdateScenario(e)} className="space-y-3 max-w-2xl">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Informasi &amp; Pengaturan Skenario
            </h4>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Nama Skenario
              </label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Deskripsi
              </label>
              <textarea
                rows={3}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Catatan atau tujuan skenario mutasi…"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={isSavingScenario || !editName.trim()}
                className="btn-primary !rounded-xl !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
              >
                {isSavingScenario ? 'Menyimpan…' : 'Simpan Perubahan'}
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteScenario()}
                className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20"
              >
                Hapus Skenario
              </button>
            </div>
          </form>

          <div className="grid gap-2 border-t border-slate-800 pt-3 text-xs text-slate-400 sm:grid-cols-3">
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Dibuat oleh</span>
              <span className="font-semibold text-slate-200">{detail.created_by}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Terakhir diubah</span>
              <span className="font-semibold text-slate-200">{detail.updated_by}</span>
            </div>
            <div>
              <span className="block text-[10px] uppercase tracking-wider text-slate-500">Finalisasi terakhir</span>
              <span className="font-semibold text-slate-200">
                {detail.finalized_by ? `${detail.finalized_by}` : 'Belum pernah'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* POPUP: SKENARIO BARU */}
      {showCreateModal && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowCreateModal(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sim-create-title"
            className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <h4 id="sim-create-title" className="text-sm font-bold text-slate-100">
                Buat Skenario Simulasi Baru
              </h4>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
            <form onSubmit={(e) => void handleCreateScenario(e)} className="space-y-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Nama Skenario
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="cth: Mutasi Q2 2026"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Deskripsi (opsional)
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Deskripsi singkat…"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingScenario || !newName.trim()}
                  className="btn-primary !rounded-lg !px-4 !py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  {isSavingScenario ? 'Menyimpan…' : 'Simpan Skenario'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* POPUP: TAMBAH MUTASI MANUAL */}
      {showManualModal && detail && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowManualModal(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sim-manual-title"
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-5 py-4">
              <div>
                <h4 id="sim-manual-title" className="text-sm font-bold text-slate-100">
                  Tambah Mutasi Manual
                </h4>
                <p className="text-[11px] text-slate-400">
                  Cari pegawai, pilih Unit Tujuan, lalu masukkan ke antrean untuk menambahkan beberapa pegawai sekaligus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>

            <form
              onSubmit={(e) => void handleSubmitStagedMoves(e)}
              className="flex-1 overflow-y-auto p-5 space-y-4"
            >
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Cari Pegawai (Kata Kunci NIP / Nama / Unit)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={empQuery}
                    onChange={(e) => {
                      setEmpQuery(e.target.value);
                      setSelectedEmp(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleSearchEmployees();
                      }
                    }}
                    placeholder="Ketik kata kunci lalu tekan Cari…"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={isSearchingEmp}
                    onClick={() => void handleSearchEmployees()}
                    className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
                  >
                    {isSearchingEmp ? 'Mencari…' : 'Cari'}
                  </button>
                </div>

                {hasSearchedEmp && !selectedEmp && empResults.length === 0 && !isSearchingEmp && (
                  <p className="mt-1.5 text-[11px] text-amber-300">
                    Tidak ada pegawai yang cocok dengan kata kunci tersebut.
                  </p>
                )}

                {!selectedEmp && empResults.length > 0 && (
                  <div className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800">
                    {empResults.map((emp) => (
                      <button
                        key={emp.nip}
                        type="button"
                        onClick={() => {
                          setSelectedEmp(emp);
                          setEmpQuery(`${emp.name} (${emp.nip})`);
                          setEmpResults([]);
                        }}
                        className="w-full px-3 py-2 text-left text-xs transition hover:bg-slate-800"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-100">{emp.name}</span>
                          <span className="font-mono text-[11px] text-slate-400">{emp.nip}</span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                          <span>{emp.unit_name || 'Unit tidak diketahui'}</span>
                          {emp.eselon_label && (
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                              {emp.eselon_label}
                            </span>
                          )}
                          {emp.is_staff && (
                            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                              Staf
                            </span>
                          )}
                          {emp.is_retiring_1y && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                              Pensiun &lt;1 th
                            </span>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {selectedEmp && (
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs">
                  <div className="font-semibold text-sky-200">{selectedEmp.name}</div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    Unit asal: <strong>{selectedEmp.unit_name || '—'}</strong>
                    {selectedEmp.eselon_label ? ` · ${selectedEmp.eselon_label}` : ''}
                    {selectedEmp.is_staff ? ' · Staf' : ' · Non-Staf'}
                  </div>
                </div>
              )}

              {/* Searchable Unit Tujuan Combobox */}
              <div className="relative">
                <label
                  htmlFor="sim-target-unit-search"
                  className="mb-1 block text-[11px] font-medium text-slate-400"
                >
                  Unit Tujuan (Ketik untuk mencari)
                </label>
                <div className="flex gap-2">
                  <input
                    id="sim-target-unit-search"
                    type="text"
                    role="combobox"
                    aria-expanded={isUnitDropdownOpen}
                    aria-label="Unit Tujuan"
                    value={unitQuery}
                    onFocus={() => setIsUnitDropdownOpen(true)}
                    onChange={(e) => {
                      setUnitQuery(e.target.value);
                      setSelectedTargetUnit(null);
                      setIsUnitDropdownOpen(true);
                    }}
                    placeholder="Ketik nama unit, kode unit, atau provinsi…"
                    className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  {(unitQuery || selectedTargetUnit) && (
                    <button
                      type="button"
                      onClick={() => {
                        setUnitQuery('');
                        setSelectedTargetUnit(null);
                        setIsUnitDropdownOpen(true);
                      }}
                      className="rounded-lg border border-slate-700 px-2.5 py-2 text-[11px] text-slate-300 hover:bg-slate-800"
                    >
                      Clear
                    </button>
                  )}
                </div>

                {isUnitDropdownOpen && !selectedTargetUnit && (
                  <div className="mt-1.5 max-h-48 overflow-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800 shadow-xl">
                    {filteredTargetUnits.length === 0 ? (
                      <div className="px-3 py-2.5 text-[11px] text-slate-400">
                        Unit tujuan tidak ditemukan.
                      </div>
                    ) : (
                      filteredTargetUnits.slice(0, 60).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedTargetUnit(u);
                            setUnitQuery(u.unit_name);
                            setIsUnitDropdownOpen(false);
                          }}
                          className="w-full px-3 py-2 text-left text-xs transition hover:bg-slate-800"
                        >
                          <div className="font-semibold text-slate-100">{u.unit_name}</div>
                          <div className="text-[11px] text-slate-400">
                            {[u.kode_unit, u.kelas || u.unit_type, u.provinsi].filter(Boolean).join(' · ') || '—'}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-[11px] font-medium text-slate-400">
                    Catatan (opsional)
                  </label>
                  <input
                    type="text"
                    value={itemNotes}
                    onChange={(e) => setItemNotes(e.target.value)}
                    placeholder="Catatan tambahan…"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={!selectedEmp || !selectedTargetUnit}
                  onClick={handleStageManualMove}
                  className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  + Tambah ke Antrean
                </button>
              </div>

              {/* Staged Multi-Employee Queue */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                    Antrean Mutasi ({stagedMoves.length})
                  </h5>
                  {stagedMoves.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setStagedMoves([])}
                      className="text-[11px] text-rose-300 hover:underline"
                    >
                      Kosongkan Antrean
                    </button>
                  )}
                </div>

                {stagedMoves.length === 0 ? (
                  <p className="py-2 text-[11px] text-slate-400">
                    Belum ada pegawai di antrean. Klik <strong>+ Tambah ke Antrean</strong> untuk menambahkan beberapa pegawai sekaligus, atau langsung klik Simpan jika hanya 1 pegawai.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-auto divide-y divide-slate-800 rounded-lg border border-slate-800">
                    {stagedMoves.map((staged) => (
                      <div
                        key={staged.employee.nip}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-100">
                            {staged.employee.name}{' '}
                            <span className="font-mono text-[11px] font-normal text-slate-400">
                              ({staged.employee.nip})
                            </span>
                          </div>
                          <div className="truncate text-[11px] text-slate-400">
                            {staged.employee.unit_name || '—'} →{' '}
                            <span className="text-sky-300">{staged.targetUnit.unit_name}</span>
                            {staged.notes ? ` · ${staged.notes}` : ''}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveStagedMove(staged.employee.nip)}
                          className="shrink-0 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
                        >
                          Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={
                    isAddingItem ||
                    (stagedMoves.length === 0 && (!selectedEmp || !selectedTargetUnit))
                  }
                  className="btn-primary !rounded-lg !px-4 !py-1.5 text-xs font-semibold disabled:opacity-50"
                >
                  {isAddingItem
                    ? 'Menyimpan…'
                    : `Simpan ke Simulasi (${
                        stagedMoves.length + (selectedEmp && selectedTargetUnit ? 1 : 0)
                      })`}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* POPUP: UPLOAD EXCEL (AUTO) */}
      {showExcelModal && detail && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setShowExcelModal(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="sim-excel-title"
            className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <h4 id="sim-excel-title" className="text-sm font-bold text-slate-100">
                  Upload Mutasi via Excel
                </h4>
                <p className="text-[11px] text-slate-400">
                  Unggah file Excel berisi kolom NIP dan Unit Tujuan (opsional: Catatan).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <span className="text-xs text-slate-300">Belum punya format file?</span>
              <button
                type="button"
                onClick={() => void handleDownloadTemplate()}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
              >
                Download Template (.xlsx)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="inline-flex items-center gap-1.5 text-slate-200">
                <input
                  type="radio"
                  name="sim-import-mode"
                  value="append"
                  checked={importMode === 'append'}
                  onChange={() => setImportMode('append')}
                />
                <span>Append (tambah &amp; perbarui NIP sama)</span>
              </label>
              <label className="inline-flex items-center gap-1.5 text-slate-200">
                <input
                  type="radio"
                  name="sim-import-mode"
                  value="replace"
                  checked={importMode === 'replace'}
                  onChange={() => setImportMode('replace')}
                />
                <span>Replace (ganti seluruh daftar)</span>
              </label>
            </div>

            <div className="space-y-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.csv"
                aria-label="Upload file Excel simulasi mutasi"
                disabled={isUploading}
                onChange={(e) => void handleExcelUpload(e)}
                className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border file:border-slate-700 file:bg-slate-950 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-slate-200 hover:file:bg-slate-800"
              />
              {isUploading && (
                <p className="text-xs text-sky-300">Memproses file Excel…</p>
              )}
            </div>

            {importSummary && (
              <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-3 text-xs space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-slate-100">Hasil Import ({importSummary.mode}):</span>
                  <span className="text-emerald-300">+{importSummary.added_count} baru</span>
                  <span className="text-sky-300">{importSummary.updated_count} diperbarui</span>
                  <span className="text-amber-300">{importSummary.skipped_count} dilewati</span>
                </div>
                {importSummary.errors.length > 0 && (
                  <div className="max-h-36 overflow-auto rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 space-y-1 text-[11px] text-amber-200">
                    {importSummary.errors.map((errItem, idx) => (
                      <div key={`${errItem.row_number}-${idx}`}>
                        Baris {errItem.row_number} ({errItem.nip || '—'} → {errItem.target_unit || '—'}): {errItem.reason}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setShowExcelModal(false)}
                className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                Selesai
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
