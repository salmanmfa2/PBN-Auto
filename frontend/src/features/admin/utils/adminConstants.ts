import type { AuthLevel, AssignableAuthLevel, MenuAccessKey } from '../../../types';

export type UserForm = {
  user: string;
  name: string;
  auth_level: AssignableAuthLevel;
  password: string;
  is_active: boolean;
};

export type AdminTab = 'accounts' | 'feedback' | 'database' | 'template-studio' | 'auth-menu';
export type UserStatusFilter = 'all' | 'active' | 'inactive';
export type UserRoleFilter = 'all' | AuthLevel;

export const emptyUserForm: UserForm = {
  user: '',
  name: '',
  auth_level: 1,
  password: '',
  is_active: true,
};

export const menuAccessLabels: Record<MenuAccessKey, string> = {
  analytics: 'PBN Analytics',
  'insights-beta': 'Insight Hub',
  'analisis-kinerja': 'Analisis Kinerja DJPb',
  'analisis-mutasi': 'Analisis Mutasi/Promosi',
  'penyusunan-kandidat': 'Penyusunan Kandidat',
  'fragment-petikan': 'Fragment Petikan',
  'plt-plh': 'Manajemen Plt./Plh.',
  'nd-undangan': 'Generate ND Undangan Pelantikan',
  'progress-bahan': 'Bahan Pendukung MPK',
  'simulasi-mutasi': 'Simulasi Mutasi',
  'summary-pdf-groq': 'Summary PDF by Groq',
  admin: 'Admin',
};

export const accessLevels = [
  { value: 0, label: '0 · Guest' },
  { value: 1, label: '1 · User' },
  { value: 2, label: '2 · Special User' },
  { value: 3, label: '3 · Super Admin' },
];
