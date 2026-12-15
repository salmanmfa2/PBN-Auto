import { useEffect, useRef, useState, type FormEvent } from 'react';
import * as apiClient from '../../../services/api';
import { useMenuAccess } from '../../../contexts/MenuAccessContext';
import type {
  PltPlhEmployeeOption,
  PltPlhMonitoringRecord,
  PltPlhRecordFields,
} from '../../../types';
import {
  emptyFields,
  type PendingAction,
  type PltPlhFilterTab,
  type StatusFilter,
} from '../utils/pltPlhHelpers';

/** Manages Plt./Plh. monitoring records, filtering, employee search combobox, CRUD, and export. */
export function usePltPlhMonitoring() {
  const { canEdit } = useMenuAccess();
  const canManageRecords = canEdit('plt-plh');

  const [records, setRecords] = useState<PltPlhMonitoringRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [fields, setFields] = useState<PltPlhRecordFields>(emptyFields);
  const [employeeSearchQuery, setEmployeeSearchQuery] = useState('');
  const [employeeOptions, setEmployeeOptions] = useState<PltPlhEmployeeOption[]>([]);
  const [isEmployeeSearchActive, setIsEmployeeSearchActive] = useState(false);
  const [isSearchingEmployees, setIsSearchingEmployees] = useState(false);
  const [employeeSearchError, setEmployeeSearchError] = useState<string | null>(null);
  const [activeEmployeeIndex, setActiveEmployeeIndex] = useState(-1);
  const [editingRecordId, setEditingRecordId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isNdMenuOpen, setIsNdMenuOpen] = useState(false);
  const [isDevelopmentDialogOpen, setIsDevelopmentDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const ndMenuRef = useRef<HTMLDivElement>(null);

  const refreshRecords = async () => {
    setLoadError(null);
    try {
      setRecords(await apiClient.getPltPlhRecords());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void refreshRecords();
  }, []);

  useEffect(() => {
    const query = employeeSearchQuery.trim();
    if (!isFormOpen || !isEmployeeSearchActive || query.length < 2) {
      setEmployeeOptions([]);
      setIsSearchingEmployees(false);
      setEmployeeSearchError(null);
      setActiveEmployeeIndex(-1);
      return;
    }

    let cancelled = false;
    setIsSearchingEmployees(true);
    setEmployeeSearchError(null);
    const timeoutId = window.setTimeout(() => {
      void apiClient.searchPltPlhEmployees(query)
        .then((options) => {
          if (cancelled) return;
          setEmployeeOptions(options);
          setActiveEmployeeIndex(-1);
        })
        .catch((error) => {
          if (cancelled) return;
          setEmployeeOptions([]);
          setEmployeeSearchError(error instanceof Error ? error.message : String(error));
        })
        .finally(() => {
          if (!cancelled) setIsSearchingEmployees(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [employeeSearchQuery, isEmployeeSearchActive, isFormOpen]);

  useEffect(() => {
    if (!isFormOpen || isSaving) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsFormOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFormOpen, isSaving]);

  useEffect(() => {
    if (!isNdMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !ndMenuRef.current?.contains(event.target)) {
        setIsNdMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsNdMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNdMenuOpen]);

  useEffect(() => {
    if (!isDevelopmentDialogOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsDevelopmentDialogOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDevelopmentDialogOpen]);

  const resetForm = () => {
    setFields(emptyFields);
    setEmployeeSearchQuery('');
    setEmployeeOptions([]);
    setIsEmployeeSearchActive(false);
    setEmployeeSearchError(null);
    setActiveEmployeeIndex(-1);
    setEditingRecordId(null);
    setIsFormOpen(false);
  };

  const openCreateForm = () => {
    resetForm();
    setActionError(null);
    setIsFormOpen(true);
  };

  const startEditing = (record: PltPlhMonitoringRecord) => {
    setFields({
      jabatan_kosong: record.jabatan_kosong,
      pejabat_pengganti: record.pejabat_pengganti,
      pejabat_pengganti_nip: record.pejabat_pengganti_nip,
      jabatan_definitif_pengganti: record.jabatan_definitif_pengganti,
      nomor_surat: record.nomor_surat,
      tmt: record.tmt.slice(0, 10),
    });
    setEmployeeSearchQuery(record.pejabat_pengganti);
    setEmployeeOptions([]);
    setIsEmployeeSearchActive(false);
    setEmployeeSearchError(null);
    setActiveEmployeeIndex(-1);
    setEditingRecordId(record.id);
    setActionError(null);
    setIsFormOpen(true);
  };

  const selectEmployee = (employee: PltPlhEmployeeOption) => {
    setFields((current) => ({
      ...current,
      pejabat_pengganti: employee.nama,
      pejabat_pengganti_nip: employee.nip,
      jabatan_definitif_pengganti: employee.jabatan_definitif_pengganti,
    }));
    setEmployeeSearchQuery(employee.nama);
    setEmployeeOptions([]);
    setIsEmployeeSearchActive(false);
    setEmployeeSearchError(null);
    setActiveEmployeeIndex(-1);
  };

  const submitRecord = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    setIsSaving(true);
    try {
      if (editingRecordId === null) {
        await apiClient.createPltPlhRecord(fields);
      } else {
        await apiClient.updatePltPlhRecord(editingRecordId, fields);
      }
      resetForm();
      await refreshRecords();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const runPendingAction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pendingAction) return;
    setActionError(null);
    setIsSaving(true);
    try {
      if (pendingAction.kind === 'delete') {
        await apiClient.deletePltPlhRecord(pendingAction.record.id);
      } else {
        await apiClient.setPltPlhRecordActive(
          pendingAction.record.id,
          pendingAction.nextActive ?? false,
        );
      }
      setPendingAction(null);
      await refreshRecords();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const exportRecords = async () => {
    setActionError(null);
    setIsExporting(true);
    try {
      await apiClient.downloadPltPlhRecords();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsExporting(false);
    }
  };

  const aktifCount = records.filter((r) => r.status === 'Aktif').length;
  const mendekatiCount = records.filter((r) => r.status === 'Mendekati 6 Bulan').length;
  const lebihCount = records.filter((r) => r.status === 'Lebih dari 6 Bulan').length;
  const inaktifCount = records.filter((r) => r.status === 'Inaktif').length;
  const notifications = records.filter(
    (record) => record.status === 'Mendekati 6 Bulan' || record.status === 'Lebih dari 6 Bulan',
  );

  const normalizedQuery = searchQuery.trim().toLocaleLowerCase('id-ID');
  const filteredRecords = records.filter((record) => {
    const matchesStatus = statusFilter === 'ALL' || record.status === statusFilter;
    const matchesSearch = !normalizedQuery || [
      record.jabatan_kosong,
      record.pejabat_pengganti,
      record.pejabat_pengganti_nip ?? '',
      record.jabatan_definitif_pengganti,
      record.nomor_surat,
    ].join(' ').toLocaleLowerCase('id-ID').includes(normalizedQuery);
    return matchesStatus && matchesSearch;
  });

  const filterTabs: PltPlhFilterTab[] = [
    { key: 'ALL', label: 'Semua', count: records.length },
    { key: 'Aktif', label: 'Aktif', count: aktifCount },
    { key: 'Mendekati 6 Bulan', label: 'Mendekati 6 Bulan', count: mendekatiCount },
    { key: 'Lebih dari 6 Bulan', label: 'Lebih dari 6 Bulan', count: lebihCount },
    { key: 'Inaktif', label: 'Inaktif', count: inaktifCount },
  ];

  return {
    canManageRecords,
    records,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isLoading,
    isSaving,
    isExporting,
    loadError,
    actionError,
    setActionError,
    fields,
    setFields,
    employeeSearchQuery,
    setEmployeeSearchQuery,
    employeeOptions,
    isEmployeeSearchActive,
    setIsEmployeeSearchActive,
    isSearchingEmployees,
    employeeSearchError,
    activeEmployeeIndex,
    setActiveEmployeeIndex,
    editingRecordId,
    isFormOpen,
    isNdMenuOpen,
    setIsNdMenuOpen,
    isDevelopmentDialogOpen,
    setIsDevelopmentDialogOpen,
    pendingAction,
    setPendingAction,
    ndMenuRef,
    aktifCount,
    mendekatiCount,
    lebihCount,
    inaktifCount,
    notifications,
    filteredRecords,
    filterTabs,
    refreshRecords,
    resetForm,
    openCreateForm,
    startEditing,
    selectEmployee,
    submitRecord,
    runPendingAction,
    exportRecords,
  };
}
