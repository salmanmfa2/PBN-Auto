import type { PltPlhMonitoringRecord, PltPlhRecordFields } from '../../../types';

export type PendingAction = {
  kind: 'delete' | 'active';
  record: PltPlhMonitoringRecord;
  nextActive?: boolean;
} | null;

export type StatusFilter = 'ALL' | PltPlhMonitoringRecord['status'];

export interface PltPlhFilterTab {
  key: StatusFilter;
  label: string;
  count: number;
}

export const emptyFields: PltPlhRecordFields = {
  jabatan_kosong: '',
  pejabat_pengganti: '',
  pejabat_pengganti_nip: null,
  jabatan_definitif_pengganti: '',
  nomor_surat: '',
  tmt: '',
};

/** Returns today's date in YYYY-MM-DD format for date input max attributes. */
export function todayForDateInput(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

/** Formats an ISO date string into Indonesian locale display using Asia/Jakarta timezone. */
export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00+07:00`));
}

/** Maps a Plt./Plh. status string to its Tailwind badge and indicator dot classes. */
export function statusBadgeMeta(status: PltPlhMonitoringRecord['status']): {
  badge: string;
  dot: string;
} {
  switch (status) {
    case 'Inaktif':
      return {
        badge: 'border-slate-600/70 bg-slate-700/50 text-slate-300',
        dot: 'bg-slate-400',
      };
    case 'Aktif':
      return {
        badge: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
        dot: 'bg-emerald-400',
      };
    case 'Mendekati 6 Bulan':
      return {
        badge: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
        dot: 'bg-amber-400 animate-pulse',
      };
    case 'Lebih dari 6 Bulan':
      return {
        badge: 'border-rose-500/35 bg-rose-500/10 text-rose-300',
        dot: 'bg-rose-400 animate-pulse',
      };
  }
}
