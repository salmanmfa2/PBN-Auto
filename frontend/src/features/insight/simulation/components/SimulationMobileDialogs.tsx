import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import type { MutationSimulationController } from '../useMutationSimulation';

export function SimulationMobileInfoTab({ sim }: { sim: MutationSimulationController }) {
  if (!sim.detail) return null;
  return (
    <form
      onSubmit={(e) => void sim.handleUpdateScenario(e)}
      className="mobile-card space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-xs"
    >
      <h4 className="font-bold uppercase tracking-wider text-slate-200">Pengaturan Skenario</h4>
      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Nama Skenario</span>
        <input
          type="text"
          required
          value={sim.editName}
          onChange={(e) => sim.setEditName(e.target.value)}
          className="input w-full py-2"
        />
      </label>
      <label className="block">
        <span className="mb-1 block text-[11px] text-slate-400">Deskripsi</span>
        <textarea
          rows={3}
          value={sim.editDescription}
          onChange={(e) => sim.setEditDescription(e.target.value)}
          className="input w-full py-2"
        />
      </label>
      <div className="flex flex-col gap-2 pt-1">
        <button
          type="submit"
          disabled={sim.isSavingScenario || !sim.editName.trim()}
          className="btn-primary min-h-[44px] w-full justify-center rounded-xl text-xs font-bold disabled:opacity-50"
        >
          {sim.isSavingScenario ? 'Menyimpan…' : 'Simpan Perubahan'}
        </button>
        <button
          type="button"
          onClick={() => void sim.handleDeleteScenario()}
          className="min-h-[44px] w-full rounded-xl border border-rose-500/40 bg-rose-500/10 text-xs font-bold text-rose-200"
        >
          Hapus Skenario
        </button>
      </div>
    </form>
  );
}

export function SimulationMobileCreateSheet({ sim }: { sim: MutationSimulationController }) {
  return (
    <BottomSheet
      isOpen={sim.showCreateModal}
      onClose={() => sim.setShowCreateModal(false)}
      title="Buat Skenario Simulasi Baru"
    >
      <form onSubmit={(e) => void sim.handleCreateScenario(e)} className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">Nama Skenario</span>
          <input
            type="text"
            required
            autoFocus
            value={sim.newName}
            onChange={(e) => sim.setNewName(e.target.value)}
            placeholder="cth: Mutasi Q2 2026"
            className="input w-full py-2.5"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-slate-400">Deskripsi (opsional)</span>
          <input
            type="text"
            value={sim.newDescription}
            onChange={(e) => sim.setNewDescription(e.target.value)}
            placeholder="Deskripsi singkat…"
            className="input w-full py-2.5"
          />
        </label>
        <button
          type="submit"
          disabled={sim.isSavingScenario || !sim.newName.trim()}
          className="btn-primary min-h-[44px] w-full justify-center rounded-xl text-xs font-bold disabled:opacity-50"
        >
          {sim.isSavingScenario ? 'Menyimpan…' : 'Simpan Skenario'}
        </button>
      </form>
    </BottomSheet>
  );
}
