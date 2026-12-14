interface PelantikanHeaderProps {
  agendaId?: string;
  canEditAgenda: boolean;
  onNavigateBack: () => void;
  onCreateAgenda: () => void;
}

export function PelantikanHeader({
  agendaId,
  canEditAgenda,
  onNavigateBack,
  onCreateAgenda,
}: PelantikanHeaderProps) {
  return (
    <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={onNavigateBack}
          aria-label={agendaId ? 'Kembali ke riwayat agenda' : 'Kembali ke menu utama'}
          title={agendaId ? 'Kembali ke riwayat agenda' : 'Kembali ke menu utama'}
          className={`mt-1 ${agendaId ? 'inline-flex' : 'hidden md:inline-flex'} items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/90 px-3.5 py-2 text-xs font-medium text-brand-300 transition hover:bg-slate-800 hover:text-brand-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400`}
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
          <span>{agendaId ? 'Riwayat agenda' : 'Menu utama'}</span>
        </button>

        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-brand-500/30 bg-brand-500/15 text-brand-300">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-5"
          >
            <path d="M7 3h7l5 5v13H7z" />
            <path d="M14 3v5h5M10 13h6M10 17h4" />
          </svg>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-300">
            Operasional
          </p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight sm:text-3xl">
            Generate ND Undangan Pelantikan
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-400">
            Impor seluruh sheet roster dari workbook, periksa hasil pencocokan NIP dan sumber sheet, lalu pilih pegawai Daring atau Luring. Sheet kosong/tidak valid dilewati dengan pemberitahuan; dokumen tetap dikelompokkan per Unit Eselon II dan moda.
          </p>
        </div>
      </div>

      {!agendaId && canEditAgenda && (
        <button
          type="button"
          onClick={onCreateAgenda}
          className="btn-primary inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold shadow-sm"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            className="size-4"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>Buat agenda</span>
        </button>
      )}
    </header>
  );
}
