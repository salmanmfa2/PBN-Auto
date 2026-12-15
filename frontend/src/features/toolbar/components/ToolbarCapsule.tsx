import type { KeyboardEvent, PointerEvent, RefObject } from 'react';
import type { AuthUser, ThemeName } from '../../../types';
import type { LandingUiMode } from '../../../utils/landingUi';
import type { ApiTestState } from '../utils/toolbarHelpers';
import { ToolbarActionButton } from './ToolbarActionButton';
import { ToolbarExtraTools } from './ToolbarExtraTools';
import { ToolbarIdentityHandle } from './ToolbarIdentityHandle';
import { ToolbarThemeMenu } from './ToolbarThemeMenu';

interface ToolbarCapsuleProps {
  mode: 'guest' | 'user' | null;
  user: AuthUser | null;
  currentTime: string;
  sessionRemainingSeconds: number | null;
  sessionRefreshing: boolean;
  onRefreshSession: () => void;
  toolbarRef: RefObject<HTMLElement | null>;
  isDragging: boolean;
  toolbarPosition: { left: number | null; top: number };
  isToolbarTotallyHidden: boolean;
  onToggleTotalHide: (hidden: boolean) => void;
  onPositionKeyDown: (event: KeyboardEvent<HTMLDivElement>) => void;
  onDragStart: (event: PointerEvent<HTMLDivElement>) => void;
  onDragMove: (event: PointerEvent<HTMLDivElement>) => void;
  onDragEnd: (event: PointerEvent<HTMLDivElement>) => void;
  theme: ThemeName;
  themeMenuOpen: boolean;
  themeSaving: boolean;
  themeError: string | null;
  themeMenuRef: RefObject<HTMLDivElement | null>;
  onToggleThemeMenu: () => void;
  onSelectTheme: (nextTheme: ThemeName) => void;
  showExtraTools: boolean;
  onToggleExtraTools: () => void;
  landingUiMode: LandingUiMode;
  apiTestState: ApiTestState;
  onToggleLandingUi: () => void;
  onOpenPatchNotes: () => void;
  onOpenUnfixedNotes: () => void;
  onOpenGame: () => void;
  onRunApiTest: () => void;
  onOpenAdmin: () => void;
  onAccountAction: () => void;
}

export function ToolbarCapsule({
  mode,
  user,
  currentTime,
  sessionRemainingSeconds,
  sessionRefreshing,
  onRefreshSession,
  toolbarRef,
  isDragging,
  toolbarPosition,
  isToolbarTotallyHidden,
  onToggleTotalHide,
  onPositionKeyDown,
  onDragStart,
  onDragMove,
  onDragEnd,
  theme,
  themeMenuOpen,
  themeSaving,
  themeError,
  themeMenuRef,
  onToggleThemeMenu,
  onSelectTheme,
  showExtraTools,
  onToggleExtraTools,
  landingUiMode,
  apiTestState,
  onToggleLandingUi,
  onOpenPatchNotes,
  onOpenUnfixedNotes,
  onOpenGame,
  onRunApiTest,
  onOpenAdmin,
  onAccountAction,
}: ToolbarCapsuleProps) {
  if (isToolbarTotallyHidden) {
    return (
      <button
        type="button"
        onClick={() => onToggleTotalHide(false)}
        aria-label="Tampilkan toolbar"
        title="Tampilkan toolbar"
        style={{ top: toolbarPosition.top }}
        className="app-toolbar-capsule fixed right-0 z-50 flex h-10 w-7 items-center justify-center rounded-l-xl border border-r-0 border-slate-700/85 bg-slate-900/90 text-slate-300 shadow-lg shadow-slate-950/40 backdrop-blur-md transition hover:w-8 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
    );
  }

  return (
    <aside
      ref={toolbarRef}
      className={`app-toolbar-capsule fixed z-50 flex max-w-[calc(100vw-1rem)] flex-wrap items-center gap-2 rounded-2xl border border-slate-700/85 bg-slate-900/90 px-3 py-2 shadow-xl shadow-slate-950/40 backdrop-blur-md motion-reduce:transition-none ${
        isDragging ? 'ring-2 ring-sky-400/50' : 'transition-[left,top] duration-200 ease-out'
      }`}
      style={{
        left: toolbarPosition.left ?? undefined,
        right: toolbarPosition.left === null ? 12 : undefined,
        top: toolbarPosition.top,
      }}
    >
      <ToolbarIdentityHandle
        mode={mode}
        user={user}
        currentTime={currentTime}
        sessionRemainingSeconds={sessionRemainingSeconds}
        sessionRefreshing={sessionRefreshing}
        onRefreshSession={onRefreshSession}
        onPositionKeyDown={onPositionKeyDown}
        onDragStart={onDragStart}
        onDragMove={onDragMove}
        onDragEnd={onDragEnd}
      />

      <div className="flex items-center gap-1">
        <ToolbarThemeMenu
          theme={theme}
          themeMenuOpen={themeMenuOpen}
          themeSaving={themeSaving}
          themeError={themeError}
          themeMenuRef={themeMenuRef}
          onToggleMenu={onToggleThemeMenu}
          onSelectTheme={onSelectTheme}
        />

        <ToolbarActionButton
          tooltip={showExtraTools ? 'Sembunyikan alat' : 'Alat tambahan'}
          ariaLabel={showExtraTools ? 'Hide extra toolbar tools' : 'Show extra toolbar tools'}
          ariaControls={showExtraTools ? 'app-toolbar-extra-tools' : undefined}
          ariaExpanded={showExtraTools}
          onClick={onToggleExtraTools}
        >
          <svg
            className={`h-4 w-4 transition-transform duration-200 ${showExtraTools ? 'rotate-90' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 18l6-6-6-6" />
          </svg>
        </ToolbarActionButton>

        {showExtraTools && (
          <ToolbarExtraTools
            landingUiMode={landingUiMode}
            apiTestState={apiTestState}
            user={user}
            onToggleLandingUi={onToggleLandingUi}
            onOpenPatchNotes={onOpenPatchNotes}
            onOpenUnfixedNotes={onOpenUnfixedNotes}
            onOpenGame={onOpenGame}
            onRunApiTest={onRunApiTest}
            onOpenAdmin={onOpenAdmin}
          />
        )}

        <div className="flex items-center gap-1 border-l border-slate-700/80 pl-1.5">
          <ToolbarActionButton
            tooltip={mode === 'guest' ? 'Masuk / Daftar' : 'Keluar Akun'}
            ariaLabel={mode === 'guest' ? 'Masuk atau daftar' : `Keluar dari akun ${user?.user ?? ''}`}
            tone={mode === 'guest' ? 'default' : 'rose'}
            onClick={onAccountAction}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              {mode === 'guest' ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4m-4-4l4-5-4-5m4 5H3" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4m4-4l-4-5 4-5m-4 5h12" />
              )}
            </svg>
          </ToolbarActionButton>
          <ToolbarActionButton
            tooltip="Sembunyikan ke tepi kanan"
            ariaLabel="Sembunyikan seluruh toolbar ke tepi kanan"
            onClick={() => onToggleTotalHide(true)}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </ToolbarActionButton>
        </div>
      </div>
    </aside>
  );
}
