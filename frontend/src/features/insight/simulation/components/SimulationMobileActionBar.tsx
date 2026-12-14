import type { AbkMutationSimulationDetailResponse } from '../../../../types';
import type { SimulationTab } from '../simulationUtils';

interface SimulationMobileActionBarProps {
  detail: AbkMutationSimulationDetailResponse | null;
  activeTab: SimulationTab;
  canFinalize: boolean;
  canRevert: boolean;
  isFinalizing: boolean;
  isReverting: boolean;
  onOpenManualAdd: () => void;
  onOpenExcel: () => void;
  onFinalize: () => void;
  onRevert: () => void;
}

export function SimulationMobileActionBar({
  detail,
  activeTab,
  canFinalize,
  canRevert,
  isFinalizing,
  isReverting,
  onOpenManualAdd,
  onOpenExcel,
  onFinalize,
  onRevert,
}: SimulationMobileActionBarProps) {
  if (!detail) return null;

  const isMovesTab = activeTab === 'moves';
  const showPendingPrompt = !isMovesTab && (!detail.is_finalized || detail.has_pending_changes);

  if (!isMovesTab && !showPendingPrompt) {
    return null;
  }

  return (
    <div className="mobile-bottom-bar pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-slate-800 bg-slate-950/95 px-3 py-2.5 shadow-2xl backdrop-blur-md">
      {isMovesTab ? (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenManualAdd}
            className="btn-primary min-h-[44px] flex-1 justify-center rounded-xl text-xs font-bold"
          >
            + Tambah Mutasi
          </button>
          <button
            type="button"
            disabled={!canFinalize || isFinalizing}
            onClick={onFinalize}
            className={`min-h-[44px] flex-1 rounded-xl border px-3 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-45 ${
              canFinalize
                ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                : 'border-slate-700 bg-slate-900 text-slate-400'
            }`}
          >
            {isFinalizing
              ? 'Memfinalisasi…'
              : detail.is_finalized && !detail.has_pending_changes
                ? '✓ Final'
                : 'Finalisasi'}
          </button>
          <button
            type="button"
            onClick={onOpenExcel}
            aria-label="Upload Excel"
            className="mobile-pill flex h-11 shrink-0 items-center justify-center rounded-xl border border-sky-500/40 bg-sky-500/15 px-3 text-xs font-semibold text-sky-200"
          >
            Excel
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 flex-1 text-[11px] font-medium text-amber-200">
            Ada perubahan draft belum difinalisasi
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            {canRevert && (
              <button
                type="button"
                disabled={isReverting}
                onClick={onRevert}
                className="min-h-[40px] rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 text-xs font-semibold text-amber-200 disabled:opacity-50"
              >
                {isReverting ? '…' : 'Revert'}
              </button>
            )}
            <button
              type="button"
              disabled={!canFinalize || isFinalizing}
              onClick={onFinalize}
              className="btn-primary min-h-[40px] rounded-xl px-4 text-xs font-bold disabled:opacity-45"
            >
              {isFinalizing ? 'Memproses…' : 'Finalisasi'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
