import type { RefObject } from 'react';
import * as apiClient from '../../../services/api';
import type { PatchNoteVersion } from '../data/patchNotes';
import type { ApiTestState, ToolbarDialog } from '../utils/toolbarHelpers';
import { ToolbarPatchNotesBody } from './ToolbarPatchNotesBody';

interface ToolbarDialogModalProps {
  activeDialog: ToolbarDialog;
  closeButtonRef: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  apiTestState: ApiTestState;
  apiDiagnostics: apiClient.ApiDiagnostic[];
  apiElapsedMs: number | null;
  onRunApiTest: () => void;
  selectedPatchVersion: PatchNoteVersion;
  onSelectPatchVersion: (version: PatchNoteVersion) => void;
}

const DIALOG_TITLES: Record<Exclude<ToolbarDialog, null>, string> = {
  patch: 'Patch Notes',
  unfixed: 'Catatan Staging',
  api: 'Uji Fungsi & Koneksi API',
  game: 'Mini Game · Snake',
};

export function ToolbarDialogModal({
  activeDialog,
  closeButtonRef,
  onClose,
  apiTestState,
  apiDiagnostics,
  apiElapsedMs,
  onRunApiTest,
  selectedPatchVersion,
  onSelectPatchVersion,
}: ToolbarDialogModalProps) {
  if (!activeDialog) return null;

  const dialogTitle = DIALOG_TITLES[activeDialog];

  const sizeClass =
    activeDialog === 'game'
      ? 'max-w-3xl'
      : activeDialog === 'patch'
        ? 'flex max-h-[85dvh] max-w-2xl flex-col overflow-hidden'
        : activeDialog === 'api'
          ? 'max-w-2xl'
          : 'max-w-lg';

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`app-toolbar-modal max-h-[90dvh] w-full overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-4 text-left shadow-2xl sm:p-6 ${sizeClass}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="app-toolbar-dialog-title"
      >
        <div className="mb-4 flex shrink-0 items-center justify-between gap-4 border-b border-slate-800 pb-3.5">
          <div>
            <h2 id="app-toolbar-dialog-title" className="text-lg font-bold text-white">
              {dialogTitle}
            </h2>
            {activeDialog === 'patch' && (
              <p className="mt-0.5 text-xs text-slate-400">
                Riwayat pembaruan fitur, peningkatan kinerja, dan perbaikan sistem PBN Workspace.
              </p>
            )}
            {activeDialog === 'api' && (
              <p className="mt-0.5 text-xs text-slate-400">
                Diagnostik non-destruktif untuk seluruh endpoint layanan dan konektivitas basis data.
              </p>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={`Tutup ${dialogTitle}`}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700/80 text-slate-400 transition hover:bg-slate-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-400"
          >
            ×
          </button>
        </div>

        {activeDialog === 'game' ? (
          <iframe
            title="Mini Game Snake"
            src={apiClient.getSnakeGameUrl()}
            sandbox="allow-scripts allow-same-origin"
            className="h-[min(76vh,760px)] w-full rounded-xl border border-slate-800 bg-slate-950"
          />
        ) : activeDialog === 'api' ? (
          <div className="space-y-4">
            {apiTestState === 'checking' ? (
              <div className="app-toolbar-subcard flex items-center justify-center gap-3 rounded-xl border border-slate-800 bg-slate-950/50 py-12">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
                <p role="status" className="text-sm font-medium text-slate-300">
                  Menjalankan pemeriksaan endpoint…
                </p>
              </div>
            ) : (
              <>
                <div
                  role="status"
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 ${
                    apiTestState === 'online'
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${apiTestState === 'online' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                    <span className="text-sm font-semibold">
                      {apiTestState === 'online' ? 'Semua pemeriksaan berhasil' : 'Ada pemeriksaan yang gagal'}
                    </span>
                    {apiElapsedMs !== null && (
                      <span className="rounded-md bg-slate-950/40 px-2 py-0.5 font-mono text-xs text-slate-300">
                        {apiElapsedMs < 1000
                          ? `${Math.round(apiElapsedMs)} ms`
                          : `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(apiElapsedMs / 1000)} detik`}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={onRunApiTest}
                    className="rounded-lg border border-slate-600/70 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
                  >
                    Uji Ulang
                  </button>
                </div>

                <ul className="grid max-h-[55vh] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2" aria-label="Hasil pemeriksaan API">
                  {apiDiagnostics.map((result) => (
                    <li
                      key={result.id}
                      className="app-toolbar-subcard flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/50 p-3"
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          result.passed
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-rose-500/15 text-rose-300'
                        }`}
                      >
                        {result.passed ? '✓' : '×'}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold text-slate-100">
                          {result.label}
                        </span>
                        <span className={`mt-0.5 block break-words text-[11px] leading-snug ${result.passed ? 'text-slate-400' : 'text-rose-300'}`}>
                          {result.detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : activeDialog === 'patch' ? (
          <ToolbarPatchNotesBody
            selectedPatchVersion={selectedPatchVersion}
            onSelectPatchVersion={onSelectPatchVersion}
          />
        ) : (
          <div className="app-toolbar-subcard rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
            Proses Staging telah diperbaiki pada update 1.2.0.
          </div>
        )}
      </section>
    </div>
  );
}
