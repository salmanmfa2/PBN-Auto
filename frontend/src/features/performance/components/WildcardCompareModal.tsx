import type { RefObject } from 'react';
import { createPortal } from 'react-dom';
import type { WildcardCompareResponse } from '../api/performanceTypes';

interface WildcardCompareModalProps {
  file: File | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  busy: boolean;
  error: string | null;
  result: WildcardCompareResponse | null;
  onSelectFile: (file: File | null) => void;
  onRunCompare: () => void;
  onDownloadCsv: () => void;
  onClose: () => void;
}

export function WildcardCompareModal({
  file,
  fileInputRef,
  busy,
  error,
  result,
  onSelectFile,
  onRunCompare,
  onDownloadCsv,
  onClose,
}: WildcardCompareModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && !busy) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="wildcard-compare-title"
        className="perf-modal flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 id="wildcard-compare-title" className="text-lg font-bold text-slate-100">
              Wildcard Compare
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Bandingkan satu kali CSV Kinerja acak dengan NIP yang cocok pada Daftar Pegawai aktif. Hasil hanya menampilkan baris berbeda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Tutup Wildcard Compare"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            ×
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-auto p-5">
          <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
            <label className="block text-sm font-semibold text-slate-300">
              File CSV format Kinerja penuh
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                disabled={busy}
                onChange={(event) => onSelectFile(event.target.files?.[0] ?? null)}
                className="mt-2 block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-violet-500/15 file:px-3 file:py-2 file:text-xs file:font-semibold file:text-violet-200"
              />
            </label>
            {file && (
              <p className="mt-2 font-mono text-xs text-slate-400">
                Dipilih: {file.name} ({Math.max(1, Math.round(file.size / 1024))} KB)
              </p>
            )}
            {error && (
              <p role="alert" className="mt-3 whitespace-pre-line text-sm text-rose-300">
                {error}
              </p>
            )}
          </div>

          {result && (
            <div className="mt-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/50 px-4 py-3 text-xs text-slate-300">
                <span>
                  {result.matched_count.toLocaleString('id-ID')} NIP cocok ·{' '}
                  <strong className="text-amber-300">
                    {result.difference_count.toLocaleString('id-ID')} baris berbeda
                  </strong>
                </span>
                {result.difference_count > 0 && (
                  <button
                    type="button"
                    onClick={onDownloadCsv}
                    className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 font-semibold text-emerald-200 hover:bg-emerald-500/20"
                  >
                    Unduh perbedaan CSV
                  </button>
                )}
              </div>

              {result.differences.length > 0 ? (
                <div className="overflow-auto rounded-xl border border-slate-700">
                  <table className="w-full min-w-[850px] text-left text-xs">
                    <thead className="perf-table-head sticky top-0 bg-slate-800 text-[11px] uppercase tracking-wider text-slate-300">
                      <tr>
                        <th className="px-3 py-3 font-semibold">NIP</th>
                        <th className="px-3 py-3 font-semibold">Nama</th>
                        <th className="px-3 py-3 font-semibold">Kolom Berbeda</th>
                        <th className="px-3 py-3 font-semibold">Nilai Sekarang</th>
                        <th className="px-3 py-3 font-semibold">Nilai CSV</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {result.differences.flatMap((row) =>
                        row.differences.map((difference) => (
                          <tr key={`${row.nip}-${difference.field}`} className="text-slate-300">
                            <td className="whitespace-nowrap px-3 py-3 font-mono">{row.nip}</td>
                            <td className="max-w-56 px-3 py-3 font-medium text-slate-100">
                              {row.nama || '—'}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 text-amber-200">
                              {difference.label}
                            </td>
                            <td className="whitespace-nowrap px-3 py-3 font-mono">{difference.current || '—'}</td>
                            <td className="whitespace-nowrap px-3 py-3 font-mono text-violet-200">{difference.uploaded || '—'}</td>
                          </tr>
                        )),
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-200">
                  Tidak ada perbedaan pada NIP yang cocok.
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="flex justify-end gap-3 border-t border-slate-800 p-5">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="btn-secondary px-4 py-2 disabled:opacity-50"
          >
            Tutup
          </button>
          <button
            type="button"
            onClick={onRunCompare}
            disabled={!file || busy}
            className="btn-primary px-4 py-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Membandingkan…' : 'Bandingkan Sekarang'}
          </button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}
