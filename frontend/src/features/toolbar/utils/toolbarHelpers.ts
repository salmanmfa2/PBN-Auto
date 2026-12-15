import type { ThemeName } from '../../../types';

export type ToolbarDialog = 'patch' | 'unfixed' | 'api' | 'game' | null;
export type ApiTestState = 'idle' | 'checking' | 'online' | 'offline';

export const wibDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'medium',
  timeZone: 'Asia/Jakarta',
});

const AUTHORITY_LABELS: Record<number, string> = {
  5: 'Visitor · Level 5',
  4: 'God User · Level 4',
  3: 'Super Admin · Level 3',
  2: 'Special User · Level 2',
};

const AVATAR_ACCENTS: Record<number, string> = {
  5: 'border-teal-400/50 bg-teal-500/15 text-teal-300',
  4: 'border-amber-400/50 bg-amber-500/15 text-amber-300',
  3: 'border-sky-400/50 bg-sky-500/15 text-sky-300',
  2: 'border-indigo-400/50 bg-indigo-500/15 text-indigo-300',
};

export function getAuthorityLabel(authLevel: number): string {
  return AUTHORITY_LABELS[authLevel] ?? 'User · Level 1';
}

export function getInitials(name?: string): string {
  if (!name?.trim()) return 'G';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function getAvatarAccent(authLevel?: number): string {
  return (authLevel !== undefined ? AVATAR_ACCENTS[authLevel] : undefined)
    ?? 'border-slate-600/70 bg-slate-700/60 text-slate-200';
}

export function applyDocumentTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#f8fafc' : '#0f172a');
}

export function formatSessionRemaining(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(remainingSeconds).padStart(2, '0'),
  ].join(':');
}
