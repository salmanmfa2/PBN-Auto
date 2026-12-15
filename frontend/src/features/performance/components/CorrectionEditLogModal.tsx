import { createPortal } from 'react-dom';
import { Spinner } from '../../../components/Spinner';
import type { PerformanceCorrectionEditLogPage } from '../api/performanceTypes';
import { formatNumber } from '../utils/performanceFormatters';

interface CorrectionEditLogModalProps {
  data: PerformanceCorrectionEditLogPage | null;
  page: number;
  loading: boolean;
  validated: boolean;
  actionId: number | null;
  error: string | null;
  notice: string | null;
  onUndo: (logId: number) => void;
  onChangePage: (page: number) => void;
  onClose: () => void;
}

export function CorrectionEditLogModal({
  data,
  page,
  loading,
  validated,
  actionId,
  error,
  notice,
  onUndo,
  onChangePage,
  onClose,
}: CorrectionEditLogModalProps) {
  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      onMouseDown={(event) => {
        if (event.currentTarget === event.target && actionId === null) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="correction-log-title"
        className="perf-modal flex max-h-[90vh] w-full max-w-6xl flex-col rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-800 p-5">
          <div>
            <h2 id="correction-log-title" className="text-lg font-bold text-slate-100">
              Koreksi Edit Log
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Undo memulihkan nilai sebelum edit yang dipilih dan menghapus edit sesudahnya untuk NIP dan periode yang sama.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={actionId !== null}
            aria-label="Tutup Koreksi Edit Log"
            className="flex size-8 items-center justify-center rounded-xl border border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
          >
            ×
          </button>
        </header>
        <div className="min-h-0 overflow-auto p-5">
          {notice && (
            <p role="status" className="mb-3 text-sm text-emerald-300">
              {notice}
            </p>
          )}
          {error && (
            <p role="alert" className="mb-3 text-sm text-rose-300">
              {error}
            </p>
          )}
          {!validated && data && (
            <p role="status" className="mb-3 text-xs text-slate-400">
              Memverifikasi riwayat edit terbaru dari server; Undo dinonaktifkan sampai selesai.
            </p>
          )}
          {loading && !data ? (
            <div className="flex justify-center p-8">
              <Spinner label="Memuat riwayat edit koreksi…" />
            </div>
          ) : data?.records.length ? (
            <div className="overflow-auto rounded-xl border border-slate-700">
              <table className="w-full min-w-[1050px] text-left text-xs">
                <thead className="perf-table-head sticky top-0 bg-slate-800 text-[11px] uppercase tracking-wider text-slate-300">
                  <tr>
                    <th className="px-3 py-3 font-semibold">Waktu</th>
                    <th className="px-3 py-3 font-semibold">Periode</th>
                    <th className="px-3 py-3 font-semibold">Pegawai</th>
                    <th className="px-3 py-3 font-semibold">NIP</th>
                    <th className="px-3 py-3 font-semibold">Sebelum</th>
                    <th className="px-3 py-3 font-semibold">Sesudah</th>
                    <th className="px-3 py-3 font-semibold">Editor</th>
                    <th className="px-3 py-3 font-semibold">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {data.records.map((log) => (
                    <tr key={log.id} className="text-slate-300 transition-colors hover:bg-slate-800/45">
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px]">
                        {new Date(log.edited_at).toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono">{log.period}</td>
                      <td className="max-w-56 truncate px-3 py-3 font-medium text-slate-100" title={log.employee_name}>
                        {log.employee_name}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono">{log.nip}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums">{formatNumber(log.old_value)}</td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono tabular-nums font-semibold text-sky-300">{formatNumber(log.new_value)}</td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {log.edited_by_name} <span className="text-slate-500">({log.edited_by_user})</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <button
                          type="button"
                          onClick={() => onUndo(log.id)}
                          disabled={!validated || loading || actionId !== null}
                          title="Undo edit ini dan seluruh edit berikutnya untuk pegawai dan periode yang sama"
                          className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 font-semibold text-amber-200 transition hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {actionId === log.id ? 'Memproses…' : 'Undo dari sini'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : loading ? (
            <div className="flex justify-center p-8">
              <Spinner label="Memverifikasi riwayat edit koreksi…" />
            </div>
          ) : error ? (
            <p className="perf-subpanel rounded-xl border border-slate-700 bg-slate-950/50 p-4 text-sm text-slate-400">
              Riwayat tidak dapat ditampilkan sampai server berhasil dihubungi.
            </p>
          ) : (
            <p className="perf-subpanel rounded-xl border border-slate-700 bg-slate-950/50 p-4 text-sm text-slate-400">
              Belum ada riwayat edit Nilai Koreksi.
            </p>
          )}
          {data && data.total > 0 && (
            <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-400">
              <span>
                Halaman {data.page} · {data.total} edit
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onChangePage(page - 1)}
                  disabled={page <= 1 || loading}
                  className="btn-secondary px-3 py-1.5 disabled:opacity-40"
                >
                  Sebelumnya
                </button>
                <button
                  type="button"
                  onClick={() => onChangePage(page + 1)}
                  disabled={page * data.page_size >= data.total || loading}
                  className="btn-secondary px-3 py-1.5 disabled:opacity-40"
                >
                  Berikutnya
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>,
    document.body,
  );
}
