import type {
  MpkCluster,
  MpkDocumentFields,
  MpkDocumentRecord,
  MpkDocumentStatusFilter,
} from '../../../types';

export const MPK_FIXED_CLUSTERS: MpkCluster[] = [
  'Mutasi',
  'Kinerja',
  'Grading',
  'Research',
  'IT',
  'Other',
];

export const emptyFields: MpkDocumentFields = {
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

export const STATUS_TABS: Array<{
  value: MpkDocumentStatusFilter;
  label: string;
}> = [
  { value: 'active', label: 'Aktif' },
  { value: 'archived', label: 'Arsip' },
  { value: 'all', label: 'Semua' },
];

export type FormMode = 'choice' | 'new' | 'version' | 'edit';

export type PendingActionKind = 'delete-version' | 'archive' | 'restore' | 'permanent';

export type PendingAction =
  | {
      kind: PendingActionKind;
      record: MpkDocumentRecord;
    }
  | null;

export type SecureMutationKind =
  | 'edit'
  | 'delete-version'
  | 'archive'
  | 'restore'
  | 'permanent'
  | 'refresh';

export interface SecureMutationState {
  kind: SecureMutationKind;
  record: MpkDocumentRecord;
}

const PENDING_ACTION_TITLES: Record<PendingActionKind, string> = {
  'delete-version': 'Hapus versi dokumen?',
  archive: 'Arsipkan dokumen?',
  restore: 'Pulihkan dokumen?',
  permanent: 'Hapus dokumen permanen?',
};

const SECURE_MUTATION_TITLES: Record<SecureMutationKind, string> = {
  edit: 'Verifikasi Edit Dokumen',
  refresh: 'Verifikasi Perbarui Last Updates',
  'delete-version': 'Verifikasi Hapus Versi',
  archive: 'Verifikasi Arsipkan Dokumen',
  restore: 'Verifikasi Pulihkan Dokumen',
  permanent: 'Verifikasi Hapus Permanen',
};

export function getPendingActionTitle(kind?: PendingActionKind): string {
  return kind ? PENDING_ACTION_TITLES[kind] : PENDING_ACTION_TITLES.permanent;
}

export function getSecureMutationTitle(kind: SecureMutationKind): string {
  return SECURE_MUTATION_TITLES[kind];
}

export function todayForDateInput(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

export function formatDate(value: string): string {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00+07:00`));
}

export function formatRelativeAge(value: string): string | null {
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

export function normalizeExternalUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '#';
  if (/^https?:\/\//i.test(trimmed) || /^\/\//.test(trimmed)) return trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return `https://${trimmed}`;
}

const CLUSTER_BADGE_MAP: Record<string, string> = {
  Mutasi: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
  Kinerja: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
  Grading: 'border-violet-500/35 bg-violet-500/10 text-violet-300',
  Research: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  IT: 'border-cyan-500/35 bg-cyan-500/10 text-cyan-300',
};

export function clusterBadge(clusterDisplay: string): string {
  return (
    CLUSTER_BADGE_MAP[clusterDisplay]
    ?? 'border-slate-600/70 bg-slate-800/60 text-slate-300'
  );
}
