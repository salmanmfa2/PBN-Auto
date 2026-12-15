import type { RefObject } from 'react';
import type { ThemeName } from '../../../types';
import { THEME_OPTIONS } from '../data/patchNotes';
import { ToolbarActionButton } from './ToolbarActionButton';

interface ToolbarThemeMenuProps {
  theme: ThemeName;
  themeMenuOpen: boolean;
  themeSaving: boolean;
  themeError: string | null;
  themeMenuRef: RefObject<HTMLDivElement | null>;
  onToggleMenu: () => void;
  onSelectTheme: (nextTheme: ThemeName) => void;
}

export function ToolbarThemeMenu({
  theme,
  themeMenuOpen,
  themeSaving,
  themeError,
  themeMenuRef,
  onToggleMenu,
  onSelectTheme,
}: ToolbarThemeMenuProps) {
  return (
    <div className="relative" ref={themeMenuRef}>
      <ToolbarActionButton
        tooltip={`Appearance (${theme})`}
        ariaLabel="Choose appearance theme"
        ariaExpanded={themeMenuOpen}
        ariaControls={themeMenuOpen ? 'app-toolbar-theme-options' : undefined}
        onClick={onToggleMenu}
      >
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 3v2m0 14v2M3 12h2m14 0h2m-3.64-6.36l-1.42 1.42M7.06 16.94l-1.42 1.42m12.72 0l-1.42-1.42M7.06 7.06L5.64 5.64M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
      </ToolbarActionButton>

      {themeMenuOpen && (
        <div
          id="app-toolbar-theme-options"
          className="app-toolbar-popover absolute right-0 top-full z-[55] mt-2.5 w-52 rounded-2xl border border-slate-700 bg-slate-900 p-2 shadow-2xl"
          role="group"
          aria-label="Appearance theme"
        >
          <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Appearance
          </p>
          <div className="mt-1 space-y-1">
            {THEME_OPTIONS.map((option) => {
              const active = theme === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={themeSaving}
                  aria-pressed={active}
                  onClick={() => onSelectTheme(option.value)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-slate-800 disabled:opacity-50 ${
                    active ? 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30' : 'text-slate-300'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`h-4 w-4 rounded-full border ${option.swatchClass}`} aria-hidden="true" />
                    <span>
                      <span className="block text-xs font-semibold leading-tight">{option.label}</span>
                      <span className="block text-[10px] text-slate-400">{option.desc}</span>
                    </span>
                  </span>
                  {active && <span className="text-xs font-bold" aria-hidden="true">✓</span>}
                </button>
              );
            })}
          </div>
          {themeSaving && <p role="status" className="px-2.5 pt-2 text-xs text-slate-400">Saving…</p>}
          {themeError && (
            <p role="alert" className="px-2.5 pt-2 text-xs text-rose-300">{themeError}</p>
          )}
        </div>
      )}
    </div>
  );
}
