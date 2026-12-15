import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import * as apiClient from '../../../services/api';
import { downloadBlob } from '../../../services/api/download';
import type {
  CandidatePreparationCandidate,
  CandidatePreparationCandidateUpdatePayload,
  CandidatePreparationWorkspace,
  MutationTalentFinderEmployee,
} from '../../../types';
import {
  emptyWorkspaceForm,
  errorMessage,
  sortWorkspaces,
  type ConfirmAction,
  type WorkspaceFormState,
} from '../utils/candidateHelpers';

/**
 * Coordinates Candidate Preparation workspaces, curated candidate shortlists, staging edits, and PPTX export.
 */
export function useCandidatePreparation() {
  const [showMobileWorkspaceList, setShowMobileWorkspaceList] = useState(true);
  const [workspaces, setWorkspaces] = useState<CandidatePreparationWorkspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [workspaceFilter, setWorkspaceFilter] = useState('');
  const [candidates, setCandidates] = useState<CandidatePreparationCandidate[]>([]);

  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [editingWorkspaceId, setEditingWorkspaceId] = useState<string | null>(null);
  const [workspaceForm, setWorkspaceForm] = useState<WorkspaceFormState>(emptyWorkspaceForm);

  const [isFinderModalOpen, setIsFinderModalOpen] = useState(false);
  const [candidateEditCandidate, setCandidateEditCandidate] =
    useState<CandidatePreparationCandidate | null>(null);
  const [candidateEditDraft, setCandidateEditDraft] =
    useState<CandidatePreparationCandidateUpdatePayload | null>(null);

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const [isLoadingWorkspaces, setIsLoadingWorkspaces] = useState(true);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(false);
  const [isSavingWorkspace, setIsSavingWorkspace] = useState(false);
  const [isSavingCandidate, setIsSavingCandidate] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null,
    [activeWorkspaceId, workspaces],
  );
  const selectedEmployeeIds = useMemo(
    () => new Set(candidates.map((candidate) => candidate.employee_id)),
    [candidates],
  );
  const filteredWorkspaces = useMemo(() => {
    const query = workspaceFilter.trim().toLocaleLowerCase('id-ID');
    if (!query) return workspaces;
    return workspaces.filter((workspace) => (
      `${workspace.workspace_name} ${workspace.target_jabatan}`
        .toLocaleLowerCase('id-ID')
        .includes(query)
    ));
  }, [workspaces, workspaceFilter]);

  const loadWorkspaces = useCallback(async () => {
    setIsLoadingWorkspaces(true);
    setError(null);
    try {
      const results = sortWorkspaces(await apiClient.listCandidatePreparationWorkspaces());
      setWorkspaces(results);
      setActiveWorkspaceId((current) => (
        current && results.some((workspace) => workspace.id === current)
          ? current
          : results[0]?.id ?? null
      ));
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setIsLoadingWorkspaces(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspaces();
  }, [loadWorkspaces]);

  useEffect(() => {
    if (!activeWorkspaceId) {
      setCandidates([]);
      setIsLoadingCandidates(false);
      return;
    }

    let active = true;
    setCandidates([]);
    setIsLoadingCandidates(true);
    setError(null);
    void apiClient.listCandidatePreparationCandidates(activeWorkspaceId)
      .then((result) => {
        if (active) setCandidates(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(errorMessage(loadError));
      })
      .finally(() => {
        if (active) setIsLoadingCandidates(false);
      });

    return () => {
      active = false;
    };
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmAction && !isDeleting) {
        setConfirmAction(null);
        return;
      }
      if (candidateEditCandidate && !isSavingCandidate) {
        setCandidateEditCandidate(null);
        setCandidateEditDraft(null);
        return;
      }
      if (isFinderModalOpen) {
        setIsFinderModalOpen(false);
        return;
      }
      if (isWorkspaceModalOpen && !isSavingWorkspace) {
        setIsWorkspaceModalOpen(false);
        setEditingWorkspaceId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    confirmAction,
    candidateEditCandidate,
    isDeleting,
    isFinderModalOpen,
    isSavingCandidate,
    isSavingWorkspace,
    isWorkspaceModalOpen,
  ]);

  const openCreateWorkspaceModal = () => {
    setEditingWorkspaceId(null);
    setWorkspaceForm(emptyWorkspaceForm());
    setError(null);
    setIsWorkspaceModalOpen(true);
  };

  const openEditWorkspaceModal = (workspace: CandidatePreparationWorkspace) => {
    setEditingWorkspaceId(workspace.id);
    setWorkspaceForm({
      workspace_name: workspace.workspace_name,
      target_jabatan: workspace.target_jabatan,
      date: workspace.date.slice(0, 10),
      priority: workspace.priority,
      output_style: workspace.output_style,
    });
    setError(null);
    setIsWorkspaceModalOpen(true);
  };

  const closeWorkspaceModal = () => {
    if (isSavingWorkspace) return;
    setIsWorkspaceModalOpen(false);
    setEditingWorkspaceId(null);
  };

  const handleWorkspaceSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSavingWorkspace(true);
    setError(null);
    setNotice(null);
    try {
      if (editingWorkspaceId) {
        const updated = await apiClient.updateCandidatePreparationWorkspace(
          editingWorkspaceId,
          workspaceForm,
        );
        setWorkspaces((current) => sortWorkspaces(
          current.map((workspace) => (
            workspace.id === updated.id ? updated : workspace
          )),
        ));
        setActiveWorkspaceId(updated.id);
        setNotice('Workspace berhasil diperbarui.');
      } else {
        const created = await apiClient.createCandidatePreparationWorkspace(workspaceForm);
        setWorkspaces((current) => sortWorkspaces([created, ...current]));
        setActiveWorkspaceId(created.id);
        setWorkspaceForm(emptyWorkspaceForm());
        setNotice('Workspace baru berhasil dibuat.');
      }
      setIsWorkspaceModalOpen(false);
      setEditingWorkspaceId(null);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSavingWorkspace(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction || isDeleting) return;
    setIsDeleting(true);
    setError(null);
    setNotice(null);
    try {
      if (confirmAction.type === 'delete-workspace') {
        const target = confirmAction.workspace;
        await apiClient.deleteCandidatePreparationWorkspace(target.id);
        const remaining = workspaces.filter((item) => item.id !== target.id);
        setWorkspaces(remaining);
        if (activeWorkspaceId === target.id) {
          setActiveWorkspaceId(remaining[0]?.id ?? null);
        }
        setNotice(`Workspace "${target.workspace_name}" berhasil dihapus.`);
      } else if (activeWorkspaceId) {
        const target = confirmAction.candidate;
        await apiClient.removeCandidatePreparationCandidate(
          activeWorkspaceId,
          target.employee_id,
        );
        setCandidates((current) => current.filter(
          (item) => item.employee_id !== target.employee_id,
        ));
        setNotice(`${target.nama || 'Kandidat'} dihapus dari workspace.`);
      }
      setConfirmAction(null);
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  };

  const addCandidate = async (employee: MutationTalentFinderEmployee) => {
    if (!activeWorkspaceId || isSavingCandidate) return;
    setIsSavingCandidate(true);
    setError(null);
    setNotice(null);
    try {
      const added = await apiClient.addCandidatePreparationCandidate(
        activeWorkspaceId,
        employee.employee_id,
      );
      setCandidates((current) => [...current, added].sort(
        (left, right) => left.sort_order - right.sort_order,
      ));
      setNotice(`${added.nama || employee.nama} ditambahkan ke workspace.`);
    } catch (addError) {
      setError(errorMessage(addError));
    } finally {
      setIsSavingCandidate(false);
    }
  };

  const openCandidateEditModal = (candidate: CandidatePreparationCandidate) => {
    setCandidateEditCandidate(candidate);
    setCandidateEditDraft({
      consideration: candidate.consideration,
      nip: candidate.nip,
      nama: candidate.nama,
      eselon_id: candidate.eselon_id,
      eselon: candidate.eselon,
      jabatan: candidate.jabatan,
      unit_eselon_ii: candidate.unit_eselon_ii,
      unit_eselon_iii: candidate.unit_eselon_iii,
      gol: candidate.gol,
      pangkat: candidate.pangkat,
      pendidikan: candidate.pendidikan,
      jurusan: candidate.jurusan,
      universitas: candidate.universitas,
      tmt_jabatan: candidate.tmt_jabatan,
      tanggal_lahir: candidate.tanggal_lahir,
      riwayat_jabatan: candidate.riwayat_jabatan,
    });
    setError(null);
  };

  const closeCandidateEditModal = () => {
    if (isSavingCandidate) return;
    setCandidateEditCandidate(null);
    setCandidateEditDraft(null);
  };

  const handleSaveCandidateEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!activeWorkspaceId || !candidateEditCandidate || !candidateEditDraft || isSavingCandidate) return;
    setIsSavingCandidate(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await apiClient.updateCandidatePreparationCandidate(
        activeWorkspaceId,
        candidateEditCandidate.employee_id,
        candidateEditDraft,
      );
      setCandidates((current) => current.map((item) => (
        item.employee_id === updated.employee_id ? updated : item
      )));
      setCandidateEditCandidate(null);
      setCandidateEditDraft(null);
      setNotice(`Data kandidat ${updated.nama || 'kandidat'} tersimpan sebagai tahap ekspor.`);
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSavingCandidate(false);
    }
  };

  const exportWorkspace = async () => {
    if (!activeWorkspace || candidates.length === 0 || isExporting) return;
    setIsExporting(true);
    setError(null);
    setNotice(null);
    try {
      const content = await apiClient.exportCandidatePreparationWorkspace(activeWorkspace.id);
      const filename = activeWorkspace.output_style === 'Batch'
        ? 'candidate_profiles_batch.pptx'
        : 'candidate_profiles_single.pptx';
      downloadBlob(content, filename);
      setNotice('PPTX kandidat berhasil diunduh.');
    } catch (exportError) {
      setError(errorMessage(exportError));
    } finally {
      setIsExporting(false);
    }
  };

  return {
    showMobileWorkspaceList,
    setShowMobileWorkspaceList,
    workspaces,
    activeWorkspaceId,
    setActiveWorkspaceId,
    workspaceFilter,
    setWorkspaceFilter,
    candidates,
    activeWorkspace,
    selectedEmployeeIds,
    filteredWorkspaces,
    isWorkspaceModalOpen,
    editingWorkspaceId,
    workspaceForm,
    setWorkspaceForm,
    isFinderModalOpen,
    setIsFinderModalOpen,
    candidateEditCandidate,
    candidateEditDraft,
    setCandidateEditDraft,
    confirmAction,
    setConfirmAction,
    isLoadingWorkspaces,
    isLoadingCandidates,
    isSavingWorkspace,
    isSavingCandidate,
    isDeleting,
    isExporting,
    error,
    setError,
    notice,
    setNotice,
    loadWorkspaces,
    openCreateWorkspaceModal,
    openEditWorkspaceModal,
    closeWorkspaceModal,
    handleWorkspaceSubmit,
    executeConfirmAction,
    addCandidate,
    openCandidateEditModal,
    closeCandidateEditModal,
    handleSaveCandidateEdit,
    exportWorkspace,
  };
}
