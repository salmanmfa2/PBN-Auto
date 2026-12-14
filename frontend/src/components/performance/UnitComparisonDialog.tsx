import { createPortal } from 'react-dom';
import type { PerformanceMetricComparison } from '../../features/performance/api/performanceTypes';
import { Spinner } from '../Spinner';
import { comparisonLabel, formatNumber, formatSignedNumber } from './comparisonFormat';

export function UnitComparisonDialog({
  label,
  comparison,
  currentPeriod,
  previousPeriod,
  loading = false,
  error = null,
  onClose,
}: {
  label: string;
  comparison: Record<string, PerformanceMetricComparison> | null;
  currentPeriod: string;
  previousPeriod: string;
  loading?: boolean;
  error?: string | null;
  onClose: () => void;
}) {
  return createPortal(
    <div
      id="performance-comparison-print-root"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="performance-comparison-title"
        className="max-h-[92dvh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl sm:p-6"
      >
        <header className="mb-4 flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="performance-comparison-title" className="text-lg font-bold text-slate-100">
                Perbandingan Kinerja · {label}
              </h2>
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-xs font-semibold text-sky-300">
                {currentPeriod} vs {previousPeriod}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Persentase tidak tersedia jika nilai pada periode sebelumnya bernilai nol.
            </p>
          </div>
          <div className="performance-comparison-no-print flex shrink-0 gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              disabled={loading || comparison === null}
              aria-label="Cetak atau simpan perbandingan sebagai PDF"
              title="Cetak atau simpan sebagai PDF"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 text-xs font-medium text-sky-200 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-4">
                <path d="M7 8V3h10v5M7 17H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                <path d="M7 14h10v7H7zM17 11h.01" />
              </svg>
              <span className="hidden sm:inline">Cetak / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup perbandingan"
              className="flex size-9 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 hover:text-white"
            >
              ×
            </button>
          </div>
        </header>
        {loading && (
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-slate-700 bg-slate-950/40 text-sm text-slate-300"
          >
            <Spinner label={`Menghitung perbandingan ${label}…`} />
            <p className="text-xs text-slate-400">
              Data periode sebelumnya sedang dihitung. Tabel akan muncul otomatis.
            </p>
          </div>
        )}
        {!loading && error && (
          <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </p>
        )}
        {!loading && !error && comparison && (
          <div className="performance-comparison-scroll max-h-[70vh] overflow-auto rounded-xl border border-slate-700">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="sticky top-0 z-10 bg-slate-800/95 text-xs uppercase tracking-wider text-slate-300 backdrop-blur-xs">
                <tr>
                  <th className="px-4 py-3">Metrik</th>
                  <th className="px-4 py-3">{currentPeriod}</th>
                  <th className="px-4 py-3">{previousPeriod}</th>
                  <th className="px-4 py-3">Perubahan</th>
                  <th className="px-4 py-3">Perubahan %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {Object.entries(comparison).map(([key, values]) => {
                  const isCorrectionPercentage = key === 'correction_percentage';
                  return (
                    <tr key={key} className="text-slate-300 transition-colors hover:bg-slate-800/45">
                      <td className="px-4 py-2.5 font-medium text-slate-200">{comparisonLabel(key)}</td>
                      <td className="px-4 py-2.5 font-mono tabular-nums font-semibold text-slate-100">
                        {formatNumber(values.current)}{isCorrectionPercentage && values.current !== null ? '%' : ''}
                      </td>
                      <td className="px-4 py-2.5 font-mono tabular-nums text-slate-400">
                        {formatNumber(values.previous)}{isCorrectionPercentage && values.previous !== null ? '%' : ''}
                      </td>
                      <td className="px-4 py-2.5 font-mono tabular-nums">
                        {formatSignedNumber(values.delta)}{isCorrectionPercentage && values.delta !== null ? ' pp' : ''}
                      </td>
                      <td
                        className={`px-4 py-2.5 font-mono tabular-nums font-semibold ${
                          values.percentage_change === null
                            ? 'text-slate-400'
                            : values.percentage_change > 0
                              ? 'text-emerald-400'
                              : values.percentage_change < 0
                                ? 'text-rose-400'
                                : 'text-slate-300'
                        }`}
                      >
                        {values.percentage_change === null
                          ? '—'
                          : `${formatSignedNumber(values.percentage_change)}%`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>,
    document.body,
  );
}
