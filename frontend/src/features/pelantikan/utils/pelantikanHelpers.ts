import type {
  PelantikanAgendaDetail,
  PelantikanAgendaFields,
  PelantikanAgendaPerson,
} from '../../../types';
import type { ChoiceState } from '../types';

export const EMPTY_AGENDA_FIELDS: PelantikanAgendaFields = {
  tanggal_pelantikan: '',
  nd_undangan_pelantikan: '',
  tanggal_nd_undangan_pelantikan: '',
  jam_pelantikan: '09:00',
  dresscode: '',
  level_jabatan: '',
};

export function agendaFields(agenda: PelantikanAgendaDetail): PelantikanAgendaFields {
  return {
    tanggal_pelantikan: agenda.tanggal_pelantikan.slice(0, 10),
    nd_undangan_pelantikan: agenda.nd_undangan_pelantikan,
    tanggal_nd_undangan_pelantikan: agenda.tanggal_nd_undangan_pelantikan.slice(0, 10),
    jam_pelantikan: agenda.jam_pelantikan,
    dresscode: agenda.dresscode,
    level_jabatan: agenda.level_jabatan,
  };
}

export function isPendamping(person: Pick<PelantikanAgendaPerson, 'source_no'>): boolean {
  return person.source_no?.toLowerCase().includes('pendamping') ?? false;
}

export function isSelectablePerson(
  person: Pick<PelantikanAgendaPerson, 'lookup_status' | 'unit_eselon_ii' | 'source_no'>,
): boolean {
  return ['matched', 'duplicate'].includes(person.lookup_status)
    && Boolean(person.unit_eselon_ii.trim())
    && !isPendamping(person);
}

export function choicesFromAgenda(
  agenda: Pick<PelantikanAgendaDetail, 'people'>,
): ChoiceState {
  return Object.fromEntries(agenda.people.map((person) => [
    person.id,
    {
      selected: !isPendamping(person) && person.selected,
      modality: isPendamping(person) ? null : person.modality,
    },
  ]));
}

export function hasSelectedPendamping(
  agenda: Pick<PelantikanAgendaDetail, 'people'>,
): boolean {
  return agenda.people.some((person) => isPendamping(person) && person.selected);
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(`${value.slice(0, 10)}T00:00:00+07:00`));
}

export function daysUntilPelantikan(value: string, now: Date = new Date()): number {
  let todayYear = 0;
  let todayMonth = 0;
  let todayDay = 0;
  const todayParts = new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
  }).formatToParts(now);

  for (const part of todayParts) {
    if (part.type === 'year') todayYear = Number(part.value);
    if (part.type === 'month') todayMonth = Number(part.value);
    if (part.type === 'day') todayDay = Number(part.value);
  }

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  const targetDate = Date.UTC(year, month - 1, day);
  const jakartaToday = Date.UTC(todayYear, todayMonth - 1, todayDay);
  return Math.round((targetDate - jakartaToday) / 86_400_000);
}

export function lookupLabel(status: string): string {
  switch (status) {
    case 'matched': return 'Cocok';
    case 'not_found': return 'Tidak ditemukan';
    case 'duplicate': return 'NIP duplikat';
    default: return 'NIP kosong';
  }
}

export function lookupClass(status: string): string {
  return status === 'matched'
    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
    : 'border-amber-500/30 bg-amber-500/10 text-amber-300';
}

export function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
