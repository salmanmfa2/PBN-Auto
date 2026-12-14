import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useNavigate } from 'react-router-dom';
import * as pelantikanApi from '../../../services/api/pelantikan';
import type {
  PelantikanAgendaDetail,
  PelantikanAgendaFields,
  PelantikanAgendaSummary,
} from '../../../types';
import {
  agendaFields,
  EMPTY_AGENDA_FIELDS,
  getErrorMessage,
} from '../utils/pelantikanHelpers';

export interface UsePelantikanAgendaOptions {
  agendaId?: string;
  agendaBasePath?: string;
  onAgendaLoaded?: (loadedAgenda: PelantikanAgendaDetail | null) => void;
}

export function usePelantikanAgenda({
  agendaId,
  agendaBasePath = '/undangan-pelantikan',
  onAgendaLoaded,
}: UsePelantikanAgendaOptions) {
  const navigate = useNavigate();
  const [agendas, setAgendas] = useState<PelantikanAgendaSummary[]>([]);
  const [agenda, setAgenda] = useState<PelantikanAgendaDetail | null>(null);
  const [fields, setFields] = useState<PelantikanAgendaFields>(EMPTY_AGENDA_FIELDS);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isEditingAgenda, setIsEditingAgenda] = useState(false);
  const [deletingHistoryAgendaId, setDeletingHistoryAgendaId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const onAgendaLoadedRef = useRef(onAgendaLoaded);
  useEffect(() => {
    onAgendaLoadedRef.current = onAgendaLoaded;
  }, [onAgendaLoaded]);

  const loadPage = useCallback(async (active: () => boolean) => {
    setIsLoading(true);
    setError(null);
    try {
      if (agendaId) {
        const loadedAgenda = await pelantikanApi.getPelantikanAgenda(agendaId);
        if (!active()) return;
        setAgenda(loadedAgenda);
        setFields(agendaFields(loadedAgenda));
        setIsEditingAgenda(false);
        onAgendaLoadedRef.current?.(loadedAgenda);
      } else {
        const loadedAgendas = await pelantikanApi.listPelantikanAgendas();
        if (!active()) return;
        setAgendas(loadedAgendas);
        setAgenda(null);
        setFields(EMPTY_AGENDA_FIELDS);
        setIsEditingAgenda(false);
        onAgendaLoadedRef.current?.(null);
      }
    } catch (loadError) {
      if (active()) setError(getErrorMessage(loadError));
    } finally {
      if (active()) setIsLoading(false);
    }
  }, [agendaId]);

  useEffect(() => {
    let active = true;
    void loadPage(() => active);
    return () => {
      active = false;
    };
  }, [loadPage]);

  useEffect(() => {
    if (!isCreateModalOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsCreateModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCreateModalOpen]);

  const updateFields = useCallback((key: keyof PelantikanAgendaFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
  }, []);

  const openCreateModal = useCallback(() => {
    setError(null);
    setIsCreateModalOpen(true);
  }, []);

  const closeCreateModal = useCallback(() => {
    setIsCreateModalOpen(false);
  }, []);

  const createAgenda = useCallback(async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setError(null);
    setIsSaving(true);
    try {
      const created = await pelantikanApi.createPelantikanAgenda(fields, 'all_sheets');
      setIsCreateModalOpen(false);
      navigate(`${agendaBasePath}/${created.id}`);
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }, [agendaBasePath, fields, navigate]);

  const saveAgenda = useCallback(async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!agendaId) return;
    setError(null);
    setNotice(null);
    setIsSaving(true);
    try {
      await pelantikanApi.updatePelantikanAgenda(agendaId, fields);
      const refreshed = await pelantikanApi.getPelantikanAgenda(agendaId);
      setAgenda(refreshed);
      setFields(agendaFields(refreshed));
      setIsEditingAgenda(false);
      setNotice('Detail agenda berhasil disimpan.');
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }, [agendaId, fields]);

  const cancelEditAgenda = useCallback(() => {
    if (agenda) setFields(agendaFields(agenda));
    setIsEditingAgenda(false);
    setNotice(null);
  }, [agenda]);

  const deleteAgenda = useCallback(async () => {
    if (!agendaId || !window.confirm('Hapus agenda ini beserta riwayat pegawainya?')) return;
    setError(null);
    setIsDeleting(true);
    try {
      await pelantikanApi.deletePelantikanAgenda(agendaId);
      navigate(agendaBasePath);
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setIsDeleting(false);
    }
  }, [agendaBasePath, agendaId, navigate]);

  const deleteHistoryAgenda = useCallback(async (item: PelantikanAgendaSummary) => {
    if (!window.confirm(`Hapus agenda ${item.nd_undangan_pelantikan} beserta riwayat pegawainya?`)) {
      return;
    }
    setError(null);
    setNotice(null);
    setDeletingHistoryAgendaId(item.id);
    try {
      await pelantikanApi.deletePelantikanAgenda(item.id);
      setAgendas((current) => current.filter((agendaItem) => agendaItem.id !== item.id));
      setNotice('Agenda berhasil dihapus dari riwayat.');
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    } finally {
      setDeletingHistoryAgendaId(null);
    }
  }, []);

  const navigateBack = useCallback(() => {
    if (agendaId) {
      if (isEditingAgenda && !window.confirm('Batalkan perubahan detail agenda yang belum disimpan?')) {
        return;
      }
      navigate(agendaBasePath);
      return;
    }
    navigate('/');
  }, [agendaBasePath, agendaId, isEditingAgenda, navigate]);

  const openAgendaDetail = useCallback((id: string) => {
    navigate(`${agendaBasePath}/${id}`);
  }, [agendaBasePath, navigate]);

  return {
    agendas,
    agenda,
    setAgenda,
    fields,
    updateFields,
    isCreateModalOpen,
    openCreateModal,
    closeCreateModal,
    isLoading,
    isSaving,
    isDeleting,
    isEditingAgenda,
    setIsEditingAgenda,
    deletingHistoryAgendaId,
    error,
    setError,
    notice,
    setNotice,
    createAgenda,
    saveAgenda,
    cancelEditAgenda,
    deleteAgenda,
    deleteHistoryAgenda,
    navigateBack,
    openAgendaDetail,
  };
}
