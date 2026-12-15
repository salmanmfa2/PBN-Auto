import type { FormEvent } from 'react';
import type {
  CandidatePreparationOutputStyle,
  CandidatePreparationPriority,
} from '../../../types';
import type { WorkspaceFormState } from '../utils/candidateHelpers';

interface CandidateWorkspaceModalProps {
  isOpen: boolean;
  editingWorkspaceId: string | null;
  workspaceForm: WorkspaceFormState;
  isSaving: boolean;
  onChangeForm: (updater: (current: WorkspaceFormState) => WorkspaceFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export function CandidateWorkspaceModal({
  isOpen,
  editingWorkspaceId,
  workspaceForm,
  isSaving,
  onChangeForm,
  onSubmit,
  onClose,
}: CandidateWorkspaceModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="workspace-modal-title"
        className="w-full max-w-lg rounded-2xl border border-surface-700 bg-surface-900 p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-surface-800 pb-4">
          <div>
            <h2 id="workspace-modal-title" className="text-lg font-semibold text-slate-100">
              {editingWorkspaceId ? 'Edit Workspace' : 'Workspace Baru'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Tentukan nama workspace, target jabatan, prioritas, dan format slide PPTX.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Tutup dialog workspace"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-surface-800 hover:text-slate-200"
          >
            ✕
          </button>
        </div>

        <form className="mt-4 space-y-4" onSubmit={onSubmit}>
          <label className="block text-sm font-medium text-slate-300">
            Workspace Name
            <input
              required
              autoFocus
              maxLength={255}
              placeholder="Contoh: Pengisian Jabatan Administrator Q4"
              value={workspaceForm.workspace_name}
              onChange={(event) => onChangeForm((current) => ({
                ...current,
                workspace_name: event.target.value,
              }))}
              className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3.5 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
            />
          </label>

          <label className="block text-sm font-medium text-slate-300">
            Target Jabatan
            <input
              required
              maxLength={512}
              placeholder="Contoh: Kepala Bagian Umum Kanwil DJPb"
              value={workspaceForm.target_jabatan}
              onChange={(event) => onChangeForm((current) => ({
                ...current,
                target_jabatan: event.target.value,
              }))}
              className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3.5 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
            />
          </label>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="block text-sm font-medium text-slate-300">
              Date
              <input
                required
                type="date"
                value={workspaceForm.date}
                onChange={(event) => onChangeForm((current) => ({
                  ...current,
                  date: event.target.value,
                }))}
                className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
              />
            </label>

            <label className="block text-sm font-medium text-slate-300">
              Priority
              <select
                value={workspaceForm.priority}
                onChange={(event) => onChangeForm((current) => ({
                  ...current,
                  priority: event.target.value as CandidatePreparationPriority,
                }))}
                className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
              >
                <option value="high">High</option>
                <option value="med">Medium</option>
                <option value="low">Low</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-slate-300">
              Output Style
              <select
                value={workspaceForm.output_style}
                onChange={(event) => onChangeForm((current) => ({
                  ...current,
                  output_style: event.target.value as CandidatePreparationOutputStyle,
                }))}
                className="mt-1.5 w-full rounded-xl border border-surface-700 bg-surface-950 px-3 py-2 text-sm text-slate-100 focus:border-brand-500 focus:outline-none"
              >
                <option value="Single">Single</option>
                <option value="Batch">Batch</option>
              </select>
            </label>
          </div>

          <p className="rounded-lg border border-surface-800 bg-surface-950/70 px-3 py-2 text-xs text-slate-400">
            Date hanya digunakan sebagai metadata dokumen. Perhitungan masa jabatan dan usia tetap menggunakan tanggal hari ini.
          </p>

          <div className="flex justify-end gap-2.5 border-t border-surface-800 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-surface-700 px-4 py-2 text-sm text-slate-300 hover:bg-surface-800"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="btn-primary rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50"
            >
              {isSaving
                ? 'Menyimpan…'
                : editingWorkspaceId
                  ? 'Simpan Perubahan'
                  : 'Buat Workspace'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
