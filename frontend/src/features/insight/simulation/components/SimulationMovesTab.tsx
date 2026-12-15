import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationMovesTabProps {
  sim: MutationSimulationController;
}

export function SimulationMovesTab({ sim }: SimulationMovesTabProps) {
  const {
    detail,
    isLoadingDetail,
    removingItemId,
    setError,
    setShowManualModal,
    setShowExcelModal,
    handleRemoveItem,
  } = sim;

  if (!detail) return null;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Daftar Mutasi Pegawai ({detail.items.length})
          </h4>
          {detail.unresolved_count > 0 && (
            <p className="mt-0.5 text-[11px] text-amber-300">
              {detail.unresolved_count} NIP tidak ditemukan pada data pegawai saat ini
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowManualModal(true);
            }}
            className="btn-primary !rounded-xl !px-3.5 !py-2 text-xs font-semibold"
          >
            + Tambah Manual
          </button>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setShowExcelModal(true);
            }}
            className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
          >
            Upload Excel
          </button>
        </div>
      </div>

      {isLoadingDetail ? (
        <p className="py-6 text-center text-xs text-slate-400">Memuat daftar mutasi…</p>
      ) : detail.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-400">
          Belum ada pegawai dalam skenario ini. Gunakan <strong>+ Tambah Manual</strong> atau <strong>Upload Excel</strong>.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/90 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-3 py-2">Pegawai</th>
                <th className="px-3 py-2">Kategori</th>
                <th className="px-3 py-2">Unit Asal</th>
                <th className="px-3 py-2">Unit Tujuan</th>
                <th className="px-3 py-2">Catatan</th>
                <th className="px-3 py-2 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {detail.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-900/50">
                  <td className="px-3 py-2">
                    <div className="font-semibold text-slate-100">{item.employee_name}</div>
                    <div className="font-mono text-[11px] text-slate-400">{item.nip}</div>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {item.eselon_label && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {item.eselon_label}
                        </span>
                      )}
                      {item.is_staff && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                          Staf
                        </span>
                      )}
                      {item.is_retiring_1y && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Pensiun &lt;1 th
                        </span>
                      )}
                      {!item.found_in_source && (
                        <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
                          Tidak di DB
                        </span>
                      )}
                      {item.is_same_unit && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Unit sama
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-slate-300">{item.source_unit_name || '—'}</td>
                  <td className="px-3 py-2 font-medium text-sky-200">{item.target_unit_name}</td>
                  <td className="px-3 py-2 text-slate-400">{item.notes || '—'}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      disabled={removingItemId === item.id}
                      onClick={() => void handleRemoveItem(item.id)}
                      className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                    >
                      {removingItemId === item.id ? 'Menghapus…' : 'Hapus'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
