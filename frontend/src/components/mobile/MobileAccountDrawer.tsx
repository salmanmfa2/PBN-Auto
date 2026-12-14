import { useEffect } from 'react';
import type { AuthUser, ThemeName } from '../../types';
import type { LandingUiMode } from '../../utils/landingUi';
import { MOBILE_THEME_OPTIONS, type AuthMode } from './mobileRouteTitles';

interface MobileAccountDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: AuthMode;
  user: AuthUser | null;
  authorityLabel: string;
  initials: string;
  avatarAccentClass: string;
  currentTime: string;
  sessionRemainingText: string | null;
  sessionRefreshing: boolean;
  isSessionLow: boolean;
  onRefreshSession: () => void;
  theme: ThemeName;
  themeSaving: boolean;
  themeError: string | null;
  onThemeChange: (nextTheme: ThemeName) => void;
  landingUiMode: LandingUiMode;
  onToggleLandingUi: () => void;
  onOpenChat?: () => void;
  onOpenFeedback?: () => void;
  onOpenApiTest: () => void;
  onOpenPatchNotes: () => void;
  onOpenUnfixedNotes: () => void;
  onOpenGame: () => void;
  onOpenAdmin?: () => void;
  onAccountAction: () => void;
}

export function MobileAccountDrawer({
  isOpen,
  onClose,
  mode,
  user,
  authorityLabel,
  initials,
  avatarAccentClass,
  currentTime,
  sessionRemainingText,
  sessionRefreshing,
  isSessionLow,
  onRefreshSession,
  theme,
  themeSaving,
  themeError,
  onThemeChange,
  landingUiMode,
  onToggleLandingUi,
  onOpenChat,
  onOpenFeedback,
  onOpenApiTest,
  onOpenPatchNotes,
  onOpenUnfixedNotes,
  onOpenGame,
  onOpenAdmin,
  onAccountAction,
}: MobileAccountDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canOpenAdmin = Boolean(
    user && (user.auth_level === 2 || user.auth_level === 3 || user.auth_level === 4) && onOpenAdmin,
  );
  const tools = [
    ...(user && onOpenChat ? [{ label: 'PBN Auto Assistant (AI Chat)', trail: '→', cls: 'text-sky-300', action: onOpenChat }] : []),
    ...(user && onOpenFeedback ? [{ label: 'Kirim Feedback ke Admin', trail: '→', cls: 'text-emerald-300', action: onOpenFeedback }] : []),
    { label: `Landing UI: ${landingUiMode === 'legacy' ? 'Legacy' : 'Alternatif'}`, trail: 'Ubah', cls: 'text-slate-400', action: onToggleLandingUi },
    { label: 'Uji Koneksi API', trail: '→', cls: 'text-slate-400', action: onOpenApiTest },
    { label: 'Patch Notes', trail: '→', cls: 'text-slate-400', action: onOpenPatchNotes },
    { label: 'Catatan Staging', trail: '→', cls: 'text-amber-300', action: onOpenUnfixedNotes },
    { label: 'Mini Game · Snake', trail: '→', cls: 'text-emerald-300', action: onOpenGame },
  ];

  return (
    <div
      className="fixed inset-0 z-[72] flex justify-end bg-slate-950/75 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Menu akun dan pengaturan"
        className="mobile-drawer flex h-[100dvh] w-[min(22rem,92vw)] flex-col border-l border-slate-800 bg-slate-900 shadow-2xl"
      >
        <header className="pt-safe flex shrink-0 items-center justify-between border-b border-slate-800 px-4 py-3">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Akun &amp; Utilitas</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu akun"
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 text-lg text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4">
          <div className="mobile-subcard space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-3.5">
            <div className="flex items-center gap-3">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-sm font-bold ${avatarAccentClass}`}>
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-100">{user?.name ?? 'Guest'}</p>
                <p className="truncate text-xs text-slate-400">{user ? authorityLabel : 'Guest access'}</p>
              </div>
            </div>
            <div className="border-t border-slate-800/80 pt-2.5 text-xs">
              <p className="font-mono text-slate-300">{currentTime} WIB</p>
              {mode === 'user' && sessionRemainingText && (
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs ${isSessionLow ? 'text-rose-300' : 'text-slate-400'}`}>
                    Sesi: {sessionRemainingText}
                  </span>
                  <button
                    type="button"
                    disabled={sessionRefreshing}
                    onClick={onRefreshSession}
                    className="min-h-[36px] rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1 text-xs font-semibold text-sky-200 disabled:opacity-50"
                  >
                    {sessionRefreshing ? 'Menyegarkan…' : 'Perbarui Sesi'}
                  </button>
                </div>
              )}
            </div>
          </div>

          <section className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Tema Tampilan</h3>
            <div className="grid grid-cols-3 gap-2">
              {MOBILE_THEME_OPTIONS.map((opt) => {
                const active = theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={themeSaving}
                    aria-pressed={active}
                    onClick={() => onThemeChange(opt.value)}
                    className={`mobile-pill flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-xl border p-2 text-xs font-semibold transition ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/40'
                        : 'border-slate-700/80 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    <span className={`h-4 w-4 rounded-full border ${opt.swatchClass}`} aria-hidden="true" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
            {themeError && <p role="alert" className="text-xs text-rose-300">{themeError}</p>}
          </section>

          <section className="space-y-1.5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Alat &amp; Bantuan</h3>
            {tools.map((tool) => (
              <button
                key={tool.label}
                type="button"
                onClick={() => { onClose(); tool.action(); }}
                className="mobile-pill flex min-h-[44px] w-full items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-slate-800"
              >
                <span>{tool.label}</span>
                <span className={tool.cls}>{tool.trail}</span>
              </button>
            ))}
            {canOpenAdmin && (
              <button
                type="button"
                onClick={() => { onClose(); onOpenAdmin?.(); }}
                className="mobile-pill flex min-h-[44px] w-full items-center justify-between rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-left text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
              >
                <span>Ruang Admin</span>
                <span>→</span>
              </button>
            )}
          </section>
        </div>

        <footer className="pb-safe shrink-0 border-t border-slate-800 p-4">
          <button
            type="button"
            onClick={() => { onClose(); onAccountAction(); }}
            className={`min-h-[44px] w-full rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
              mode === 'guest'
                ? 'btn-primary justify-center'
                : 'border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
            }`}
          >
            {mode === 'guest' ? 'Masuk / Daftar Akun' : `Keluar (${user?.user ?? ''})`}
          </button>
        </footer>
      </aside>
    </div>
  );
}
