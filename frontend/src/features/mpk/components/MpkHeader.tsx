interface MpkHeaderProps {
  total: number;
  activeStatusLabel: string;
  canManageDocuments: boolean;
  onNavigateDashboard: () => void;
  onAddDocument: () => void;
}

export function MpkHeader({
  total,
  activeStatusLabel,
  canManageDocuments,
  onNavigateDashboard,
  onAddDocument,
}: MpkHeaderProps) {
  return (
    <header className="mpk-header rounded-3xl border border-slate-800/90 bg-slate-900/75 p-5 shadow-xl ring-1 ring-inset ring-white/5 backdrop-blur-xl sm:p-7">
      <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onNavigateDashboard}
              className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-800/70 px-3 py-1 text-xs font-semibold text-sky-300 transition hover:border-sky-500/40 hover:bg-slate-800 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 md:inline-flex"
            >
              <span aria-hidden="true">←</span> Kembali ke Dashboard
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              Pustaka Dokumen MPK
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-100 sm:text-3xl">
            Bahan Pendukung MPK
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-400">
            Pustaka tautan OneDrive terverifikasi dengan kontrol versi dan enkripsi untuk bahan rapat Mutasi, Kinerja, Grading, Research, IT, dan cluster kustom.
          </p>
        </div>

        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center lg:shrink-0">
          <div className="grid grid-cols-3 gap-2">
            <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Total Versi</p>
              <p className="mt-0.5 text-base font-bold text-slate-100">{total}</p>
            </div>
            <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Tampilan</p>
              <p className="mt-0.5 text-sm font-bold text-sky-300">{activeStatusLabel}</p>
            </div>
            <div className="mpk-kpi-card rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Izin Akses</p>
              <p className={`mt-0.5 text-xs font-bold ${canManageDocuments ? 'text-emerald-300' : 'text-slate-300'}`}>
                {canManageDocuments ? 'Kelola' : 'Baca Saja'}
              </p>
            </div>
          </div>

          {canManageDocuments && (
            <button
              type="button"
              onClick={onAddDocument}
              className="btn-primary justify-center px-4 py-2.5 shadow-md shadow-sky-950/40"
            >
              <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
              </svg>
              <span>Tambah Dokumen</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
