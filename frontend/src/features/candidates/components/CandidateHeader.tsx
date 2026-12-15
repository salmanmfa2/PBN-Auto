interface CandidateHeaderProps {
  isLoadingWorkspaces: boolean;
  canEditWorkspaces: boolean;
  onNavigateHome: () => void;
  onReload: () => void;
  onCreateWorkspace: () => void;
}

export function CandidateHeader({
  isLoadingWorkspaces,
  canEditWorkspaces,
  onNavigateHome,
  onReload,
  onCreateWorkspace,
}: CandidateHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-800 pb-5">
      <div>
        <nav aria-label="Breadcrumb" className="mb-1.5 hidden items-center gap-2 text-xs text-slate-400 md:flex">
          <button
            type="button"
            onClick={onNavigateHome}
            className="transition hover:text-sky-300"
          >
            Beranda
          </button>
          <span className="text-slate-600">/</span>
          <span className="text-slate-300">Penyusunan Kandidat</span>
        </nav>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-slate-50">
            Penyusunan Kandidat
          </h1>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
            Operational
          </span>
        </div>
        <p className="mt-1 max-w-2xl text-sm text-slate-400">
          Kelola workspace jabatan target, kurasi kandidat melalui Talent Finder, catat pertimbangan, dan ekspor profil PPTX.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={onReload}
          disabled={isLoadingWorkspaces}
          className="inline-flex items-center gap-2 rounded-xl border border-surface-700 bg-surface-900 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:bg-surface-800 disabled:opacity-50"
        >
          <svg className={`h-4 w-4 ${isLoadingWorkspaces ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h5M20 20v-5h-5M5.6 15A8 8 0 0019 13M18.4 9A8 8 0 005 11" />
          </svg>
          {isLoadingWorkspaces ? 'Memuat…' : 'Muat ulang'}
        </button>

        {canEditWorkspaces && (
          <button
            type="button"
            onClick={onCreateWorkspace}
            className="btn-primary inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold shadow-sm"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
            Workspace Baru
          </button>
        )}
      </div>
    </header>
  );
}
