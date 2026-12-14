import type { ThemeName } from '../../types';

export type AuthMode = 'guest' | 'user' | null;

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/insights', title: 'Insight Hub' },
  { prefix: '/analisis-kinerja', title: 'Analisis Kinerja' },
  { prefix: '/manajemen-plt-plh', title: 'Manajemen Plt./Plh.' },
  { prefix: '/bahan-pendukung-mpk', title: 'Bahan Pendukung MPK' },
  { prefix: '/summary-pdf-groq', title: 'Summary PDF' },
  { prefix: '/undangan-pelantikan', title: 'Undangan Pelantikan' },
  { prefix: '/penyusunan-kandidat', title: 'Penyusunan Kandidat' },
  { prefix: '/fragment-petikan', title: 'Fragment Petikan' },
  { prefix: '/admin', title: 'Admin Console' },
  { prefix: '/pbn-analytics', title: 'PBN Analytics' },
  { prefix: '/analisis-mutasi', title: 'Analisis Mutasi' },
  { prefix: '/login', title: 'Masuk' },
  { prefix: '/', title: 'MPK Workspace' },
];

export function getMobileRouteTitle(pathname: string): string {
  if (pathname === '/') return 'MPK Workspace';
  const match = ROUTE_TITLES.find(
    (entry) => entry.prefix !== '/' && pathname.startsWith(entry.prefix),
  );
  return match?.title ?? 'MPK Workspace';
}

export const MOBILE_THEME_OPTIONS: Array<{
  value: ThemeName;
  label: string;
  desc: string;
  swatchClass: string;
}> = [
  {
    value: 'default',
    label: 'Default',
    desc: 'Slate Navy',
    swatchClass: 'bg-slate-800 border-sky-400/60',
  },
  {
    value: 'dark',
    label: 'Dark',
    desc: 'Midnight',
    swatchClass: 'bg-slate-950 border-slate-600',
  },
  {
    value: 'light',
    label: 'Light',
    desc: 'Daylight',
    swatchClass: 'bg-slate-100 border-slate-400',
  },
];

export function formatMobileSessionCompact(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}j`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
