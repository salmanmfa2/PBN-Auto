import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationCreateModalProps {
  sim: MutationSimulationController;
}

export function SimulationCreateModal({ sim }: SimulationCreateModalProps) {
  const {
    showCreateModal,
    setShowCreateModal,
    newName,
    setNewName,
    newDescription,
    setNewDescription,
    isSavingScenario,
    handleCreateScenario,
  } = sim;

  if (!showCreateModal) return null;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setShowCreateModal(false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sim-create-title"
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <h4 id="sim-create-title" className="text-sm font-bold text-slate-100">
            Buat Skenario Simulasi Baru
          </h4>
          <button
            type="button"
            onClick={() => setShowCreateModal(false)}
            className="rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-800"
          >
            Tutup
          </button>
        </div>
        <form onSubmit={(e) => void handleCreateScenario(e)} className="space-y-3">
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Nama Skenario
            </label>
            <input
              type="text"
              required
              autoFocus
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="cth: Mutasi Q2 2026"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              Deskripsi (opsional)
            </label>
            <input
              type="text"
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
              placeholder="Deskripsi singkat…"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSavingScenario || !newName.trim()}
              className="btn-primary !rounded-lg !px-4 !py-1.5 text-xs font-semibold disabled:opacity-50"
            >
              {isSavingScenario ? 'Menyimpan…' : 'Simpan Skenario'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
