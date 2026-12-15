import type { ConfirmAction } from '../utils/candidateHelpers';

interface CandidateConfirmModalProps {
  confirmAction: ConfirmAction | null;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CandidateConfirmModal({
  confirmAction,
  isDeleting,
  onConfirm,
  onClose,
}: CandidateConfirmModalProps) {
  if (!confirmAction) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isDeleting) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-action-title"
        className="w-full max-w-md rounded-2xl border border-surface-700 bg-surface-900 p-6 shadow-2xl"
      >
        <h2 id="confirm-action-title" className="text-lg font-semibold text-slate-100">
          {confirmAction.type === 'delete-workspace'
            ? 'Hapus Workspace?'
            : 'Hapus Kandidat dari Workspace?'}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          {confirmAction.type === 'delete-workspace' ? (
            <>
              Workspace <span className="font-semibold text-slate-100">“{confirmAction.workspace.workspace_name}”</span> beserta seluruh daftar kandidat dan pertimbangannya akan dihapus permanen.
            </>
          ) : (
            <>
              Kandidat <span className="font-semibold text-slate-100">{confirmAction.candidate.nama || `Pegawai ${confirmAction.candidate.employee_id}`}</span> beserta catatan pertimbangannya akan dihapus dari workspace ini.
            </>
          )}
        </p>

        <div className="mt-6 flex justify-end gap-2.5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onClose}
            className="rounded-xl border border-surface-700 px-4 py-2 text-sm text-slate-300 hover:bg-surface-800"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {isDeleting ? 'Menghapus…' : 'Ya, Hapus'}
          </button>
        </div>
      </section>
    </div>
  );
}
