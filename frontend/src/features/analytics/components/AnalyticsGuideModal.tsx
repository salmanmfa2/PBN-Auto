interface AnalyticsGuideModalProps {
  activeGuide: 'pbn' | 'sitasi' | null;
  onChangeGuide: (guide: 'pbn' | 'sitasi') => void;
  onClose: () => void;
}

export function AnalyticsGuideModal({
  activeGuide,
  onChangeGuide,
  onClose,
}: AnalyticsGuideModalProps) {
  if (!activeGuide) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-title"
      onMouseDown={onClose}
    >
      <div
        className="ana-modal w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:p-6"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-brand-300">
              Panduan Operasional
            </p>
            <h2 id="guide-title" className="mt-1 text-base font-bold">
              {activeGuide === 'pbn' ? 'Cara Penggunaan (Instant PBN Open)' : 'Cara Clean dan Generate PPT SITASI'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-slate-700 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Tutup panduan"
            title="Tutup"
          >
            <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-1">
          <button
            type="button"
            onClick={() => onChangeGuide('pbn')}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              activeGuide === 'pbn'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Instant PBN Open
          </button>
          <button
            type="button"
            onClick={() => onChangeGuide('sitasi')}
            className={`rounded-lg py-1.5 text-xs font-semibold transition ${
              activeGuide === 'sitasi'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            PPT SITASI
          </button>
        </div>

        <div className="mt-5">
          {activeGuide === 'pbn' ? (
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-300">
              <li><strong>Copy Loaded Data</strong> dari <strong>PBN Open</strong> ke Excel kosong dan Save.</li>
              <li>Masuk ke <strong>Aplikasi PBN Cleaner</strong>.</li>
              <li>Upload file yang sudah di-save pada tahap 1.</li>
              <li>
                Pilih Cleaning Method sesuai dengan query PBN Open:
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-slate-400">
                  <li><strong className="text-slate-200">PBN Open</strong> — Tanpa tambahan query.</li>
                  <li><strong className="text-slate-200">PBN Open + Edu</strong> — Jika menyalakan query &ldquo;Detil Pendidikan Terakhir&rdquo;.</li>
                  <li><strong className="text-slate-200">PBN Open + Edu + HB</strong> — Jika menyalakan query &ldquo;Detil Pendidikan Terakhir&rdquo; dan &ldquo;Tujuan Pensiun/Homebase&rdquo;.</li>
                </ul>
              </li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-3 pl-5 text-sm leading-6 text-slate-300">
              <li>Download data format Excel dari Sitasi.</li>
              <li>Buka file dan pilih <strong>Save As</strong> dengan format <strong>.xlsx</strong>, tanpa mengubah apa pun.</li>
              <li>Masuk ke <strong>Aplikasi PBN Cleaner</strong>.</li>
              <li>Upload file yang disimpan pada tahap 2.</li>
              <li>Pilih Cleaning Method (<strong>Sitasi Es.III</strong> / <strong>Sitasi Es.IV</strong>) sesuai kebutuhan.</li>
              <li>Pilih tombol <strong>PPTX</strong> atau <strong>Generate Bahan Baperjakat</strong> pada bilah bawah.</li>
            </ol>
          )}
        </div>
      </div>
    </div>
  );
}
