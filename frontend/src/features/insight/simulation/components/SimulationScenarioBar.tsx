import type { HorizonMode, StandardMode } from '../../../../components/insight/abkMapHelpers';
import type { SimulationTab } from '../simulationUtils';
import type { MutationSimulationController } from '../useMutationSimulation';

interface SimulationScenarioBarProps {
  sim: MutationSimulationController;
  mode: StandardMode;
  horizon: HorizonMode;
  onClose: () => void;
}

export function SimulationScenarioBar({
  sim,
  mode,
  horizon,
  onClose,
}: SimulationScenarioBarProps) {
  const {
    simulations,
    selectedSimId,
    setSelectedSimId,
    detail,
    activeTab,
    setActiveTab,
    isLoadingList,
    setShowCreateModal,
    isFinalizing,
    isReverting,
    computedImpacted,
    canFinalize,
    canRevert,
    handleFinalize,
    handleRevertToFinalized,
  } = sim;

  return (
    <div className="rounded-2xl border border-sky-500/30 bg-slate-950/75 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-slate-100">Simulasi Mutasi SDM (Shared Scenarios)</h3>
            <span className="rounded-full border border-sky-500/35 bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-sky-300">
              {mode === 'total' ? 'Total Standar' : 'Staf'} · {horizon === 'current' ? 'Saat Ini' : '-1 Th Pensiun'}
            </span>
            {detail && (
              detail.is_finalized && !detail.has_pending_changes ? (
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                  Finalized
                </span>
              ) : detail.is_finalized && detail.has_pending_changes ? (
                <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Draft (Ada Perubahan Belum Final)
                </span>
              ) : (
                <span className="rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  Draft (Belum Difinalisasi)
                </span>
              )
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Susun draft mutasi lalu klik Finalisasi untuk memperbarui Ringkasan Dampak &amp; Peta Sebelum/Sesudah.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-slate-800"
        >
          Kembali ke Peta ABK
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <select
          aria-label="Pilih skenario simulasi"
          value={selectedSimId ?? ''}
          onChange={(e) => setSelectedSimId(e.target.value ? Number(e.target.value) : null)}
          disabled={isLoadingList || simulations.length === 0}
          className="min-w-[220px] flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 focus:border-sky-400 focus:outline-none sm:max-w-xs"
        >
          {simulations.length === 0 ? (
            <option value="">Belum ada skenario simulasi</option>
          ) : (
            simulations.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.item_count} pegawai){s.is_finalized ? (s.has_pending_changes ? ' *Draft' : ' ✓') : ' (Draft)'}
              </option>
            ))
          )}
        </select>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-200 transition hover:bg-sky-500/25"
        >
          + Skenario Baru
        </button>

        {detail && (
          <>
            <button
              type="button"
              disabled={!canFinalize || isFinalizing}
              onClick={() => void handleFinalize()}
              className="btn-primary !rounded-xl !px-3.5 !py-2 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isFinalizing
                ? 'Memfinalisasi…'
                : detail.is_finalized && !detail.has_pending_changes
                  ? 'Sudah Difinalisasi'
                  : 'Finalisasi'}
            </button>

            {canRevert && (
              <button
                type="button"
                disabled={isReverting}
                onClick={() => void handleRevertToFinalized()}
                className="rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
              >
                {isReverting ? 'Mengembalikan…' : 'Kembalikan ke Finalisasi Terakhir'}
              </button>
            )}
          </>
        )}
      </div>

      {detail && (
        <nav
          role="tablist"
          aria-label="Tab Simulasi Mutasi"
          className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-3"
        >
          {([
            ['moves', `Daftar Mutasi (${detail.items.length})`],
            ['impact', `Ringkasan Dampak${detail.is_finalized ? ` (${computedImpacted.length})` : ''}`],
            ['map', 'Peta Sebelum & Sesudah'],
            ['info', 'Info Skenario'],
          ] as Array<[SimulationTab, string]>).map(([tabKey, label]) => (
            <button
              key={tabKey}
              type="button"
              role="tab"
              aria-selected={activeTab === tabKey}
              onClick={() => setActiveTab(tabKey)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition ${
                activeTab === tabKey
                  ? 'bg-sky-500 text-white shadow-sm'
                  : 'border border-slate-800 bg-slate-900/80 text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
