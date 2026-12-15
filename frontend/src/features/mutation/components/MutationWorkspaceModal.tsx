import type { MutationWorkspace } from '../../../types';
import type { MutationWorkspaceStatus } from '../utils/mutationHelpers';

interface MutationWorkspaceModalProps {
  isOpen: boolean;
  editingWorkspace: MutationWorkspace | null;
  workspaceTitle: string;
  setWorkspaceTitle: (value: string) => void;
  workspaceTmt: string;
  setWorkspaceTmt: (value: string) => void;
  workspaceDescription: string;
  setWorkspaceDescription: (value: string) => void;
  workspaceStatus: MutationWorkspaceStatus;
  setWorkspaceStatus: (value: MutationWorkspaceStatus) => void;
  workspaceLoading: boolean;
  onDismissBackdrop: () => void;
  onCancel: () => void;
  onSave: () => void;
}

/** Modal form for creating or editing a mutation analysis workspace. */
export function MutationWorkspaceModal({
  isOpen,
  editingWorkspace,
  workspaceTitle,
  setWorkspaceTitle,
  workspaceTmt,
  setWorkspaceTmt,
  workspaceDescription,
  setWorkspaceDescription,
  workspaceStatus,
  setWorkspaceStatus,
  workspaceLoading,
  onDismissBackdrop,
  onCancel,
  onSave,
}: MutationWorkspaceModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismissBackdrop();
      }}
    >
      <section
        className="w-full max-w-md rounded-xl border border-surface-700 bg-surface-900 p-6 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-workspace-title"
      >
        <h3 id="create-workspace-title" className="text-lg font-semibold text-slate-100">
          {editingWorkspace ? 'Edit workspace' : 'Tambah workspace'}
        </h3>
        <div className="mt-4 space-y-3">
          <label className="block text-sm text-slate-300">
            Judul
            <input
              type="text"
              value={workspaceTitle}
              onChange={(event) => setWorkspaceTitle(event.target.value)}
              className="input mt-2"
              autoFocus
            />
          </label>
          <label className="block text-sm text-slate-300">
            TMT
            <input
              type="date"
              value={workspaceTmt}
              onChange={(event) => setWorkspaceTmt(event.target.value)}
              className="input mt-2"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Deskripsi
            <textarea
              value={workspaceDescription}
              onChange={(event) => setWorkspaceDescription(event.target.value)}
              className="input mt-2 min-h-24 resize-y"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Status
            <select
              value={workspaceStatus}
              onChange={(event) => setWorkspaceStatus(
                event.target.value === 'Inaktif' ? 'Inaktif' : 'Aktif',
              )}
              className="input mt-2"
            >
              <option value="Aktif">Aktif</option>
              <option value="Inaktif">Inaktif</option>
            </select>
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-surface-700 px-4 py-2 text-sm text-slate-300 hover:bg-surface-800"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={workspaceLoading}
            className="btn-primary"
          >
            {editingWorkspace ? 'Simpan perubahan' : 'Buat workspace'}
          </button>
        </div>
      </section>
    </div>
  );
}
