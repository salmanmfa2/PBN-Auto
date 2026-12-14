import { useLocation, useNavigate } from 'react-router-dom';
import type { AuthUser } from '../../types';
import { formatMobileSessionCompact, getMobileRouteTitle, type AuthMode } from './mobileRouteTitles';

interface MobileTopBarProps {
  mode: AuthMode;
  user: AuthUser | null;
  sessionRemainingSeconds: number | null;
  sessionRefreshing: boolean;
  initials: string;
  avatarAccentClass: string;
  onRefreshSession: () => void;
  onOpenChat?: () => void;
  onOpenDrawer: () => void;
}

export function MobileTopBar({
  mode,
  user,
  sessionRemainingSeconds,
  sessionRefreshing,
  initials,
  avatarAccentClass,
  onRefreshSession,
  onOpenChat,
  onOpenDrawer,
}: MobileTopBarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === '/';
  const title = getMobileRouteTitle(location.pathname);
  const isSessionLow = sessionRemainingSeconds !== null && sessionRemainingSeconds < 300;

  return (
    <header className="mobile-topbar pt-safe sticky top-0 z-40 border-b border-slate-800/90 bg-slate-900/95 backdrop-blur-md">
      <div className="flex h-14 items-center justify-between gap-2 px-3">
        <div className="flex min-w-0 items-center gap-2">
          {isHome ? (
            <span
              aria-hidden="true"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-brand-500/35 bg-brand-500/15 text-xs font-bold text-sky-300"
            >
              MPK
            </span>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Kembali ke beranda"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-950/60 text-slate-200 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <span className="truncate text-sm font-bold tracking-tight">{title}</span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {mode === 'user' && (
            <button
              type="button"
              disabled={sessionRefreshing}
              onClick={onRefreshSession}
              aria-label="Perbarui sesi"
              title="Ketuk untuk memperbarui sesi"
              className={`inline-flex min-h-[36px] items-center gap-1 rounded-xl border px-2 py-1 font-mono text-[11px] font-semibold tabular-nums transition disabled:opacity-60 ${
                isSessionLow
                  ? 'border-rose-500/45 bg-rose-500/15 text-rose-300'
                  : 'border-slate-700/80 bg-slate-950/60 text-slate-300'
              }`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${isSessionLow ? 'bg-rose-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span>
                {sessionRemainingSeconds === null
                  ? '--:--'
                  : formatMobileSessionCompact(sessionRemainingSeconds)}
              </span>
              <svg
                className={`h-3 w-3 ${sessionRefreshing ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M20 11a8 8 0 10-2.34 5.66M20 11V5m0 6h-6" />
              </svg>
            </button>
          )}

          {user && onOpenChat && (
            <button
              type="button"
              onClick={onOpenChat}
              aria-label="Buka AI Chat"
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-sky-500/35 bg-sky-500/15 text-sky-300 transition hover:bg-sky-500/25 focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M7 8h10M7 12h6m-8 8l2.5-3H18a3 3 0 003-3V6a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3h1" />
              </svg>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label="Buka menu akun dan alat"
            className="flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-950/60 px-2 transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-400"
          >
            <span
              aria-hidden="true"
              className={`flex h-7 w-7 items-center justify-center rounded-lg border text-[11px] font-bold ${avatarAccentClass}`}
            >
              {initials}
            </span>
            <svg className="h-4 w-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
