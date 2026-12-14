interface DesktopOptimalWarningProps {
  moduleName: string;
  description?: string;
  onContinue: () => void;
  onGoHome: () => void;
}

export function DesktopOptimalWarning({
  moduleName,
  description = 'Layar kecil membatasi kenyamanan untuk pengolahan tabel dan pembersihan dataset berskala besar.',
  onContinue,
  onGoHome,
}: DesktopOptimalWarningProps) {
  return (
    <div
      className="fixed inset-0 z-[76] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="desktop-optimal-warning-title"
    >
      <section className="mobile-sheet w-full max-w-md space-y-4 rounded-2xl border border-amber-500/40 bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 bg-amber-500/15 text-lg font-bold text-amber-300"
          >
            !
          </span>
          <div>
            <h2 id="desktop-optimal-warning-title" className="text-base font-bold text-slate-100">
              {moduleName}: Optimal di Desktop
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Modul ini lebih optimal diakses lewat desktop/web. {description}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            onClick={onContinue}
            className="btn-primary min-h-[44px] w-full justify-center rounded-xl text-sm font-semibold"
          >
            Lanjutkan Tetap di Mobile
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="btn-secondary min-h-[44px] w-full justify-center rounded-xl text-sm font-semibold"
          >
            Kembali ke Beranda
          </button>
        </div>
      </section>
    </div>
  );
}
