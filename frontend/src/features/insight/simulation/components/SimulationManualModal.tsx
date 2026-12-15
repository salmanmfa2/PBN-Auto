import type { MutationSimulationController } from '../useMutationSimulation';
import { SimulationManualQueueSection } from './SimulationManualQueueSection';
import { SimulationManualUnitCombobox } from './SimulationManualUnitCombobox';

interface SimulationManualModalProps {
  sim: MutationSimulationController;
}

export function SimulationManualModal({ sim }: SimulationManualModalProps) {
  const {
    detail,
    showManualModal,
    setShowManualModal,
    empQuery,
    setEmpQuery,
    empResults,
    setEmpResults,
    hasSearchedEmp,
    isSearchingEmp,
    selectedEmp,
    setSelectedEmp,
    selectedTargetUnit,
    itemNotes,
    setItemNotes,
    stagedMoves,
    isAddingItem,
    handleSearchEmployees,
    handleStageManualMove,
    handleSubmitStagedMoves,
  } = sim;

  if (!showManualModal || !detail) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setShowManualModal(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-manual-title"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 px-5 py-4">
          <div>
            <h4 id="sim-manual-title" className="text-sm font-bold text-slate-100">
              Tambah Mutasi Manual
            </h4>
            <p className="text-[11px] text-slate-400">
              Cari pegawai, pilih Unit Tujuan, lalu masukkan ke antrean untuk menambahkan beberapa pegawai sekaligus.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowManualModal(false)}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>

        <form
          onSubmit={(e) => void handleSubmitStagedMoves(e)}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Cari Pegawai (Kata Kunci NIP / Nama / Unit)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={empQuery}
                onChange={(e) => {
                  setEmpQuery(e.target.value);
                  setSelectedEmp(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleSearchEmployees();
                  }
                }}
                placeholder="Ketik kata kunci lalu tekan Cari…"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                disabled={isSearchingEmp}
                onClick={() => void handleSearchEmployees()}
                className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-50"
              >
                {isSearchingEmp ? 'Mencari…' : 'Cari'}
              </button>
            </div>

            {hasSearchedEmp && !selectedEmp && empResults.length === 0 && !isSearchingEmp && (
              <p className="mt-1.5 text-[11px] text-amber-300">
                Tidak ada pegawai yang cocok dengan kata kunci tersebut.
              </p>
            )}

            {!selectedEmp && empResults.length > 0 && (
              <div className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-700 bg-slate-950 divide-y divide-slate-800">
                {empResults.map((emp) => (
                  <button
                    key={emp.nip}
                    type="button"
                    onClick={() => {
                      setSelectedEmp(emp);
                      setEmpQuery(`${emp.name} (${emp.nip})`);
                      setEmpResults([]);
                    }}
                    className="w-full px-3 py-2 text-left text-xs transition hover:bg-slate-800"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-100">{emp.name}</span>
                      <span className="font-mono text-[11px] text-slate-400">{emp.nip}</span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400">
                      <span>{emp.unit_name || 'Unit tidak diketahui'}</span>
                      {emp.eselon_label && (
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {emp.eselon_label}
                        </span>
                      )}
                      {emp.is_staff && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] text-sky-300">
                          Staf
                        </span>
                      )}
                      {emp.is_retiring_1y && (
                        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                          Pensiun &lt;1 th
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedEmp && (
            <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs">
              <div className="font-semibold text-sky-200">{selectedEmp.name}</div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                Unit asal: <strong>{selectedEmp.unit_name || '—'}</strong>
                {selectedEmp.eselon_label ? ` · ${selectedEmp.eselon_label}` : ''}
                {selectedEmp.is_staff ? ' · Staf' : ' · Non-Staf'}
              </div>
            </div>
          )}

          <SimulationManualUnitCombobox sim={sim} />

          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[200px] flex-1">
              <label className="mb-1 block text-[11px] font-medium text-slate-400">
                Catatan (opsional)
              </label>
              <input
                type="text"
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                placeholder="Catatan tambahan…"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>
            <button
              type="button"
              disabled={!selectedEmp || !selectedTargetUnit}
              onClick={handleStageManualMove}
              className="rounded-lg border border-sky-500/40 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-45"
            >
              + Tambah ke Antrean
            </button>
          </div>

          <SimulationManualQueueSection sim={sim} />

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-3">
            <button
              type="button"
              onClick={() => setShowManualModal(false)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={
                isAddingItem ||
                (stagedMoves.length === 0 && (!selectedEmp || !selectedTargetUnit))
              }
              className="btn-primary !rounded-lg !px-4 !py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {isAddingItem
                ? 'Menyimpan…'
                : `Simpan ke Simulasi (${
                    stagedMoves.length + (selectedEmp && selectedTargetUnit ? 1 : 0)
                  })`}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
