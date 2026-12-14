import type { ReactNode } from 'react';

interface TouchMapGuardProps {
  isMobile: boolean;
  isInteractive: boolean;
  onToggleInteractive: () => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onReset?: () => void;
  extraControls?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function TouchMapGuard({
  isMobile,
  isInteractive,
  onToggleInteractive,
  onZoomIn,
  onZoomOut,
  onReset,
  extraControls,
  className = '',
  children,
}: TouchMapGuardProps) {
  if (!isMobile) {
    return <div className={`relative ${className}`}>{children}</div>;
  }

  return (
    <div className={`relative ${className}`}>
      {children}

      {!isInteractive && (
        <div
          className="absolute inset-0 z-10 flex items-end justify-between bg-transparent p-2.5"
          style={{ touchAction: 'pan-y' }}
        >
          <button
            type="button"
            onClick={onToggleInteractive}
            className="mobile-pill inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-400/50 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-sky-200 shadow-lg backdrop-blur-xs"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 11v6m0-6-2 2m2-2 2 2M5 10V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3" />
            </svg>
            <span>Aktifkan Geser/Zoom Peta</span>
          </button>
          {extraControls}
        </div>
      )}

      {isInteractive && (
        <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={onToggleInteractive}
            className="pointer-events-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400/60 bg-slate-950/90 px-3 py-2 text-xs font-semibold text-amber-200 shadow-lg backdrop-blur-xs"
          >
            <span>Kunci Peta</span>
          </button>

          <div className="pointer-events-auto flex items-center gap-1.5">
            {extraControls}
            {onZoomIn && (
              <button
                type="button"
                onClick={onZoomIn}
                aria-label="Perbesar peta"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-base font-bold text-slate-100 shadow-lg"
              >
                +
              </button>
            )}
            {onZoomOut && (
              <button
                type="button"
                onClick={onZoomOut}
                aria-label="Perkecil peta"
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-950/90 text-base font-bold text-slate-100 shadow-lg"
              >
                −
              </button>
            )}
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset tampilan peta"
                className="min-h-[44px] rounded-xl border border-slate-700 bg-slate-950/90 px-3 text-xs font-semibold text-slate-200 shadow-lg"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
