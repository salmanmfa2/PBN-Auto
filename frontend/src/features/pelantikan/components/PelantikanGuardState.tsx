interface PelantikanGuardStateProps {
  variant: 'unauthenticated' | 'not_found';
  error?: string | null;
  onAction: () => void;
}

export function PelantikanGuardState({
  variant,
  error,
  onAction,
}: PelantikanGuardStateProps) {
  if (variant === 'unauthenticated') {
    return (
      <main className="pelantikan-page min-h-screen bg-surface-950 px-4 pb-12 pt-4 text-slate-100 md:pt-28">
        <section className="pel-panel mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <h1 className="text-xl font-semibold">Masuk diperlukan</h1>
          <p className="mt-2 text-sm text-slate-400">
            Fitur ini menyimpan agenda pada akun pembuat. Silakan masuk dengan akun User atau Admin.
          </p>
          <button
            type="button"
            className="btn-primary mt-5"
            onClick={onAction}
          >
            Masuk dengan akun
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="pelantikan-page min-h-screen bg-surface-950 px-4 pb-12 pt-4 text-slate-100 md:pt-28">
      <section className="pel-panel mx-auto max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <h1 className="text-xl font-semibold">Agenda tidak tersedia</h1>
        <p className="mt-2 text-sm text-slate-400">
          {error ?? 'Agenda tidak ditemukan atau bukan milik akun ini.'}
        </p>
        <button
          type="button"
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          onClick={onAction}
          aria-label="Kembali ke riwayat agenda"
          title="Kembali ke riwayat agenda"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-4"
          >
            <path d="M19 12H5m0 0 6 6m-6-6 6-6" />
          </svg>
          <span>Kembali ke riwayat agenda</span>
        </button>
      </section>
    </main>
  );
}
