interface RosterToolbarProps {
  totalPeopleCount: number;
  visiblePeopleCount: number;
  selectedCount: number;
  matchedCount: number;
  duplicateCount: number;
  unmatchedCount: number;
  choicesDirty: boolean;
  isLiteView: boolean;
  canEditAgenda: boolean;
  selectableCount: number;
  selectedSelectableCount: number;
  isSaving: boolean;
  isExportingMonitoring: boolean;
  onToggleLiteView: () => void;
  onResetColumnWidths: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
  onSaveChoices: () => void;
  onOpenPreview: () => void;
  onExportMonitoring: () => void;
}

export function RosterToolbar({
  totalPeopleCount,
  visiblePeopleCount,
  selectedCount,
  matchedCount,
  duplicateCount,
  unmatchedCount,
  choicesDirty,
  isLiteView,
  canEditAgenda,
  selectableCount,
  selectedSelectableCount,
  isSaving,
  isExportingMonitoring,
  onToggleLiteView,
  onResetColumnWidths,
  onSelectAll,
  onDeselectAll,
  onSaveChoices,
  onOpenPreview,
  onExportMonitoring,
}: RosterToolbarProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-lg font-bold">Daftar Pegawai</h2>
          <span className="rounded-full border border-brand-500/30 bg-brand-500/15 px-2.5 py-0.5 font-mono text-xs font-semibold text-brand-200">
            {selectedCount} dipilih
          </span>
        </div>
        <p className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span>
            Menampilkan <strong className="text-slate-200">{visiblePeopleCount}</strong> dari {totalPeopleCount} baris
          </span>
          <span>·</span>
          <span className="text-emerald-300">{matchedCount} cocok</span>
          {duplicateCount > 0 && (
            <>
              <span>·</span>
              <span className="text-amber-300">{duplicateCount} NIP duplikat (pilih salah satu)</span>
            </>
          )}
          {unmatchedCount > 0 && (
            <>
              <span>·</span>
              <span className="text-amber-300">{unmatchedCount} perlu diperiksa</span>
            </>
          )}
        </p>
        <p className="mt-1 text-[11px] text-slate-500">
          Tarik batas kanan judul kolom untuk mengatur lebarnya.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {choicesDirty && (
          <span className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-200">
            Ada pilihan belum disimpan
          </span>
        )}

        <div
          role="group"
          aria-label="Aksi pegawai"
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-950/60 p-1"
        >
          <button
            type="button"
            aria-pressed={isLiteView}
            onClick={onToggleLiteView}
            title={isLiteView ? 'Matikan Lite View' : 'Aktifkan Lite View'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${
              isLiteView
                ? 'bg-brand-500/20 text-brand-200'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Lite View</span>
            <span className="sr-only">{isLiteView ? 'aktif' : 'nonaktif'}</span>
          </button>

          <button
            type="button"
            onClick={onResetColumnWidths}
            aria-label="Atur ulang lebar kolom"
            title="Atur ulang lebar kolom"
            className="size-8 rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
              <path d="M4 7v5h5M20 17v-5h-5" />
              <path d="M5.5 12a7 7 0 0 1 12-4.9L20 9m-1.5 3a7 7 0 0 1-12 4.9L4 15" />
            </svg>
          </button>

          <button
            type="button"
            disabled={!canEditAgenda || !selectableCount || selectedSelectableCount >= selectableCount || isSaving}
            onClick={onSelectAll}
            aria-label="Pilih semua pegawai yang dapat dipilih; satu baris per NIP"
            title="Pilih semua pegawai yang dapat dipilih; satu baris per NIP"
            className="size-8 rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-brand-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
              <path d="m3.5 6.5 1.5 1.5 2.5-3" />
              <path d="M11 7h9" />
              <path d="m3.5 12.5 1.5 1.5 2.5-3" />
              <path d="M11 13h9" />
              <path d="m3.5 18.5 1.5 1.5 2.5-3" />
              <path d="M11 19h9" />
            </svg>
          </button>

          <button
            type="button"
            disabled={!canEditAgenda || selectedSelectableCount === 0 || isSaving}
            onClick={onDeselectAll}
            aria-label="Batalkan semua pilihan pegawai"
            title="Batalkan semua pilihan pegawai"
            className="size-8 rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-rose-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="mx-auto size-4">
              <path d="M4 6.5h16M4 12h16M4 17.5h16" />
              <path d="m8 4 8 16" />
            </svg>
          </button>

          <button
            type="button"
            disabled={!canEditAgenda || !choicesDirty || isSaving}
            onClick={onSaveChoices}
            aria-label={isSaving ? 'Menyimpan pilihan' : 'Simpan pilihan'}
            title={isSaving ? 'Menyimpan pilihan' : 'Simpan pilihan'}
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40 ${
              choicesDirty
                ? 'bg-sky-500 text-white shadow-xs hover:bg-sky-400'
                : 'text-slate-400 hover:bg-slate-800 hover:text-brand-300'
            }`}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M6 3.75h8.5L19 8.25v11.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-15a1 1 0 0 1 1-1Z" />
              <path d="M14 4v5h5" />
              <path d="m8 15 2.25 2.25L16 11.5" />
            </svg>
            <span>{isSaving ? 'Menyimpan…' : 'Simpan'}</span>
          </button>

          <button
            type="button"
            disabled={selectedCount === 0}
            onClick={onOpenPreview}
            aria-label="Pratinjau dokumen"
            title="Pratinjau dokumen"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brand-200 transition hover:bg-slate-800 hover:text-brand-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
              <path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Pratinjau ND</span>
          </button>

          <button
            type="button"
            disabled={choicesDirty || isExportingMonitoring}
            onClick={onExportMonitoring}
            aria-label={isExportingMonitoring ? 'Membuat file monitoring Excel' : 'Unduh monitoring pelantikan Excel'}
            title={choicesDirty ? 'Simpan pilihan terlebih dahulu' : 'Unduh monitoring pelantikan'}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-emerald-300 transition hover:bg-slate-800 hover:text-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isExportingMonitoring ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4 animate-pulse">
                <path d="M7 3.75h7.5L19 8.25v11.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-15a1 1 0 0 1 1-1Z" />
                <path d="M14 4v5h5M8 13h8M8 16h8" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M7 3.75h7.5L19 8.25v11.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-15a1 1 0 0 1 1-1Z" />
                <path d="M14 4v5h5M12 12v6m0 0-2.5-2.5M12 18l2.5-2.5" />
              </svg>
            )}
            <span>Monitoring</span>
          </button>
        </div>
      </div>
    </div>
  );
}
