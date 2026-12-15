import type { FormEvent } from 'react';
import type { PendingAction } from '../utils/pltPlhHelpers';

interface PltPlhDialogsProps {
  isDevelopmentDialogOpen: boolean;
  pendingAction: PendingAction;
  isSaving: boolean;
  onCloseDevelopmentDialog: () => void;
  onCancelPendingAction: () => void;
  onConfirmPendingAction: (event: FormEvent<HTMLFormElement>) => void;
}

/** Roadmap v2.0 announcement dialog and record action confirmation dialog. */
export function PltPlhDialogs({
  isDevelopmentDialogOpen,
  pendingAction,
  isSaving,
  onCloseDevelopmentDialog,
  onCancelPendingAction,
  onConfirmPendingAction,
}: PltPlhDialogsProps) {
  return (
    <>
      {isDevelopmentDialogOpen && (
        <div
          className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseDevelopmentDialog();
          }}
        >
          <section
            className="plt-modal w-full max-w-sm rounded-2xl border border-slate-700 bg-slate-900 p-6 text-center shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plt-plh-development-title"
          >
            <span className="mx-auto mb-3 inline-flex rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              Planned for v2.0
            </span>
            <h2 id="plt-plh-development-title" className="text-lg font-bold text-white">
              On development
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Fitur pembuatan otomatis Mekanisme Plt. & PRIN Plt. sedang disiapkan untuk rilis berikutnya.
            </p>
            <button
              type="button"
              onClick={onCloseDevelopmentDialog}
              className="btn-secondary mt-5"
              autoFocus
            >
              Tutup
            </button>
          </section>
        </div>
      )}

      {pendingAction && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancelPendingAction();
          }}
        >
          <section
            className="plt-modal w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="plt-plh-confirm-title"
          >
            <h2 id="plt-plh-confirm-title" className="text-lg font-bold">
              {pendingAction.kind === 'delete'
                ? 'Hapus monitoring record?'
                : pendingAction.nextActive
                  ? 'Aktifkan record?'
                  : 'Deaktivasi record?'}
            </h2>
            <p className="plt-subpanel mt-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3 text-sm text-slate-300">
              <span className="font-semibold text-slate-100">{pendingAction.record.pejabat_pengganti}</span>
              <span className="block text-xs text-slate-400">{pendingAction.record.jabatan_kosong}</span>
            </p>
            <form onSubmit={onConfirmPendingAction} className="mt-5 flex justify-end gap-2.5">
              <button type="button" onClick={onCancelPendingAction} disabled={isSaving} className="btn-secondary">
                Batal
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className={pendingAction.kind === 'delete' ? 'btn-danger' : 'btn-primary'}
              >
                {isSaving ? 'Memproses…' : 'Konfirmasi'}
              </button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
