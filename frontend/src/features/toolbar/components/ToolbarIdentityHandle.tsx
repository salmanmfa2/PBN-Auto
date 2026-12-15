import type { KeyboardEvent, PointerEvent } from 'react';
import type { AuthUser } from '../../../types';
import {
  formatSessionRemaining,
  getAuthorityLabel,
  getAvatarAccent,
  getInitials,
} from '../utils/toolbarHelpers';

interface ToolbarIdentityHandleProps {
  mode: 'guest' | 'user' | null;
  user: AuthUser | null;
  currentTime: string;
  sessionRemainingSeconds: number | null;
  sessionRefreshing: boolean;
  onRefreshSession: () => void;
  onPositionKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onDragStart: (event: PointerEvent<HTMLDivElement>) => void;
  onDragMove: (event: PointerEvent<HTMLDivElement>) => void;
  onDragEnd: (event: PointerEvent<HTMLDivElement>) => void;
}

export function ToolbarIdentityHandle({
  mode,
  user,
  currentTime,
  sessionRemainingSeconds,
  sessionRefreshing,
  onRefreshSession,
  onPositionKeyDown,
  onDragStart,
  onDragMove,
  onDragEnd,
}: ToolbarIdentityHandleProps) {
  return (
    <div
      role="group"
      tabIndex={0}
      aria-label="Toolbar position. Drag to move, or use arrow keys; hold Shift to move farther."
      onKeyDown={onPositionKeyDown}
      onPointerDown={onDragStart}
      onPointerMove={onDragMove}
      onPointerUp={onDragEnd}
      onPointerCancel={onDragEnd}
      className="flex min-w-0 cursor-grab touch-none select-none items-center gap-3 border-r border-slate-700/80 pr-3 active:cursor-grabbing focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      title={`Drag to move; use arrow keys to reposition. ${user ? `${user.name} · ${getAuthorityLabel(user.auth_level)}` : 'Guest'}`}
    >
      <span
        aria-hidden="true"
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border text-xs font-bold tracking-tight ${getAvatarAccent(user?.auth_level)}`}
      >
        {getInitials(user?.name)}
      </span>

      <div className="min-w-0 text-left">
        <p className="truncate text-xs font-semibold leading-tight text-slate-100">
          {user?.name ?? 'Guest'}
        </p>
        <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
          {user ? getAuthorityLabel(user.auth_level) : 'Guest access'}
        </p>
      </div>

      <div className="hidden border-l border-slate-800 pl-3 text-right sm:block">
        <p className="flex items-center justify-end gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Waktu · WIB</span>
        </p>
        <p className="mt-0.5 whitespace-nowrap font-mono text-xs font-medium tabular-nums text-slate-200">
          {currentTime}
        </p>
        {mode === 'user' && (
          <div className="mt-1 flex items-center justify-end gap-1">
            <span
              className={`whitespace-nowrap font-mono text-[10px] tabular-nums ${
                sessionRemainingSeconds !== null && sessionRemainingSeconds < 300
                  ? 'text-rose-300'
                  : 'text-slate-400'
              }`}
              title="Sisa masa aktif sesi"
            >
              Sesi {sessionRemainingSeconds === null
                ? '--:--:--'
                : formatSessionRemaining(sessionRemainingSeconds)}
            </span>
            <button
              type="button"
              disabled={sessionRefreshing}
              onClick={onRefreshSession}
              className="flex size-5 items-center justify-center rounded-md text-slate-400 transition hover:bg-sky-500/15 hover:text-sky-300 disabled:cursor-wait disabled:opacity-50"
              aria-label="Perbarui sesi"
              title="Perbarui sesi tanpa memasukkan password"
            >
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
          </div>
        )}
      </div>
    </div>
  );
}
