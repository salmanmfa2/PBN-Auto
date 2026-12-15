import type { MutationCategory } from '../../../types';

export type WorkflowStep = 1 | 2 | 3;
export type MutationWorkspaceTab = 'data-load' | 'overview' | 'employees' | 'talent-finder';
export type MutationWorkspaceStatus = 'Aktif' | 'Inaktif';

export const MUTATION_WORKSPACE_TABS: { id: MutationWorkspaceTab; label: string }[] = [
  { id: 'data-load', label: 'Data Load' },
  { id: 'overview', label: 'Overview' },
  { id: 'employees', label: 'Daftar Pegawai' },
  { id: 'talent-finder', label: 'Talent Finder' },
];

export const MANUAL_CATEGORY_COLUMN = '__mutation_manual_category';

export const MUTATION_CATEGORY_OPTIONS: MutationCategory[] = [
  'Mutasi',
  'Perpindahan dari Fungsional',
  'Promosi',
  'Demosi',
];

export const UNIDENTIFIED_CATEGORY = 'Pilih/Unidentified';

/** Returns today's date formatted as YYYY-MM-DD for HTML date inputs. */
export function getTodayDateInput(): string {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${today.getFullYear()}-${month}-${day}`;
}

/** Formats an optional ISO date string into Indonesian locale date display. */
export function formatWorkspaceDate(value: string | null): string {
  if (!value) return '—';
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('id-ID');
}
