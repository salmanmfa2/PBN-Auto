import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import * as apiClient from '../services/api';
import { useMenuAccess } from '../contexts/MenuAccessContext';
import type {
  MpkCluster,
  MpkDocumentFields,
  MpkDocumentRecord,
  MpkDocumentStatusFilter,
  MpkDocumentVersionFields,
} from '../types';
import { Spinner } from '../components/Spinner';
import { useViewport } from '../hooks/useViewport';
import { MobileMpkCardList } from '../features/mpk/components/MobileMpkCardList';

const MPK_FIXED_CLUSTERS: MpkCluster[] = [
  'Mutasi',
  'Kinerja',
  'Grading',
  'Research',
  'IT',
  'Other',
];

const emptyFields: MpkDocumentFields = {
  name: '',
  description: '',
  cluster: 'Mutasi',
  custom_cluster: '',
  document_url: '',
  document_password: '',
  document_password_confirm: '',
  high_security_encryption: false,
  current_password: '',
  last_updated: '',
};

type FormMode = 'choice' | 'new' | 'version' | 'edit';

type PendingAction =
  | {
      kind: 'delete-version' | 'archive' | 'restore' | 'permanent';
      record: MpkDocumentRecord;
    }
  | null;

type SecureMutationKind =
  | 'edit'
  | 'delete-version'
  | 'archive'
  | 'restore'
  | 'permanent'
  | 'refresh';

