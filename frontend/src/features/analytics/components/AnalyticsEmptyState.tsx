interface AnalyticsEmptyStateProps {
  onOpenGuide: (guide: 'pbn' | 'sitasi') => void;
}

export function AnalyticsEmptyState({ onOpenGuide }: AnalyticsEmptyStateProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6 sm:p-10">
      <div className="w-full max-w-2xl text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-2xl border border-brand-500/25 bg-brand-500/10 text-brand-300 shadow-inner">
          <svg className="size-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </div>

        <h2 className="mt-5 text-xl font-bold tracking-tight">
          Siap Membersihkan &amp; Menganalisis Dataset
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-400">
          Unggah file <span className="font-mono text-slate-200">.csv</span>,{' '}
          <span className="font-mono text-slate-200">.xlsx</span>, atau{' '}
          <span className="font-mono text-slate-200">.xls</span> di panel sebelah kiri, atau pulihkan riwayat pemrosesan sebelumnya.
        </p>

        <div className="mt-7 grid gap-3 text-left sm:grid-cols-3">
          <div className="ana-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <span className="inline-flex size-6 items-center justify-center rounded-lg bg-brand-500/15 font-mono text-xs font-bold text-brand-300">
              1
            </span>
            <h3 className="mt-2.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              Upload Workbook
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Deteksi otomatis struktur kolom dan pilih sheet yang ingin diolah.
            </p>
          </div>

          <div className="ana-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <span className="inline-flex size-6 items-center justify-center rounded-lg bg-sky-500/15 font-mono text-xs font-bold text-sky-300">
              2
            </span>
            <h3 className="mt-2.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              Auto Clean &amp; Filter
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Jalankan preset PBN Open / SITASI, hapus duplikat, dan filter baris.
            </p>
          </div>

          <div className="ana-panel rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
            <span className="inline-flex size-6 items-center justify-center rounded-lg bg-emerald-500/15 font-mono text-xs font-bold text-emerald-300">
              3
            </span>
            <h3 className="mt-2.5 text-xs font-bold uppercase tracking-wider text-slate-200">
              Export &amp; Slide PPTX
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Unduh CSV/Excel bersih atau susun slide profil SITASI &amp; Bahan Baperjakat.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onOpenGuide('pbn')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-brand-500/50 hover:text-brand-200"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-brand-400">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.5 9a2.5 2.5 0 0 1 4.8.8c0 1.7-2.3 2.2-2.3 3.7M12 17h.01" />
            </svg>
            <span>Cara Penggunaan (Instant PBN Open)</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenGuide('sitasi')}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2.5 text-xs font-semibold text-slate-200 transition hover:border-sky-500/50 hover:text-sky-200"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-sky-400">
              <path d="M7 3h8l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
              <path d="M15 3v5h5M9 13h6M9 17h4" />
            </svg>
            <span>Cara Clean dan Generate PPT SITASI</span>
          </button>
        </div>
      </div>
    </div>
  );
}
