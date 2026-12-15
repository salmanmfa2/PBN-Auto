interface MpkFormChoiceViewProps {
  onSelectNew: () => void;
  onSelectVersion: () => void;
  onClose: () => void;
}

export function MpkFormChoiceView({
  onSelectNew,
  onSelectVersion,
  onClose,
}: MpkFormChoiceViewProps) {
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="mpk-form-title" className="text-lg font-bold">Tambah Dokumen MPK</h2>
          <p className="mt-1 text-sm text-slate-400">Pilih jenis penambahan dokumen ke pustaka.</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup dialog"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        >
          ×
        </button>
      </div>

      <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onSelectNew}
          className="group rounded-2xl border border-sky-500/35 bg-sky-500/10 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky-400/70 hover:bg-sky-500/15"
        >
          <span className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-500/20 text-sky-300">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14m-7-7h14" />
            </svg>
          </span>
          <span className="block font-semibold text-sky-200">Dokumen Baru</span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-400">
            Buat entri dokumen baru sebagai versi awal (<span className="font-mono text-sky-300">v1</span>).
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectVersion}
          className="group rounded-2xl border border-violet-500/35 bg-violet-500/10 p-4 text-left transition hover:-translate-y-0.5 hover:border-violet-400/70 hover:bg-violet-500/15"
        >
          <span className="mb-2.5 inline-flex h-9 w-9 items-center justify-center rounded-xl border border-violet-400/30 bg-violet-500/20 text-violet-300">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 7h10l-3-3m3 13H7l3 3" />
            </svg>
          </span>
          <span className="block font-semibold text-violet-200">Version Control</span>
          <span className="mt-1 block text-xs leading-relaxed text-slate-400">
            Pilih dokumen aktif yang sudah ada dan tambahkan pembaruan versi berikutnya.
          </span>
        </button>
      </div>

      <div className="mt-5 flex justify-end border-t border-slate-800 pt-4">
        <button type="button" onClick={onClose} className="btn-secondary">Batal</button>
      </div>
    </>
  );
}