function todayForDateInput(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

function formatDate(value: string): string {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00+07:00`));
}

function formatRelativeAge(value: string): string | null {
  if (!value) return null;
  const target = new Date(`${value.slice(0, 10)}T00:00:00+07:00`);
  if (Number.isNaN(target.getTime())) return null;

  const todayStr = todayForDateInput();
  const today = new Date(`${todayStr}T00:00:00+07:00`);
  const diffDays = Math.round((today.getTime() - target.getTime()) / 86_400_000);

  if (diffDays === 0) return 'Hari ini';
  if (diffDays === 1) return 'Kemarin';
  if (diffDays > 1 && diffDays <= 30) return `${diffDays} hari lalu`;
  return null;
}

function normalizeExternalUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed) || /^\/\//.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return `https://${trimmed}`;
}

function clusterBadge(clusterDisplay: string): string {
  if (clusterDisplay === 'Mutasi') return 'border-rose-500/35 bg-rose-500/10 text-rose-300';
  if (clusterDisplay === 'Kinerja') return 'border-sky-500/35 bg-sky-500/10 text-sky-300';
  if (clusterDisplay === 'Grading') return 'border-violet-500/35 bg-violet-500/10 text-violet-300';
  if (clusterDisplay === 'Research') return 'border-amber-500/35 bg-amber-500/10 text-amber-300';
  if (clusterDisplay === 'IT') return 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300';
  return 'border-slate-600/70 bg-slate-800/60 text-slate-300';
}

function PasswordToggleButton({
  visible,
  onToggle,
}: {
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={visible}
      aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
      title={visible ? 'Sembunyikan password' : 'Tampilkan password'}
      onClick={onToggle}
      className="absolute inset-y-0 right-2 flex items-center rounded-lg px-1.5 text-slate-400 transition hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
    >
      {visible ? (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M3 3l18 18" />
          <path d="M10.58 10.58a2 2 0 0 0 2.83 2.83" />
          <path d="M9.88 5.09A10.94 10.94 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.17 4.19" />
          <path d="M6.61 6.61A17.6 17.6 0 0 0 2 12s3.6 7 10 7a10.7 10.7 0 0 0 5.39-1.61" />
        </svg>
      ) : (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  );
}

export default function MpkDocumentPage() {
  const navigate = useNavigate();
  const { isMobile } = useViewport();
  const { canEdit } = useMenuAccess();
  const canManageDocuments = canEdit('progress-bahan');

  const [records, setRecords] = useState<MpkDocumentRecord[]>([]);
  const [sourceOptions, setSourceOptions] = useState<MpkDocumentRecord[]>([]);
  const [fixedClusters, setFixedClusters] = useState<MpkCluster[]>(MPK_FIXED_CLUSTERS);
  const [customClusters, setCustomClusters] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [clusterFilter, setClusterFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<MpkDocumentStatusFilter>('active');
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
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
  const [secureMutation, setSecureMutation] = useState<{
    kind: SecureMutationKind;
    record: MpkDocumentRecord;
  } | null>(null);
  const [secureMutationPassword, setSecureMutationPassword] = useState('');
  const [secureMutationError, setSecureMutationError] = useState<string | null>(null);

  // Password visibility toggles
  const [showDocPassword, setShowDocPassword] = useState(false);
  const [showVersionPassword, setShowVersionPassword] = useState(false);
  const [showSecureOpenPassword, setShowSecureOpenPassword] = useState(false);
  const [showSecureMutationPassword, setShowSecureMutationPassword] = useState(false);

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

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSaving) {
        if (secureOpenRecord) {
          setSecureOpenRecord(null);
          setSecureOpenPassword('');
          setSecureOpenError(null);
          setShowSecureOpenPassword(false);
          return;
        }
        if (secureMutation) {
          setSecureMutation(null);
          setSecureMutationPassword('');
          setSecureMutationError(null);
          setShowSecureMutationPassword(false);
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
  }, [detailRecord, formMode, isSaving, pendingAction, secureMutation, secureOpenRecord]);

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

  const resetForm = () => {
    setFormMode(null);
    setEditingRecord(null);
    setFields(emptyFields);
    setVersionSourceId('');
    setAuthorizedEditPassword('');
    setVersionPassword('');
    setShowDocPassword(false);
    setShowVersionPassword(false);
  };

  const openNewChoice = () => {
    setActionError(null);
    setNotice(null);
    setEditingRecord(null);
    setFields({
      ...emptyFields,
      last_updated: todayForDateInput(),
    });
    setVersionSourceId('');
    setVersionPassword('');
    setShowDocPassword(false);
    setShowVersionPassword(false);
    setFormMode('choice');
  };

  const openVersionMode = async () => {
    setActionError(null);
    try {
      const result = await apiClient.getMpkDocuments({
        status: 'active',
        page_size: 200,
      });
      setSourceOptions(result.records);
      setFields({
        ...emptyFields,
        last_updated: todayForDateInput(),
      });
      setVersionSourceId(result.records[0]?.id ?? '');
      setVersionPassword('');
      setShowVersionPassword(false);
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
    setShowDocPassword(false);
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
      window.open(
        normalizeExternalUrl(record.document_url),
        '_blank',
        'noopener,noreferrer',
      );
      return;
    }
    setSecureOpenPassword('');
    setSecureOpenError(null);
    setShowSecureOpenPassword(false);
    setSecureOpenRecord(record);
  };

  const submitSecureOpen = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!secureOpenRecord) return;
    setSecureOpenError(null);
    setIsSaving(true);
    try {
      const result = await apiClient.openMpkDocument(
        secureOpenRecord.id,
        secureOpenPassword,
      );
      setSecureOpenRecord(null);
      setSecureOpenPassword('');
      setShowSecureOpenPassword(false);
      window.open(
        normalizeExternalUrl(result.document_url),
        '_blank',
        'noopener,noreferrer',
      );
    } catch (error) {
      setSecureOpenError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSaving(false);
    }
  };

  const requestMutation = (
    kind: SecureMutationKind,
    record: MpkDocumentRecord,
  ) => {
    setActionError(null);
    setNotice(null);
    if (kind === 'edit') {
      if (record.high_security_encryption) {
        setSecureMutation({ kind, record });
        setSecureMutationPassword('');
        setSecureMutationError(null);
        setShowSecureMutationPassword(false);
      } else {
        openEdit(record);
      }
      return;
    }
    if (record.high_security_encryption) {
      setSecureMutation({ kind, record });
      setSecureMutationPassword('');
      setSecureMutationError(null);
      setShowSecureMutationPassword(false);
      return;
    }
    if (kind === 'refresh') {
      void refreshRecord(record);
      return;
    }
    setPendingAction({ kind, record });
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
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        openEdit(record, secureMutationPassword);
      } else if (kind === 'refresh') {
        await apiClient.refreshMpkDocument(record.id, secureMutationPassword);
        setNotice(`Last Updates "${record.name}" ${record.version_label} diperbarui menjadi hari ini.`);
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        await refreshRecords(page);
      } else if (kind === 'delete-version') {
        await apiClient.deleteMpkDocumentVersion(record.id, secureMutationPassword);
        setNotice(`Versi ${record.version_label} dari "${record.name}" dihapus.`);
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        await refreshRecords(page);
      } else if (kind === 'archive') {
        await apiClient.archiveMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya diarsipkan.`);
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        await refreshRecords(page);
      } else if (kind === 'restore') {
        await apiClient.restoreMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" beserta seluruh versinya dipulihkan.`);
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        await refreshRecords(page);
      } else {
        await apiClient.permanentlyDeleteMpkDocument(record.root_document_id, secureMutationPassword);
        setNotice(`Dokumen "${record.name}" dan seluruh versinya dihapus permanen.`);
        setSecureMutation(null);
        setSecureMutationPassword('');
        setShowSecureMutationPassword(false);
        await refreshRecords(page);
      }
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
      && (
        formMode === 'new'
        || (formMode === 'edit' && !editingRecord?.high_security_encryption)
      )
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

  const statusTabs: Array<{
    value: MpkDocumentStatusFilter;
    label: string;
  }> = [
    { value: 'active', label: 'Aktif' },
    { value: 'archived', label: 'Arsip' },
    { value: 'all', label: 'Semua' },
  ];

  const activeStatusLabel = statusTabs.find((tab) => tab.value === statusFilter)?.label ?? 'Aktif';

  const pendingTitle =
    pendingAction?.kind === 'delete-version'
      ? 'Hapus versi dokumen?'
      : pendingAction?.kind === 'archive'
        ? 'Arsipkan dokumen?'
        : pendingAction?.kind === 'restore'
          ? 'Pulihkan dokumen?'
          : 'Hapus dokumen permanen?';

  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <main className="mpk-doc-page relative isolate min-h-screen overflow-x-clip bg-surface-950 px-3 pb-16 pt-4 text-slate-100 md:px-6 md:pt-24 lg:px-8 lg:pt-28">
      {/* Ambient Radial Glow & Subtle Grid */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_80%_45%_at_50%_-10%,rgba(14,165,233,0.14),transparent)]"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.03]"
        style={{
          backgroundImage: 'linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-[1500px]">
        {/* Hero Header */}
        <header className="mpk-header rounded-3xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl ring-1 ring-inset ring-white/5 backdrop-blur-xl sm:p-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
            <div className="min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-sky-300 transition hover:border-sky-500/40 hover:bg-slate-800 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 md:inline-flex"
                >
                  <span aria-hidden="true">←</span> Kembali ke Dashboard
                </button>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  Pustaka Dokumen MPK
                </span>
              </div>

              <h1 className="text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
                Bahan Pendukung MPK
              </h1>
              <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
                Pustaka tautan OneDrive terverifikasi dengan kontrol versi dan enkripsi untuk bahan rapat Mutasi, Kinerja, Grading, Research, IT, dan cluster kustom.
              </p>
            </div>

            <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:shrink-0">
              {/* Compact Telemetry Pills */}
              <div className="grid grid-cols-3 gap-2">
                <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Versi</p>
                  <p className="mt-0.5 text-base font-bold text-slate-100">{total}</p>
                </div>
                <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tampilan</p>
                  <p className="mt-0.5 text-sm font-bold text-sky-300">{activeStatusLabel}</p>
                </div>
                <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Izin Akses</p>
                  <p className={`mt-0.5 text-xs font-bold ${canManageDocuments ? 'text-emerald-300' : 'text-slate-300'}`}>
                    {canManageDocuments ? 'Kelola' : 'Baca Saja'}
                  </p>
                </div>
              </div>

              {canManageDocuments && (
                <button
                  type="button"
                  onClick={openNewChoice}
                  className="btn-primary justify-center px-4 py-2.5 shadow-md shadow-sky-950/40"
                >
                  <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                  </svg>
                  <span>Tambah Dokumen</span>
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Feedback Alerts */}
        {loadError && (
          <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
            <span>Gagal memuat dokumen: {loadError}</span>
            <button type="button" onClick={() => void refreshRecords(page)} className="btn-secondary">
              Coba lagi
            </button>
          </div>
        )}
        {actionError && (
          <div role="alert" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-700/60 bg-rose-900/30 px-4 py-3 text-sm text-rose-200 backdrop-blur-md">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError(null)}
              aria-label="Tutup pesan galat"
              className="rounded-lg p-1 text-rose-300 hover:bg-rose-500/20"
            >
              ×
            </button>
          </div>
        )}
        {notice && (
          <div role="status" className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-700/60 bg-emerald-900/25 px-4 py-3 text-sm text-emerald-200 backdrop-blur-md">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notifikasi"
              className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-500/20"
            >
              ×
            </button>
          </div>
        )}

        {/* Main Document Table Card */}
        <section className="mpk-card mt-5 overflow-hidden rounded-3xl border border-slate-800/90 bg-slate-900/75 shadow-xl ring-1 ring-inset ring-white/5 backdrop-blur-xl">
          {/* Toolbar: Status Tabs + Search + Cluster Dropdown */}
          <div className="flex flex-col justify-between gap-4 border-b border-slate-800 px-5 py-4 xl:flex-row xl:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <div className="mpk-subpanel inline-flex rounded-xl border border-slate-800 bg-slate-950/60 p-1" role="tablist" aria-label="Filter status dokumen">
                {statusTabs.map((tab) => {
                  const active = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setStatusFilter(tab.value)}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                        active
                          ? 'bg-sky-500 text-white shadow-xs'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <span className="text-xs text-slate-400">
                Menampilkan <strong className="font-semibold text-slate-200">{records.length}</strong> dari{' '}
                <strong className="font-semibold text-slate-200">{total}</strong> versi
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Search Box */}
              <div className="relative w-full sm:w-80">
                <svg
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path strokeLinecap="round" d="M20 20l-4-4" />
                </svg>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Cari nama, deskripsi, atau tautan..."
                  className="input h-9.5 pl-9 pr-14"
                />
                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-0.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  >
                    ×
                  </button>
                ) : (
                  <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                    /
                  </kbd>
                )}
              </div>

              {/* Cluster Dropdown */}
              <select
                value={clusterFilter}
                onChange={(event) => setClusterFilter(event.target.value)}
                className="input h-9.5 w-full sm:w-44"
                aria-label="Filter cluster"
              >
                <option value="">Semua Cluster</option>
                {clusterOptions.map((cluster) => (
                  <option key={cluster} value={cluster}>{cluster}</option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="btn-ghost h-9.5 border border-slate-700/80 px-3 text-xs"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Quick Cluster Pills Bar */}
          <div className="mpk-subpanel no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-slate-800 bg-slate-950/35 px-4 py-2.5 sm:px-5">
            <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Cluster:
            </span>
            <button
              type="button"
              onClick={() => setClusterFilter('')}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                clusterFilter === ''
                  ? 'border-sky-400/50 bg-sky-500/15 text-sky-300'
                  : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
              }`}
            >
              Semua
            </button>
            {quickClusterPills.map((cluster) => {
              const isSelected = clusterFilter.toLocaleLowerCase('id') === cluster.toLocaleLowerCase('id');
              return (
                <button
                  key={cluster}
                  type="button"
                  onClick={() => setClusterFilter(isSelected ? '' : cluster)}
                  className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition ${
                    isSelected
                      ? clusterBadge(cluster)
                      : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                  }`}
                >
                  {cluster}
                </button>
              );
            })}
          </div>

          {/* Table Content */}
          {isLoading ? (
            <div className="flex justify-center p-14"><Spinner label="Memuat dokumen…" /></div>
          ) : records.length === 0 ? (
            <div className="p-14 text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-800 bg-slate-900 text-slate-400">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-slate-200">Belum ada dokumen yang cocok</p>
              <p className="mt-1 text-xs text-slate-400">
                {hasActiveFilters
                  ? 'Coba ubah kata kunci pencarian, cluster, atau tab status.'
                  : 'Tambahkan dokumen pendukung rapat MPK pertama Anda.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {hasActiveFilters && (
                  <button type="button" onClick={resetAllFilters} className="btn-secondary">
                    Reset Filter
                  </button>
                )}
                {canManageDocuments && (
                  <button type="button" onClick={openNewChoice} className="btn-primary">
                    Tambah Dokumen
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              {(() => {
                const tableEl = (
                  <div className="max-h-[68vh] overflow-auto">
                <table className="w-full table-auto text-left text-xs">
                  <thead className="mpk-table-head sticky top-0 z-10 border-b border-slate-800 bg-slate-900/95 text-[11px] uppercase tracking-wider text-slate-300 backdrop-blur-md">
                    <tr>
                      <th className="px-4 py-3.5 font-semibold">Versi</th>
                      <th className="px-4 py-3.5 font-semibold">Dokumen &amp; Deskripsi</th>
                      <th className="px-4 py-3.5 font-semibold">Cluster</th>
                      <th className="px-4 py-3.5 font-semibold">Tautan</th>
                      <th className="px-4 py-3.5 font-semibold">Keamanan</th>
                      <th className="px-4 py-3.5 font-semibold">Last Updates</th>
                      <th className="px-4 py-3.5 font-semibold">Status</th>
                      {canManageDocuments && (
                        <th className="px-4 py-3.5 text-right font-semibold">Aksi</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {records.map((record) => {
                      const relativeAge = formatRelativeAge(record.last_updated);
                      const hasLongDescription = (record.description?.length ?? 0) > 110;

                      return (
                        <tr key={record.id} className="group transition-colors hover:bg-slate-800/40">
                          {/* Version */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <div className="flex flex-col items-start gap-1">
                              <span className="inline-flex rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-sky-300">
                                {record.version_label}
                              </span>
                              {record.base_document_id === null && (
                                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
                                  Base
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Name & Description */}
                          <td className="max-w-md px-4 py-3.5 align-top">
                            <div className="flex items-start gap-1.5">
                              <button
                                type="button"
                                onClick={() => setDetailRecord(record)}
                                className="break-words text-left text-sm font-semibold leading-snug text-slate-100 transition hover:text-sky-300 focus-visible:outline-none focus-visible:underline"
                              >
                                {record.name}
                              </button>
                            </div>
                            <p className="mt-1 line-clamp-2 break-words text-xs leading-relaxed text-slate-400">
                              {record.description || 'Tidak ada deskripsi tambahan.'}
                            </p>
                            {hasLongDescription && (
                              <button
                                type="button"
                                onClick={() => setDetailRecord(record)}
                                className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-sky-300/90 hover:text-sky-200"
                              >
                                Selengkapnya →
                              </button>
                            )}
                          </td>

                          {/* Cluster */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <span className={`inline-flex rounded-full border px-2.5 py-1 font-medium ${clusterBadge(record.cluster_display)}`}>
                              {record.cluster_display}
                            </span>
                          </td>

                          {/* Document Launch Button */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <button
                              type="button"
                              onClick={() => openDocument(record)}
                              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition focus-visible:outline-none focus-visible:ring-2 ${
                                record.high_security_encryption
                                  ? 'border-amber-500/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 focus-visible:ring-amber-400'
                                  : 'border-sky-500/30 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 focus-visible:ring-sky-400'
                              }`}
                            >
                              {record.high_security_encryption ? (
                                <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                                  <rect x="4" y="11" width="16" height="9" rx="2" />
                                  <path strokeLinecap="round" d="M8 11V7a4 4 0 0 1 8 0v4" />
                                </svg>
                              ) : (
                                <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.9}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5h5v5M10 14L19 5M19 13v6H5V5h6" />
                                </svg>
                              )}
                              <span>Buka</span>
                            </button>
                          </td>

                          {/* Security / Password */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            {record.high_security_encryption ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-300">
                                <svg aria-hidden="true" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3l7 3v5c0 4.5-3 7.7-7 9-4-1.3-7-4.5-7-9V6l7-3z" />
                                </svg>
                                Enkripsi Tinggi
                              </span>
                            ) : record.has_document_password ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1 font-medium text-indigo-300">
                                <svg aria-hidden="true" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <circle cx="8" cy="15" r="3" />
                                  <path strokeLinecap="round" d="M10.5 12.5L19 4m-3 3l2 2" />
                                </svg>
                                Password
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full border border-slate-700/80 bg-slate-800/60 px-2.5 py-1 font-medium text-slate-400">
                                Tanpa password
                              </span>
                            )}
                          </td>

                          {/* Last Updates */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top text-slate-300">
                            <div className="flex items-center gap-2">
                              <div>
                                <div className="font-medium">{formatDate(record.last_updated)}</div>
                                {relativeAge && (
                                  <div className="text-[11px] text-slate-400">{relativeAge}</div>
                                )}
                              </div>
                              {canManageDocuments && record.status === 'Active' && (
                                <button
                                  type="button"
                                  title="Perbarui Last Updates menjadi hari ini"
                                  aria-label={`Perbarui Last Updates ${record.name} ${record.version_label}`}
                                  onClick={() => requestMutation('refresh', record)}
                                  disabled={isSaving}
                                  className="inline-flex size-7 items-center justify-center rounded-lg border border-sky-500/25 bg-sky-500/10 text-sky-300 transition hover:bg-sky-500/20 focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M20 11a8 8 0 10-2.34 5.66M20 4v7h-7" />
                                  </svg>
                                </button>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="whitespace-nowrap px-4 py-3.5 align-top">
                            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium ${
                              record.status === 'Active'
                                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                                : 'border-slate-600/70 bg-slate-800/60 text-slate-300'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${record.status === 'Active' ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                              {record.status === 'Active' ? 'Aktif' : 'Arsip'}
                            </span>
                          </td>

                          {/* Actions */}
                          {canManageDocuments && (
                            <td className="whitespace-nowrap px-4 py-3.5 text-right align-top">
                              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-800/90 bg-slate-950/50 p-0.5">
                                {record.status === 'Active' && (
                                  <button
                                    type="button"
                                    title="Edit versi"
                                    aria-label={`Edit ${record.name} ${record.version_label}`}
                                    onClick={() => requestMutation('edit', record)}
                                    className="rounded-lg p-1.5 text-sky-300 transition hover:bg-sky-500/15 focus:outline-none focus:ring-2 focus:ring-sky-400"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M16.862 4.487l2.651 2.651M4 20l4.5-1 11-11a1.875 1.875 0 00-2.65-2.65l-11 11L4 20z" />
                                    </svg>
                                  </button>
                                )}
                                {record.status === 'Active' && record.base_document_id === null && (
                                  <button
                                    type="button"
                                    title="Arsipkan seluruh dokumen"
                                    aria-label={`Arsipkan ${record.name}`}
                                    onClick={() => requestMutation('archive', record)}
                                    className="rounded-lg p-1.5 text-amber-300 transition hover:bg-amber-500/15 focus:outline-none focus:ring-2 focus:ring-amber-400"
                                  >
                                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M3 7h18M5 7v13h14V7M9 11h6M4 3h16v4H4z" />
                                    </svg>
                                  </button>
                                )}
                                {record.status === 'Archived' && record.base_document_id === null && (
                                  <>
                                    <button
                                      type="button"
                                      title="Pulihkan seluruh dokumen"
                                      aria-label={`Pulihkan ${record.name}`}
                                      onClick={() => requestMutation('restore', record)}
                                      className="rounded-lg p-1.5 text-emerald-300 transition hover:bg-emerald-500/15 focus:outline-none focus:ring-2 focus:ring-emerald-400"
                                    >
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 4v6h6M5.5 15a7 7 0 109.5-9l-5 4" />
                                      </svg>
                                    </button>
                                    <button
                                      type="button"
                                      title="Hapus dokumen permanen"
                                      aria-label={`Hapus permanen ${record.name}`}
                                      onClick={() => requestMutation('permanent', record)}
                                      className="rounded-lg p-1.5 text-rose-300 transition hover:bg-rose-500/15 focus:outline-none focus:ring-2 focus:ring-rose-400"
                                    >
                                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                                      </svg>
                                    </button>
                                  </>
                                )}
                                <button
                                  type="button"
                                  title="Hapus versi"
                                  aria-label={`Hapus ${record.name} ${record.version_label}`}
                                  onClick={() => requestMutation('delete-version', record)}
                                  className="rounded-lg p-1.5 text-rose-300 transition hover:bg-rose-500/15 focus:outline-none focus:ring-2 focus:ring-rose-400"
                                >
                                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3" />
                                  </svg>
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
                );
                return isMobile ? (
                  <MobileMpkCardList
                    records={records}
                    canManageDocuments={canManageDocuments}
                    isSaving={isSaving}
                    formatDate={formatDate}
                    formatRelativeAge={formatRelativeAge}
                    getClusterBadge={clusterBadge}
                    onOpenDetail={setDetailRecord}
                    onOpenDocument={openDocument}
                    onAction={requestMutation}
                    tableContent={tableEl}
                  />
                ) : (
                  tableEl
                );
              })()}

              {/* Pagination Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-5 py-4 text-xs text-slate-400">
                <span>
                  Menampilkan {total === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} dari {total} versi
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1}
                    className="btn-secondary py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Sebelumnya
                  </button>
                  <span className="px-2 font-medium text-slate-300">
                    Halaman {page} / {pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                    disabled={page >= pageCount}
                    className="btn-secondary py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Berikutnya
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Read-Only Document Detail Modal */}
      {detailRecord && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDetailRecord(null);
          }}
        >
          <section
            className="mpk-modal max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl ring-1 ring-inset ring-white/10 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-detail-title"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-md border border-sky-500/35 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300">
                  {detailRecord.version_label}
                </span>
                <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${clusterBadge(detailRecord.cluster_display)}`}>
                  {detailRecord.cluster_display}
                </span>
                <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                  detailRecord.status === 'Active'
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-600/70 bg-slate-800/60 text-slate-300'
                }`}>
                  {detailRecord.status === 'Active' ? 'Aktif' : 'Arsip'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDetailRecord(null)}
                aria-label="Tutup detail dokumen"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              >
                ×
              </button>
            </div>

            <h2 id="mpk-detail-title" className="mt-3 text-lg font-bold leading-snug text-slate-100">
              {detailRecord.name}
            </h2>

            <div className="mpk-subpanel mt-4 max-h-60 overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm leading-relaxed text-slate-300">
              <p className="whitespace-pre-line break-words">
                {detailRecord.description || 'Tidak ada deskripsi tambahan untuk dokumen ini.'}
              </p>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="mpk-subpanel rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                <span className="block text-slate-400">Last Updates</span>
                <span className="mt-0.5 block font-semibold text-slate-200">
                  {formatDate(detailRecord.last_updated)}
                </span>
              </div>
              <div className="mpk-subpanel rounded-xl border border-slate-800 bg-slate-950/50 p-3">
                <span className="block text-slate-400">Perlindungan Tautan</span>
                <span className="mt-0.5 block font-semibold text-slate-200">
                  {detailRecord.high_security_encryption
                    ? 'Enkripsi Tinggi (Password)'
                    : detailRecord.has_document_password
                      ? 'Password Dokumen'
                      : 'Tanpa Password'}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4">
              <button type="button" onClick={() => setDetailRecord(null)} className="btn-secondary">
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = detailRecord;
                  setDetailRecord(null);
                  openDocument(target);
                }}
                className="btn-primary"
              >
                Buka Dokumen
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Add / Version / Edit Form Modal */}
      {formMode && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) resetForm();
          }}
        >
          <section
            className="mpk-modal max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-700/80 bg-slate-900 p-5 shadow-2xl ring-1 ring-inset ring-white/10 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-form-title"
          >
            {formMode === 'choice' ? (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 id="mpk-form-title" className="text-lg font-bold">Tambah Dokumen MPK</h2>
                    <p className="mt-1 text-sm text-slate-400">Pilih jenis penambahan dokumen ke pustaka.</p>
                  </div>
                  <button
                    type="button"
                    onClick={resetForm}
                    aria-label="Tutup dialog"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  >
                    ×
                  </button>
                </div>

                <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setFormMode('new')}
                    className="group rounded-2xl border border-sky-500/35 bg-sky-500/10 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-sky-500/15"
                  >
                    <span className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/20 text-sky-300">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
                      </svg>
                    </span>
                    <span className="block font-semibold text-sky-200">Dokumen Baru</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                      Buat entri dokumen baru sebagai versi awal (<span className="font-mono text-sky-300">v1</span>).
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void openVersionMode()}
                    className="group rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4 text-left transition hover:-translate-y-0.5 hover:border-violet-400/70 hover:bg-violet-500/15"
                  >
                    <span className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 text-violet-300">
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h10l-3-3m3 13H7l3 3" />
                      </svg>
                    </span>
                    <span className="block font-semibold text-violet-200">Version Control</span>
                    <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                      Pilih dokumen aktif yang sudah ada dan tambahkan pembaruan versi berikutnya.
                    </span>
                  </button>
                </div>

                <div className="mt-5 flex justify-end border-t border-slate-800 pt-4">
                  <button type="button" onClick={resetForm} className="btn-secondary">Batal</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 id="mpk-form-title" className="text-lg font-bold">
                      {formMode === 'new'
                        ? 'Dokumen Baru · v1'
                        : formMode === 'version'
                          ? 'Version Control'
                          : `Edit ${editingRecord?.name ?? 'Dokumen'} · ${editingRecord?.version_label ?? ''}`}
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {formMode === 'new'
                        ? 'Lengkapi metadata dokumen dan tautan OneDrive.'
                        : formMode === 'version'
                          ? 'Tautkan versi baru ke dokumen induk yang sudah terdaftar.'
                          : 'Perbarui detail informasi atau tautan untuk versi ini.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={resetForm}
                    disabled={isSaving}
                    aria-label="Tutup form"
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200 disabled:opacity-50"
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={(event) => void submitDocumentForm(event)} className="mt-5 grid gap-4 md:grid-cols-2">
                  {formMode === 'version' ? (
                    <>
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                        Dokumen Sumber
                        <select
                          required
                          value={versionSourceId}
                          onChange={(event) => {
                            setVersionSourceId(event.target.value ? Number(event.target.value) : '');
                            setVersionPassword('');
                          }}
                          className="input mt-1.5 normal-case"
                        >
                          {sourceOptions.length === 0 && <option value="">Tidak ada dokumen aktif</option>}
                          {sourceOptions.map((record) => (
                            <option key={record.id} value={record.id}>
                              {record.name} — {record.version_label} — {record.cluster_display}
                              {record.high_security_encryption ? ' — Enkripsi Tinggi' : ''}
                            </option>
                          ))}
                        </select>
                      </label>
                      {sourceOptions.find((record) => record.id === versionSourceId)?.high_security_encryption && (
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                          Password Dokumen Sumber
                          <div className="relative mt-1.5">
                            <input
                              type={showVersionPassword ? 'text' : 'password'}
                              required
                              autoComplete="current-password"
                              value={versionPassword}
                              onChange={(event) => setVersionPassword(event.target.value)}
                              className="input pr-10 normal-case"
                              placeholder="Masukkan password dokumen sumber"
                            />
                            <PasswordToggleButton
                              visible={showVersionPassword}
                              onToggle={() => setShowVersionPassword((prev) => !prev)}
                            />
                          </div>
                        </label>
                      )}
                    </>
                  ) : (
                    <>
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                        Nama Dokumen
                        <input
                          required
                          maxLength={255}
                          value={fields.name}
                          onChange={(event) => setFields({ ...fields, name: event.target.value })}
                          className="input mt-1.5 normal-case"
                          placeholder="Contoh: Bahan Rapat MPK Periode IV 2026"
                        />
                      </label>
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 md:col-span-2">
                        Deskripsi
                        <textarea
                          rows={3}
                          maxLength={5000}
                          value={fields.description}
                          onChange={(event) => setFields({ ...fields, description: event.target.value })}
                          className="input mt-1.5 resize-y normal-case"
                          placeholder="Ringkasan isi atau catatan penggunaan dokumen..."
                        />
                      </label>
                      <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Cluster
                        <select
                          required
                          value={fields.cluster}
                          onChange={(event) => setFields({
                            ...fields,
                            cluster: event.target.value as MpkCluster,
                            custom_cluster: event.target.value === 'Other' ? fields.custom_cluster : '',
                          })}
                          className="input mt-1.5 normal-case"
                        >
                          {MPK_FIXED_CLUSTERS.map((cluster) => (
                            <option key={cluster} value={cluster}>{cluster}</option>
                          ))}
                        </select>
                      </label>
                      {fields.cluster === 'Other' && (
                        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                          Nama Cluster Lain
                          <input
                            required
                            maxLength={255}
                            value={fields.custom_cluster}
                            onChange={(event) => setFields({ ...fields, custom_cluster: event.target.value })}
                            className="input mt-1.5 normal-case"
                            placeholder="Masukkan nama cluster..."
                          />
                        </label>
                      )}
                    </>
                  )}

                  <label className={`text-xs font-semibold uppercase tracking-wider text-slate-400 ${formMode === 'version' ? 'md:col-span-2' : ''}`}>
                    Link Dokumen
                    <input
                      required={
                        formMode === 'new'
                        || formMode === 'version'
                        || !(formMode === 'edit' && fields.high_security_encryption)
                      }
                      maxLength={4096}
                      value={fields.document_url}
                      onChange={(event) => setFields({ ...fields, document_url: event.target.value })}
                      className="input mt-1.5 normal-case"
                      placeholder={
                        formMode === 'edit' && fields.high_security_encryption
                          ? 'Kosongkan untuk mempertahankan tautan saat ini'
                          : 'https://... atau tautan pendek'
                      }
                    />
                  </label>
                  {formMode !== 'version' && (
                    <>
                      <label className="mpk-subpanel flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-950/50 px-3.5 py-3 text-xs font-semibold uppercase tracking-wider text-slate-300 md:col-span-2">
                        <span>
                          High Security Encryption
                          <span className="mt-0.5 block text-[11px] font-normal normal-case text-slate-400">
                            Enkripsi tautan dan lindungi pembukaannya dengan password.
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          checked={fields.high_security_encryption}
                          onChange={(event) => setFields({
                            ...fields,
                            high_security_encryption: event.target.checked,
                            document_password: '',
                            document_password_confirm: '',
                          })}
                          className="size-5 accent-amber-400"
                          aria-label="Aktifkan High Security Encryption"
                        />
                      </label>
                      {fields.high_security_encryption && (
                        <>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Password Dokumen
                            <div className="relative mt-1.5">
                              <input
                                type={showDocPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                required={
                                  formMode === 'new'
                                  || (formMode === 'edit' && !editingRecord?.high_security_encryption)
                                }
                                maxLength={4096}
                                value={fields.document_password}
                                onChange={(event) => setFields({ ...fields, document_password: event.target.value })}
                                className="input pr-10 normal-case"
                                placeholder={
                                  formMode === 'edit' && editingRecord?.high_security_encryption
                                    ? 'Kosongkan untuk mempertahankan password'
                                    : 'Masukkan password'
                                }
                              />
                              <PasswordToggleButton
                                visible={showDocPassword}
                                onToggle={() => setShowDocPassword((prev) => !prev)}
                              />
                            </div>
                          </label>
                          <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            Konfirmasi Password
                            <div className="relative mt-1.5">
                              <input
                                type={showDocPassword ? 'text' : 'password'}
                                autoComplete="new-password"
                                required={
                                  formMode === 'new'
                                  || (formMode === 'edit' && !editingRecord?.high_security_encryption)
                                }
                                maxLength={4096}
                                value={fields.document_password_confirm}
                                onChange={(event) => setFields({
                                  ...fields,
                                  document_password_confirm: event.target.value,
                                })}
                                className="input pr-10 normal-case"
                                placeholder={
                                  formMode === 'edit' && editingRecord?.high_security_encryption
                                    ? 'Kosongkan untuk mempertahankan password'
                                    : 'Ulangi password'
                                }
                              />
                              <PasswordToggleButton
                                visible={showDocPassword}
                                onToggle={() => setShowDocPassword((prev) => !prev)}
                              />
                            </div>
                          </label>
                          <div
                            role="note"
                            className="md:col-span-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs leading-relaxed text-amber-200"
                          >
                            <strong className="font-semibold">Peringatan:</strong> Password disimpan sebagai hash Argon2 dan tautan disimpan terenkripsi. Password tidak dapat ditampilkan kembali atau dipulihkan. Jika lupa password, Admin harus menghapus record dan membuat ulang dokumen.
                          </div>
                        </>
                      )}
                    </>
                  )}
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Last Updates
                    <input
                      required
                      type="date"
                      max={todayForDateInput()}
                      value={fields.last_updated}
                      onChange={(event) => setFields({ ...fields, last_updated: event.target.value })}
                      className="input mt-1.5 normal-case"
                    />
                  </label>

                  <div className="mt-2 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-800 pt-4 md:col-span-2">
                    <button type="button" onClick={resetForm} disabled={isSaving} className="btn-secondary">
                      Batal
                    </button>
                    <button type="submit" disabled={isSaving || (formMode === 'version' && sourceOptions.length === 0)} className="btn-primary">
                      {isSaving
                        ? 'Memproses…'
                        : formMode === 'new'
                          ? 'Tambah Dokumen'
                          : formMode === 'version'
                            ? 'Tambah Versi'
                            : 'Simpan Perubahan'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      )}

      {/* Secure Open Password Modal */}
      {secureOpenRecord && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setSecureOpenRecord(null);
              setSecureOpenPassword('');
              setSecureOpenError(null);
              setShowSecureOpenPassword(false);
            }
          }}
        >
          <section
            className="mpk-modal w-full max-w-md rounded-3xl border border-amber-500/35 bg-slate-900 p-6 shadow-2xl ring-1 ring-inset ring-white/10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-secure-open-title"
          >
            <h2 id="mpk-secure-open-title" className="text-lg font-bold">Buka Dokumen Terenkripsi</h2>
            <p className="mt-2 text-sm text-slate-400">
              Masukkan password untuk membuka{' '}
              <span className="font-semibold text-slate-200">{secureOpenRecord.name}</span>.
            </p>
            {secureOpenError && (
              <div role="alert" className="mt-3 rounded-xl border border-rose-700/60 bg-rose-900/30 px-3.5 py-2.5 text-sm text-rose-200">
                {secureOpenError}
              </div>
            )}
            <form onSubmit={(event) => void submitSecureOpen(event)} className="mt-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password Dokumen
                <div className="relative mt-1.5">
                  <input
                    type={showSecureOpenPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={secureOpenPassword}
                    onChange={(event) => setSecureOpenPassword(event.target.value)}
                    className="input pr-10 normal-case"
                    autoFocus
                  />
                  <PasswordToggleButton
                    visible={showSecureOpenPassword}
                    onToggle={() => setShowSecureOpenPassword((prev) => !prev)}
                  />
                </div>
              </label>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setSecureOpenRecord(null);
                    setSecureOpenPassword('');
                    setSecureOpenError(null);
                    setShowSecureOpenPassword(false);
                  }}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" disabled={isSaving} className="btn-primary">
                  {isSaving ? 'Memverifikasi…' : 'Buka Dokumen'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Secure Mutation Verification Modal */}
      {secureMutation && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) {
              setSecureMutation(null);
              setSecureMutationPassword('');
              setSecureMutationError(null);
              setShowSecureMutationPassword(false);
            }
          }}
        >
          <section
            className="mpk-modal w-full max-w-md rounded-3xl border border-amber-500/35 bg-slate-900 p-6 shadow-2xl ring-1 ring-inset ring-white/10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-secure-mutation-title"
          >
            <h2 id="mpk-secure-mutation-title" className="text-lg font-bold">
              {secureMutation.kind === 'edit'
                ? 'Verifikasi Edit Dokumen'
                : secureMutation.kind === 'refresh'
                  ? 'Verifikasi Perbarui Last Updates'
                  : secureMutation.kind === 'delete-version'
                    ? 'Verifikasi Hapus Versi'
                    : secureMutation.kind === 'archive'
                      ? 'Verifikasi Arsipkan Dokumen'
                      : secureMutation.kind === 'restore'
                        ? 'Verifikasi Pulihkan Dokumen'
                        : 'Verifikasi Hapus Permanen'}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              Masukkan password saat ini untuk melanjutkan aksi pada{' '}
              <span className="font-semibold text-slate-200">{secureMutation.record.name}</span>{' '}
              <span className="font-mono text-sky-300">{secureMutation.record.version_label}</span>.
            </p>
            {secureMutationError && (
              <div role="alert" className="mt-3 rounded-xl border border-rose-700/60 bg-rose-900/30 px-3.5 py-2.5 text-sm text-rose-200">
                {secureMutationError}
              </div>
            )}
            <form onSubmit={(event) => void executeSecureMutation(event)} className="mt-4">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Password Dokumen
                <div className="relative mt-1.5">
                  <input
                    type={showSecureMutationPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={secureMutationPassword}
                    onChange={(event) => setSecureMutationPassword(event.target.value)}
                    className="input pr-10 normal-case"
                    autoFocus
                  />
                  <PasswordToggleButton
                    visible={showSecureMutationPassword}
                    onToggle={() => setShowSecureMutationPassword((prev) => !prev)}
                  />
                </div>
              </label>
              <div className="mt-5 flex justify-end gap-2.5">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => {
                    setSecureMutation(null);
                    setSecureMutationPassword('');
                    setSecureMutationError(null);
                    setShowSecureMutationPassword(false);
                  }}
                  className="btn-secondary"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className={secureMutation.kind === 'restore' || secureMutation.kind === 'edit' || secureMutation.kind === 'refresh'
                    ? 'btn-primary'
                    : 'btn-danger'}
                >
                  {isSaving ? 'Memverifikasi…' : 'Konfirmasi'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* Standard Confirmation Modal */}
      {pendingAction && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !isSaving) setPendingAction(null);
          }}
        >
          <section
            className="mpk-modal w-full max-w-md rounded-3xl border border-slate-700/80 bg-slate-900 p-6 shadow-2xl ring-1 ring-inset ring-white/10"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mpk-confirm-title"
          >
            <h2 id="mpk-confirm-title" className="text-lg font-bold">{pendingTitle}</h2>
            <p className="mpk-subpanel mt-3 rounded-2xl border border-slate-800 bg-slate-950/50 p-3.5 text-sm text-slate-300">
              <span className="font-semibold text-slate-100">{pendingAction.record.name}</span>
              <span className="mt-1 block text-xs text-slate-400">
                {pendingAction.record.version_label} · {pendingAction.record.cluster_display}
              </span>
            </p>
            <form onSubmit={(event) => void runPendingAction(event)} className="mt-5 flex justify-end gap-2.5">
              <button type="button" onClick={() => setPendingAction(null)} disabled={isSaving} className="btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className={pendingAction.kind === 'restore' ? 'btn-primary' : 'btn-danger'}
              >
                {isSaving ? 'Memproses…' : 'Konfirmasi'}
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}