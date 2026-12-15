import { useEffect, useRef, useState } from 'react';
import { useDataset } from '../../../hooks/useDataset';
import * as apiClient from '../../../services/api';
import type {
  DatasetPreview,
  MutationCategorySelection,
  MutationEselonChoice,
  MutationLookupResponse,
  MutationWorkspace,
} from '../../../types';
import {
  getTodayDateInput,
  MUTATION_CATEGORY_OPTIONS,
  type MutationWorkspaceStatus,
  type MutationWorkspaceTab,
  type WorkflowStep,
} from '../utils/mutationHelpers';

/** Orchestrates Eselon selection, mutation workspace CRUD, dataset cleaning, and category drafts. */
export function useMutationAnalysis() {
  const [step, setStep] = useState<WorkflowStep>(1);
  const [eselonChoice, setEselonChoice] = useState<MutationEselonChoice | null>(null);
  const [workspaces, setWorkspaces] = useState<MutationWorkspace[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [activeWorkspace, setActiveWorkspace] = useState<MutationWorkspace | null>(null);
  const [showCreateWorkspace, setShowCreateWorkspace] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<MutationWorkspace | null>(null);
  const [workspaceTitle, setWorkspaceTitle] = useState('');
  const [workspaceTmt, setWorkspaceTmt] = useState(getTodayDateInput);
  const [workspaceDescription, setWorkspaceDescription] = useState('');
  const [workspaceStatus, setWorkspaceStatus] = useState<MutationWorkspaceStatus>('Aktif');
  const [activeWorkspaceTab, setActiveWorkspaceTab] = useState<MutationWorkspaceTab>('data-load');
  const [rawPreview, setRawPreview] = useState<DatasetPreview | null>(null);
  const [approved, setApproved] = useState(false);
  const [showPreviewPopup, setShowPreviewPopup] = useState(false);
  const [lookupResult, setLookupResult] = useState<MutationLookupResponse | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [manualCategoryDrafts, setManualCategoryDrafts] = useState<Record<number, string>>({});
  const [categorySaving, setCategorySaving] = useState(false);
  const [categorySaveMessage, setCategorySaveMessage] = useState<string | null>(null);
  const cleaningStarted = useRef(false);
  const activeWorkspaceId = useRef<string | null>(null);
  const lookupRequestId = useRef(0);

  const dataset = useDataset();
  const {
    activeAutoCleanMode,
    analyzeMutationWorkspace,
    applyAutoClean,
    preview,
    reset,
    restoreWorkspaceRun,
    saveMutationWorkspaceCategories,
    status: datasetStatus,
    upload,
  } = dataset;

  const cleaningEselon = activeWorkspace?.eselon_choice ?? eselonChoice;
  const cleaningMode = cleaningEselon === 'Pengawas'
    ? 'Sitasi Es.IV'
    : 'Sitasi Es.III';
  const workspacePreview = activeWorkspace?.dataset_id === preview?.dataset_id
    ? preview
    : null;

  useEffect(() => {
    if (
      step === 3
      && activeWorkspace
      && workspacePreview
      && datasetStatus === 'ready'
      && !rawPreview
      && !cleaningStarted.current
    ) {
      cleaningStarted.current = true;
      setRawPreview(workspacePreview);
      void applyAutoClean(cleaningMode);
    }
  }, [activeWorkspace, applyAutoClean, cleaningMode, datasetStatus, rawPreview, step, workspacePreview]);

  useEffect(() => {
    if (
      !activeWorkspace
      || !workspacePreview
      || activeAutoCleanMode !== cleaningMode
      || lookupLoading
      || lookupResult
    ) {
      return;
    }
    const requestId = ++lookupRequestId.current;
    setLookupLoading(true);
    void analyzeMutationWorkspace(
      activeWorkspace.id,
      workspacePreview.selected_sheet,
    )
      .then((result) => {
        if (requestId !== lookupRequestId.current) return;
        if (result) {
          setLookupResult({
            matched_count: result.matched_count,
            unmatched_count: result.unmatched_count,
            invalid_count: result.invalid_count,
            matches: result.matches,
          });
        } else {
          setLookupResult({
            matched_count: 0,
            unmatched_count: workspacePreview.row_count,
            invalid_count: 0,
            matches: {},
          });
        }
      })
      .finally(() => {
        if (requestId === lookupRequestId.current) setLookupLoading(false);
      });
  }, [
    activeAutoCleanMode,
    activeWorkspace,
    analyzeMutationWorkspace,
    cleaningMode,
    lookupLoading,
    lookupResult,
    workspacePreview,
  ]);

  useEffect(() => {
    if (!eselonChoice) return;
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    apiClient.listMutationWorkspaces()
      .then((items) => setWorkspaces(
        items.filter((item) => item.eselon_choice === eselonChoice),
      ))
      .catch((error: unknown) => {
        setWorkspaceError(error instanceof Error ? error.message : String(error));
      })
      .finally(() => setWorkspaceLoading(false));
  }, [eselonChoice]);

  const clearDraftState = () => {
    cleaningStarted.current = false;
    lookupRequestId.current += 1;
    setRawPreview(null);
    setApproved(false);
    setShowPreviewPopup(false);
    setLookupResult(null);
    setLookupLoading(false);
    setManualCategoryDrafts({});
    setCategorySaveMessage(null);
  };

  const chooseEselon = (choice: MutationEselonChoice) => {
    setEselonChoice(choice);
    setActiveWorkspace(null);
    activeWorkspaceId.current = null;
    setManualCategoryDrafts({});
    setCategorySaveMessage(null);
    setStep(2);
  };

  const resetWorkflow = () => {
    setStep(1);
    setEselonChoice(null);
    setActiveWorkspace(null);
    activeWorkspaceId.current = null;
    clearDraftState();
    reset();
  };

  const openDraft = async (workspace: MutationWorkspace) => {
    activeWorkspaceId.current = workspace.id;
    clearDraftState();
    setWorkspaceError(null);
    reset();
    setActiveWorkspace(workspace);
    setActiveWorkspaceTab('data-load');
    setStep(3);
    if (!workspace.dataset_id) return;
    cleaningStarted.current = true;
    const restored = await restoreWorkspaceRun(workspace.id);
    if (activeWorkspaceId.current !== workspace.id || !restored) return;
    setRawPreview(restored.rawPreview);
    cleaningStarted.current = restored.autoCleanMode !== null;
  };

  const openCreateWorkspace = () => {
    setEditingWorkspace(null);
    setWorkspaceTitle('');
    setWorkspaceTmt(getTodayDateInput());
    setWorkspaceDescription('');
    setWorkspaceStatus('Aktif');
    setWorkspaceError(null);
    setShowCreateWorkspace(true);
  };

  const openEditWorkspace = (workspace: MutationWorkspace) => {
    setEditingWorkspace(workspace);
    setWorkspaceTitle(workspace.title);
    setWorkspaceTmt(workspace.tmt?.slice(0, 10) ?? getTodayDateInput());
    setWorkspaceDescription(workspace.description);
    setWorkspaceStatus(workspace.status);
    setWorkspaceError(null);
    setShowCreateWorkspace(true);
  };

  const closeWorkspaceModal = () => {
    setShowCreateWorkspace(false);
    setEditingWorkspace(null);
  };

  const saveWorkspace = async () => {
    if ((!eselonChoice && !editingWorkspace) || !workspaceTitle.trim() || !workspaceTmt) {
      setWorkspaceError('Judul dan TMT workspace wajib diisi.');
      return;
    }
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const payload = {
        title: workspaceTitle.trim(),
        tmt: workspaceTmt,
        description: workspaceDescription.trim(),
        status: workspaceStatus,
      };
      if (editingWorkspace) {
        const updatedWorkspace = await apiClient.updateMutationWorkspace(
          editingWorkspace.id,
          payload,
        );
        setWorkspaces((items) => items.map((item) => (
          item.id === updatedWorkspace.id ? updatedWorkspace : item
        )));
      } else if (eselonChoice) {
        const workspace = await apiClient.createMutationWorkspace({
          ...payload,
          eselon_choice: eselonChoice,
        });
        setWorkspaces((items) => [workspace, ...items]);
      }
      setEditingWorkspace(null);
      setShowCreateWorkspace(false);
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : String(error));
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const deleteWorkspace = async (workspace: MutationWorkspace) => {
    if (!window.confirm(`Hapus workspace "${workspace.title}"?`)) return;
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      await apiClient.deleteMutationWorkspace(workspace.id);
      setWorkspaces((items) => items.filter((item) => item.id !== workspace.id));
      if (activeWorkspaceId.current === workspace.id) {
        activeWorkspaceId.current = null;
        setActiveWorkspace(null);
        setStep(2);
        clearDraftState();
        reset();
      }
    } catch (error) {
      setWorkspaceError(error instanceof Error ? error.message : String(error));
    } finally {
      setWorkspaceLoading(false);
    }
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file || !activeWorkspace) return;
    const workspace = activeWorkspace;
    clearDraftState();
    setWorkspaceError(null);
    reset();
    const uploaded = await upload(file, workspace.id);
    if (!uploaded) return;
    const updatedWorkspace = {
      ...workspace,
      dataset_id: uploaded.dataset_id,
    };
    setWorkspaces((items) => items.map((item) => (
      item.id === updatedWorkspace.id ? updatedWorkspace : item
    )));
    if (activeWorkspaceId.current === workspace.id) {
      setActiveWorkspace(updatedWorkspace);
    }
  };

  const saveManualCategories = async () => {
    if (!activeWorkspace || !workspacePreview) return;
    const categories: MutationCategorySelection[] = Object.entries(
      manualCategoryDrafts,
    ).map(([rowIndex, value]) => ({
      row_index: Number(rowIndex),
      category: MUTATION_CATEGORY_OPTIONS.find((option) => option === value) ?? null,
    }));
    if (categories.length === 0) return;

    setCategorySaving(true);
    setCategorySaveMessage(null);
    try {
      const saved = await saveMutationWorkspaceCategories(
        activeWorkspace.id,
        workspacePreview.selected_sheet,
        categories,
      );
      if (saved && activeWorkspaceId.current === activeWorkspace.id) {
        setManualCategoryDrafts({});
        setCategorySaveMessage('Kategori berhasil disimpan.');
      }
    } finally {
      setCategorySaving(false);
    }
  };

  const updateManualCategoryDraft = (rowIndex: number, value: string) => {
    setManualCategoryDrafts((current) => ({
      ...current,
      [rowIndex]: value,
    }));
    setCategorySaveMessage(null);
  };

  return {
    step,
    setStep,
    eselonChoice,
    workspaces,
    workspaceLoading,
    workspaceError,
    activeWorkspace,
    showCreateWorkspace,
    setShowCreateWorkspace,
    editingWorkspace,
    workspaceTitle,
    setWorkspaceTitle,
    workspaceTmt,
    setWorkspaceTmt,
    workspaceDescription,
    setWorkspaceDescription,
    workspaceStatus,
    setWorkspaceStatus,
    activeWorkspaceTab,
    setActiveWorkspaceTab,
    rawPreview,
    approved,
    setApproved,
    showPreviewPopup,
    setShowPreviewPopup,
    lookupResult,
    lookupLoading,
    manualCategoryDrafts,
    categorySaving,
    categorySaveMessage,
    dataset,
    cleaningMode,
    workspacePreview,
    chooseEselon,
    resetWorkflow,
    openDraft,
    openCreateWorkspace,
    openEditWorkspace,
    closeWorkspaceModal,
    saveWorkspace,
    deleteWorkspace,
    handleUpload,
    saveManualCategories,
    updateManualCategoryDraft,
  };
}
