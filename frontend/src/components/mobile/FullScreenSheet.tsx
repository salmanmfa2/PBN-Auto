import { useEffect, useId, type ReactNode } from 'react';

interface FullScreenSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function FullScreenSheet({
  isOpen,
  onClose,
  title,
  subtitle,
  headerRight,
  footer,
  children,
}: FullScreenSheetProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[78] flex items-center justify-center bg-slate-950/80 backdrop-blur-xs md:p-6"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="mobile-sheet flex h-[100dvh] w-full flex-col overflow-hidden bg-slate-950 md:h-auto md:max-h-[90dvh] md:max-w-3xl md:rounded-2xl md:border md:border-slate-700 md:bg-slate-900 md:shadow-2xl"
      >
        <header className="pt-safe flex shrink-0 items-center justify-between gap-2 border-b border-slate-800 px-3 py-2.5 md:px-5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              aria-label={`Tutup ${title}`}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 text-lg text-slate-300 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-400"
            >
              ×
            </button>
            <div className="min-w-0">
              <h2 id={titleId} className="truncate text-sm font-bold text-slate-100">
                {title}
              </h2>
              {subtitle && (
                <p className="truncate text-[11px] text-slate-400">{subtitle}</p>
              )}
            </div>
          </div>
          {headerRight && (
            <div className="flex shrink-0 items-center gap-1.5">{headerRight}</div>
          )}
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 md:p-5">
          {children}
        </div>

        {footer && (
          <footer className="mobile-bottom-bar pb-safe shrink-0 border-t border-slate-800 bg-slate-900/95 px-4 py-3">
            {footer}
          </footer>
        )}
      </section>
    </div>
  );
}
