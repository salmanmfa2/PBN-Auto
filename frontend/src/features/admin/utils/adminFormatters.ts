import type { AuthLevel } from '../../../types';

export function authLevelLabel(level: AuthLevel): string {
  if (level === 5) return 'Visitor';
  if (level === 4) return 'God User';
  if (level === 3) return 'Super Admin';
  if (level === 2) return 'Special User';
  return 'User';
}

export function accessLevelName(level: number): string {
  if (level === 0) return 'Guest';
  if (level === 1) return 'User';
  if (level === 2) return 'Special User';
  if (level === 3) return 'Super Admin';
  return 'God User';
}

export function getInitials(name: string, username: string): string {
  const source = (name || username || '?').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatFeedbackDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}

export function formatSourceSyncDate(value: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone: 'Asia/Jakarta',
  }).format(new Date(value));
}
