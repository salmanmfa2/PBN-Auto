import { BottomSheet } from '../../../../components/mobile/BottomSheet';
import type { StagedManualMove } from '../simulationUtils';

interface MobileStagedQueueSheetProps {
  isOpen: boolean;
  onClose: () => void;
  stagedMoves: StagedManualMove[];
  onRemoveMove: (nip: string) => void;
  onClearAll: () => void;
}

export function MobileStagedQueueSheet({
  isOpen,
  onClose,
  stagedMoves,
  onRemoveMove,
  onClearAll,
}: MobileStagedQueueSheetProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title={`Antrean Mutasi (${stagedMoves.length})`}
      subtitle="Pegawai yang siap disimpan bersama ke draft"
      headerAction={
        stagedMoves.length > 0 ? (
          <button
            type="button"
            onClick={onClearAll}
            className="min-h-[36px] rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-200"
          >
            Kosongkan
          </button>
        ) : undefined
      }
      footer={(
        <button
          type="button"
          onClick={onClose}
          className="btn-secondary min-h-[44px] w-full justify-center rounded-xl text-xs font-semibold"
        >
          Tutup Antrean
        </button>
      )}
    >
      {stagedMoves.length === 0 ? (
        <p className="py-8 text-center text-xs text-slate-400">
          Belum ada pegawai dalam antrean.
        </p>
      ) : (
        <div className="space-y-2">
          {stagedMoves.map((staged) => (
            <div
              key={staged.employee.nip}
              className="mobile-card flex items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs"
            >
              <div className="min-w-0 flex-1">
                <p className="font-bold text-slate-100">{staged.employee.name}</p>
                <p className="font-mono text-[11px] text-slate-400">{staged.employee.nip}</p>
                <p className="mt-1 text-[11px] text-slate-300">
                  {staged.employee.unit_name || '—'} →{' '}
                  <span className="font-semibold text-sky-300">{staged.targetUnit.unit_name}</span>
                </p>
                {staged.notes && (
                  <p className="mt-0.5 text-[11px] text-slate-400">Catatan: {staged.notes}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => onRemoveMove(staged.employee.nip)}
                className="min-h-[36px] shrink-0 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1 text-[11px] font-semibold text-rose-200"
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      )}
    </BottomSheet>
  );
}
