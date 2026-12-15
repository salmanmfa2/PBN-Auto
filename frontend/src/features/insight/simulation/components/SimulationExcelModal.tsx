import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationExcelModalProps {
  sim: MutationSimulationController;
}

export function SimulationExcelModal({ sim }: SimulationExcelModalProps) {
  const {
    detail,
    showExcelModal,
    setShowExcelModal,
    importMode,
    setImportMode,
    isUploading,
    importSummary,
    fileInputRef,
    handleDownloadTemplate,
    handleExcelUpload,
  } = sim;

  if (!showExcelModal || !detail) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setShowExcelModal(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-excel-title"
        className="w-full max-w-xl rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h4 id="sim-excel-title" className="text-sm font-bold text-slate-100">
              Upload Mutasi via Excel
            </h4>
            <p className="text-[11px] text-slate-400">
              Unggah file Excel berisi kolom NIP dan Unit Tujuan (opsional: Catatan).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowExcelModal(false)}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <span className="text-xs text-slate-300">Belum punya format file?</span>
          <button
            type="button"
            onClick={() => void handleDownloadTemplate()}
            className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            Download Template (.xlsx)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 text-slate-200">
            <input
              type="radio"
              name="sim-import-mode"
              value="append"
              checked={importMode === 'append'}
              onChange={() => setImportMode('append')}
            />
            <span>Append (tambah &amp; perbarui NIP sama)</span>
          </label>
          <label className="inline-flex items-center gap-1.5 text-slate-200">
            <input
              type="radio"
              name="sim-import-mode"
              value="replace"
              checked={importMode === 'replace'}
              onChange={() => setImportMode('replace')}
            />
            <span>Replace (ganti seluruh daftar)</span>
          </label>
        </div>

        <div className="space-y-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv"
            aria-label="Upload file Excel simulasi mutasi"
            disabled={isUploading}
            onChange={(e) => void handleExcelUpload(e)}
            className="block w-full text-xs text-slate-300 file:mr-3 file:rounded-lg file:border file:border-slate-700 file:bg-slate-950 file:px-3 py-1.5 file:text-xs file:font-semibold file:text-slate-200 hover:file:bg-slate-800"
          />
          {isUploading && (
            <p className="text-xs text-sky-300">Memproses file Excel…</p>
          )}
        </div>

        {importSummary && (
          <div className="rounded-xl border border-slate-700 bg-slate-950/90 p-3 text-xs space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-semibold text-slate-100">Hasil Import ({importSummary.mode}):</span>
              <span className="text-emerald-300">+{importSummary.added_count} baru</span>
              <span className="text-sky-300">{importSummary.updated_count} diperbarui</span>
              <span className="text-amber-300">{importSummary.skipped_count} dilewati</span>
            </div>
            {importSummary.errors.length > 0 && (
              <div className="max-h-36 overflow-auto rounded-lg border border-amber-500/30 bg-amber-500/5 p-2 space-y-1 text-[11px] text-amber-200">
                {importSummary.errors.map((errItem, idx) => (
                  <div key={`${errItem.row_number}-${idx}`}>
                    Baris {errItem.row_number} ({errItem.nip || '—'} → {errItem.target_unit || '—'}): {errItem.reason}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={() => setShowExcelModal(false)}
            className="rounded-lg border border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-800"
          >
            Selesai
          </button>
        </div>
      </section>
    </div>
  );
}
