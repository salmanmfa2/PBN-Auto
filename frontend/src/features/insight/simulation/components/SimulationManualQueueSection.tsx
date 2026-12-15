import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationManualQueueSectionProps {
  sim: MutationSimulationController;
}

export function SimulationManualQueueSection({
  sim,
}: SimulationManualQueueSectionProps) {
  const { stagedMoves, setStagedMoves, handleRemoveStagedMove } = sim;

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
          Antrean Mutasi ({stagedMoves.length})
        </h5>
        {stagedMoves.length > 0 && (
          <button
            type="button"
            onClick={() => setStagedMoves([])}
            className="text-[11px] text-rose-300 hover:underline"
          >
            Kosongkan Antrean
          </button>
        )}
      </div>

      {stagedMoves.length === 0 ? (
        <p className="py-2 text-[11px] text-slate-400">
          Belum ada pegawai di antrean. Klik <strong>+ Tambah ke Antrean</strong> untuk menambahkan beberapa pegawai sekaligus, atau langsung klik Simpan jika hanya 1 pegawai.
        </p>
      ) : (
        <div className="max-h-44 overflow-auto divide-y divide-slate-800 rounded-lg border border-slate-800">
          {stagedMoves.map((staged) => (
            <div
              key={staged.employee.nip}
              className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
            >
              <div className="min-w-0">
                <div className="font-semibold text-slate-100">
                  {staged.employee.name}{' '}
                  <span className="font-mono text-[11px] font-normal text-slate-400">
                    ({staged.employee.nip})
                  </span>
                </div>
                <div className="truncate text-[11px] text-slate-400">
                  {staged.employee.unit_name || '—'} →{' '}
                  <span className="text-sky-300">{staged.targetUnit.unit_name}</span>
                  {staged.notes ? ` · ${staged.notes}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleRemoveStagedMove(staged.employee.nip)}
                className="shrink-0 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-200 hover:bg-rose-500/20"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
