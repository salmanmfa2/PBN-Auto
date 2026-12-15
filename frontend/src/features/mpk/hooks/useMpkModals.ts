import { useEffect, useState, type FormEvent, type RefObject } from 'react';
import * as apiClient from '../../../services/api';
import type {
  MpkDocumentFields,
  MpkDocumentRecord,
  MpkDocumentVersionFields,
} from '../../../types';
import {
  emptyFields,
  normalizeExternalUrl,
  todayForDateInput,
  type FormMode,
  type PendingAction,
  type SecureMutationKind,
  type SecureMutationState,
} from '../utils/mpkHelpers';

interface UseMpkModalsOptions {
  page: number;
  setPage: (page: number) => void;
  refreshRecords: (targetPage?: number) => Promise<void>;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

/**
 * Coordinates MPK document modals, CRUD mutations, password verification prompts, and hotkeys.
 */
export function useMpkModals({
  page,
  setPage,
  refreshRecords,
  searchInputRef,
}: UseMpkModalsOptions) {
  const [sourceOptions, setSourceOptions] = useState<MpkDocumentRecord[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [formMode, setFormMode] = useState<FormMode | null>(null);
  const [editingRecord, setEditingRecord] = useState<MpkDocumentRecord | null>(null);
  const [detailRecord, setDetailRecord] = useState<MpkDocumentRecord | null>(null);
  const [fields, setFields] = useState<MpkDocumentFields>(emptyFields);
  const [versionSourceId, setVersionSourceId] = useState<number | ''>('');
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [secureOpenRecord, setSecureOpenRecord] = useState<MpkDocumentRecord | null>(null);
  const [secureOpenPassword, setSecureOpenPassword] = useState('');
  const [secureOpenError, setSecureOpenError] = useState<string | null>(null);
  const [authorizedEditPassword, setAuthorizedEditPassword] = useState('');
  const [versionPassword, setVersionPassword] = useState('');
  const [secureMutation, setSecureMutation] = useState<SecureMutationState | null>(null);
  const [secureMutationPassword, setSecureMutationPassword] = useState('');
  const [secureMutationError, setSecureMutationError] = useState<string | null>(null);

  const closeSecureOpen = () => {
    setSecureOpenRecord(null);
    setSecureOpenPassword('');
    setSecureOpenError(null);
  };

  const closeSecureMutation = () => {
    setSecureMutation(null);
    setSecureMutationPassword('');
    setSecureMutationError(null);
  };

  const resetForm = () => {
    setFormMode(null);
    setEditingRecord(null);
    setFields(emptyFields);
    setVersionSourceId('');
    setAuthorizedEditPassword('');
    setVersionPassword('');
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        if (secureOpenRecord) {
          closeSecureOpen();
          return;
        }
        if (secureMutation) {
          closeSecureMutation();
          return;
        }
        if (pendingAction) {
          setPendingAction(null);
          return;
        }
        if (detailRecord) {
          setDetailRecord(null);
          return;
        }
        if (formMode) {
          setFormMode(null);
          return;
        }
      }

      const target = event.target;
      const isEditable = target instanceof HTMLElement
        && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (event.key === '/' && !event.altKey && !event.ctrlKey && !event.metaKey && !isEditable) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [detailRecord, formMode, isSaving, pendingAction, searchInputRef, secureMutation, secureOpenRecord]);

  const openNewChoice = () => {
    setActionError(null);
    setNotice(null);
    setEditingRecord(null);
    setFields({ ...emptyFields, last_updated: todayForDateInput() });
    setVersionSourceId('');
    setVersionPassword('');
    setFormMode('choice');
  };

  const openVersionMode = async () => {
    setActionError(null);
    try {
      const result = await apiClient.getMpkDocuments({ status: 'active', page_size: 200 });
      setSourceOptions(result.records);
      setFields({ ...emptyFields, last_updated: todayForDateInput() });
      setVersionSourceId(result.records[0]?.id ?? '');
      setVersionPassword('');
      setFormMode('version');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    }
  };

  const openEdit = (record: MpkDocumentRecord, currentPassword = '') => {
    setActionError(null);
    setNotice(null);
    setEditingRecord(record);
    setAuthorizedEditPassword(currentPassword);
    setFields({
      name: record.name,
      description: record.description ?? '',
      cluster: record.cluster,
      custom_cluster: record.custom_cluster ?? '',
      document_url: record.high_security_encryption ? '' : record.document_url,
      document_password: '',
      document_password_confirm: '',
      high_security_encryption: record.high_security_encryption,
      current_password: currentPassword,
      last_updated: record.last_updated,
    });
    setFormMode('edit');
  };

  const openDocument = (record: MpkDocumentRecord) => {
    setActionError(null);
    if (!record.high_security_encryption) {
      window.open(normalizeExternalUrl(record.document_url), '_blank', 'noopener,noreferrer');
      return;
    }
    setSecureOpenPassword('');
    setSecureOpenError(null);
    setSecureOpenRecord(record);
  };

  const submitSecureOpen = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!secureOpenRecord) return;
    setSecureOpenError(null);
    setIsSaving(true);
    try {
      const result = await apiClient.openMpkDocument(secureOpenRecord.id, secureOpenPassword);
      closeSecureOpen();
      window.open(normalizeExternalUrl(result.document_url), '_blank', 'noopener,noreferrer');
    } catch (error) {
      setSecureOpenError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const refreshRecord = async (record: MpkDocumentRecord) => {
    setActionError(null);
    setIsSaving(true);
    try {
      await apiClient.refreshMpkDocument(record.id);
      setNotice(`Last Updates "${record.name}" ${record.version_label} diperbarui menjadi hari ini.`);
      await refreshRecords(page);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const requestMutation = (kind: SecureMutationKind, record: MpkDocumentRecord) => {
    setActionError(null);
    setNotice(null);
    if (record.high_security_encryption) {
      setSecureMutation({ kind, record });
      setSecureMutationPassword('');
      setSecureMutationError(null);
      return;
    }
    if (kind === 'edit') {
      openEdit(record);
      return;
    }
    if (kind === 'refresh') {
      void refreshRecord(record);
      return;
    }
    setPendingAction({ kind, record });
  };

  const executeSecureMutation = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!secureMutation) return;
    setSecureMutationError(null);
    setIsSaving(true);
    try {
      const { kind, record } = secureMutation;
      if (kind === 'edit') {
        await apiClient.openMpkDocument(record.id, secureMutationPassword);
        setAuthorizedEditPassword(secureMutationPassword);
        const verifiedPassword = secureMutationPassword;
        closeSecureMutation();
        openEdit(record, verifiedPassword);
        return;
      }
      if (kind === 'refresh') {
        await apiClient.refreshMpkDocument(record.id, secureMutationPassword);
        setNotice(`Last Updates "${record.name}" ${record.version_label} diperbarui menjadi hari ini.`);
      } else if (kind === 'delete-version') {
        await apiClient.deleteMpkDocumentVersion(record.id, secureMutationPassword);
        setNotice(`Versi ${record.version_label} dari "${record.name}" dihapus.`);
      } else if (kind === 'archive') {
        await apiClient.archiveMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya diarsipkan.`);
      } else if (kind === 'restore') {
        await apiClient.restoreMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya dipulihkan.`);
      } else {
        await apiClient.permanentlyDeleteMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" dan seluruh versinya dihapus permanen.`);
      }
      closeSecureMutation();
      await refreshRecords(page);
    } catch (error) {
      setSecureMutationError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const submitDocumentForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError(null);
    if (
      fields.high_security_encryption
      && (formMode === 'new' || (formMode === 'edit' && !editingRecord?.high_security_encryption))
      && (!fields.document_password || !fields.document_password_confirm)
    ) {
      setActionError('Isi Password dan Konfirmasi Password untuk mengaktifkan High Security Encryption.');
      return;
    }
    if (
      fields.high_security_encryption
      && (fields.document_password || fields.document_password_confirm)
      && fields.document_password !== fields.document_password_confirm
    ) {
      setActionError('Password dan Konfirmasi Password harus sama.');
      return;
    }
    setIsSaving(true);
    try {
      if (formMode === 'new') {
        const created = await apiClient.createMpkDocument(fields);
        resetForm();
        setNotice(
          created.duplicate_warning
            ? `Dokumen "${created.name}" ditambahkan dengan peringatan nama duplikat.`
            : `Dokumen "${created.name}" ditambahkan sebagai v1.`,
        );
      } else if (formMode === 'version') {
        if (versionSourceId === '') {
          throw new Error('Pilih dokumen yang akan dibuatkan versinya.');
        }
        const versionFields: MpkDocumentVersionFields = {
          source_document_id: versionSourceId,
          document_url: fields.document_url,
          password: versionPassword,
          last_updated: fields.last_updated,
        };
        const created = await apiClient.createMpkDocumentVersion(versionFields);
        resetForm();
        setNotice(`Versi ${created.version_label} ditambahkan untuk "${created.name}".`);
      } else if (formMode === 'edit' && editingRecord) {
        await apiClient.updateMpkDocument(editingRecord.id, {
          ...fields,
          current_password: authorizedEditPassword,
        });
        resetForm();
        setNotice(`Versi ${editingRecord.version_label} berhasil diperbarui.`);
      }
      await refreshRecords(1);
      setPage(1);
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
      const { kind, record } = pendingAction;
      if (kind === 'delete-version') {
        await apiClient.deleteMpkDocumentVersion(record.id);
        setNotice(`Versi ${record.version_label} dari "${record.name}" dihapus.`);
      } else if (kind === 'archive') {
        await apiClient.archiveMpkDocument(record.root_document_id);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya diarsipkan.`);
      } else if (kind === 'restore') {
        await apiClient.restoreMpkDocument(record.root_document_id);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya dipulihkan.`);
      } else {
        await apiClient.permanentlyDeleteMpkDocument(record.root_document_id);
        setNotice(`Dokumen "${record.name}" dan seluruh versinya dihapus permanen.`);
      }
      setPendingAction(null);
      await refreshRecords(page);
    } catch (error) {
      setActionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    sourceOptions,
    isSaving,
    actionError,
    setActionError,
    notice,
    setNotice,
    formMode,
    setFormMode,
    editingRecord,
    detailRecord,
    setDetailRecord,
    fields,
    setFields,
    versionSourceId,
    setVersionSourceId,
    pendingAction,
    setPendingAction,
    secureOpenRecord,
    secureOpenPassword,
    setSecureOpenPassword,
    secureOpenError,
    versionPassword,
    setVersionPassword,
    secureMutation,
    secureMutationPassword,
    setSecureMutationPassword,
    secureMutationError,
    closeSecureOpen,
    closeSecureMutation,
    resetForm,
    openNewChoice,
    openVersionMode,
    openDocument,
    submitSecureOpen,
    requestMutation,
    executeSecureMutation,
    submitDocumentForm,
    runPendingAction,
  };
}
