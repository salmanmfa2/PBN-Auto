import { useCallback, useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import { useMenuAccess } from '../../../contexts/MenuAccessContext';
import { useViewport } from '../../../hooks/useViewport';
import type { PelantikanAgendaDetail } from '../../../types';
import { usePelantikanAgenda } from './usePelantikanAgenda';
import { usePelantikanDocuments } from './usePelantikanDocuments';
import { usePelantikanSelection } from './usePelantikanSelection';
import { usePelantikanWorkbook } from './usePelantikanWorkbook';
import { useRosterColumnResize } from './useRosterColumnResize';

export const AGENDA_BASE_PATH = '/undangan-pelantikan';

export function usePelantikanWorkspace(agendaId?: string) {
  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const { user, logout } = useAuth();
  const { canEdit } = useMenuAccess();
  const canEditAgenda = canEdit('nd-undangan');

  const columnResize = useRosterColumnResize();

  const onAgendaLoadedRef = useRef<(loaded: PelantikanAgendaDetail | null) => void>(() => {});
  const onWorkbookUploadedRef = useRef<(refreshed: PelantikanAgendaDetail) => void>(() => {});
  const onChoicesSavedRef = useRef<(updated: PelantikanAgendaDetail) => void>(() => {});

  const handleAgendaLoaded = useCallback((loaded: PelantikanAgendaDetail | null) => {
    onAgendaLoadedRef.current(loaded);
  }, []);

  const handleWorkbookUploaded = useCallback((refreshed: PelantikanAgendaDetail) => {
    onWorkbookUploadedRef.current(refreshed);
  }, []);

  const handleChoicesSaved = useCallback((updated: PelantikanAgendaDetail) => {
    onChoicesSavedRef.current(updated);
  }, []);

  const agendaState = usePelantikanAgenda({
    agendaId,
    agendaBasePath: AGENDA_BASE_PATH,
    onAgendaLoaded: handleAgendaLoaded,
  });

  const workbook = usePelantikanWorkbook({
    agendaId,
    fields: agendaState.fields,
    isEditingAgenda: agendaState.isEditingAgenda,
    setError: agendaState.setError,
    setNotice: agendaState.setNotice,
    onWorkbookUploaded: handleWorkbookUploaded,
  });

  const selection = usePelantikanSelection({
    agendaId,
    agenda: agendaState.agenda,
    setError: agendaState.setError,
    setNotice: agendaState.setNotice,
    onChoicesSaved: handleChoicesSaved,
  });

  const documents = usePelantikanDocuments({
    agendaId,
    agenda: agendaState.agenda,
    choices: selection.choices,
    choicesDirty: selection.choicesDirty,
    setError: agendaState.setError,
    setNotice: agendaState.setNotice,
    onAgendaRefreshed: agendaState.setAgenda,
  });

  useLayoutEffect(() => {
    onAgendaLoadedRef.current = (loaded) => {
      workbook.syncFromLoadedAgenda(loaded);
      selection.syncChoicesFromAgenda(loaded, {
        markPendampingDirty: true,
        resetFilters: loaded === null,
      });
      documents.resetExcludedDocuments();
    };
    onWorkbookUploadedRef.current = (refreshed) => {
      agendaState.setAgenda(refreshed);
      selection.syncChoicesFromAgenda(refreshed);
      documents.resetExcludedDocuments();
    };
    onChoicesSavedRef.current = (updated) => {
      agendaState.setAgenda(updated);
      documents.resetExcludedDocuments();
    };
  });

  const handleCancelEdit = useCallback(() => {
    agendaState.cancelEditAgenda();
    columnResize.clearColumnWidthError();
  }, [agendaState, columnResize]);

  const handleResetColumnWidths = useCallback(() => {
    columnResize.resetColumnWidths();
    agendaState.setError(null);
  }, [agendaState, columnResize]);

  const handleLoginRedirect = useCallback(() => {
    void logout().then(() => navigate('/login', { replace: true }));
  }, [logout, navigate]);

  const handleBackToHistory = useCallback(() => {
    navigate(AGENDA_BASE_PATH);
  }, [navigate]);

  return {
    user,
    isMobile,
    canEditAgenda,
    visibleError: agendaState.error ?? columnResize.columnWidthError,
    columnResize,
    agendaState,
    workbook,
    selection,
    documents,
    handleCancelEdit,
    handleResetColumnWidths,
    handleLoginRedirect,
    handleBackToHistory,
  };
}
